import {validSeasonYear} from '../src/lib/seasonIdentity.js';
import {recordingGrant} from '../src/lib/galaAccess.js';
import {galaOpen} from '../src/lib/yearEnd.js';
import {AWARD_FLYERS} from '../src/lib/awardFlyers.js';
import {createVideoService} from './videoService.js';
import {buildWeeklyBest} from '../src/lib/weeklyBest.js';
import {stickerLevel,validateStickerValue} from '../src/lib/stickerLevels.js';
import {createSeasonService} from './seasonService.js';
import {assignMissionIfNeeded,evaluateAssignment,toPublicView} from '../src/lib/secretMissionsStore.js';
import {draftAsShellMatch} from '../src/lib/upcomingMatchday.js';
import {isOfficialMode} from '../src/lib/sportsConfig.js';
import {randomInt, randomUUID, createHash} from 'node:crypto';
import {hashPin,verifyPin,validPin,constantEqual,signSession,readSession} from './security.js';
import {normalizeProfile,assertRoster,MAX_PLAYERS,availableNumbers,repairRosterNumbers} from '../src/lib/playerProfile.js';
import {validatePreview} from '../src/lib/teamBalancer.js';
import {RECOGNITIONS,eligibleForAward,awardBallotKey,ballotLeaders} from '../src/lib/recognitions.js';
import {validateEditions} from '../src/lib/magazine.js';
const PUBLIC_KEYS=['players','matches','votes','upcomingMatchday','magazine'];
const MISSION_PREFIX='missionAssignment:';
const error=(message,status=400)=>Object.assign(new Error(message),{status});
const safeKey=key=>typeof key==='string'&&/^[a-zA-Z0-9_:-]{1,180}$/.test(key);
const parse=snap=>snap.exists?JSON.parse(snap.data().value):null;
const revision=snap=>snap.exists?(snap.data().revision||0):0;
const publicKey=key=>PUBLIC_KEYS.includes(key)||/^awardBallots_[a-zA-Z0-9_-]+$/.test(key)||/^attendance_[a-zA-Z0-9_-]+$/.test(key);
export function createClubHandler({db,env=process.env,now=()=>Date.now(),getVideoBucket}){
 const seasonService=createSeasonService({db,now});
 const videos=createVideoService({db,getVideoBucket,now});
 const storage=db.collection('mercenarios').doc('shared').collection('storage');
 const credentials=db.collection('clubCredentials');
 const missionStorage={
  async get(key){const snap=await storage.doc(key).get();return {key,value:snap.exists?snap.data().value:null};},
  async set(key,value){return db.runTransaction(async tx=>{const ref=storage.doc(key),snap=await tx.get(ref);if(snap.exists&&JSON.parse(value).status==='active'&&JSON.parse(snap.data().value).status!=='cancelled')return {key,value:snap.data().value};tx.set(ref,{value,revision:revision(snap)+1,updatedAt:now()});return {key,value};});},
  async list(prefix){const snapshots=await storage.get();return {keys:snapshots.docs.map(d=>d.id).filter(k=>k.startsWith(prefix))};},
 };
 async function assignDraftMissions(draft){
  if(!draft.confirmed||!isOfficialMode(draft.mode))return {assigned:0,errors:[]};
  const roster=parse(await storage.doc('players').get())||[];
  const matches=(parse(await storage.doc('matches').get())||[]).filter(m=>isOfficialMode(m.mode));
  const votes=parse(await storage.doc('votes').get())||{};
  const shell=draftAsShellMatch(draft,roster),errors=[];let assigned=0;
  for(const id of draft.convocadoIds){const player=roster.find(p=>p.id===id);if(!player){errors.push('Jugador inexistente');continue;}try{const r=await assignMissionIfNeeded({storage:missionStorage,match:shell,player,allOfficialMatches:matches,votes});if(r)assigned++;else errors.push(player.name+': sin misión disponible');}catch(e){errors.push(player.name+': '+e.message);}}
  return {assigned,errors};
 }
 async function settleMissions(match){
  const errors=[];let completed=0,evaluated=0;
  if(!match.missionsLinked)return {completed,evaluated,errors};
  const matches=(parse(await storage.doc('matches').get())||[]).filter(m=>isOfficialMode(m.mode));
  const votes=parse(await storage.doc('votes').get())||{};
  for(const id of match.missionPlayerIds||[]){try{const record=await evaluateAssignment({storage:missionStorage,matchId:match.id,playerId:id,allOfficialMatches:matches,votes});if(record){evaluated++;if(record.status==='completed')completed++;}else errors.push('Sin asignación para '+id);}catch(e){errors.push(e.message);}}
  return {completed,evaluated,errors};
 }

 async function session(req){
  const token=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('club_session='))?.slice(13);
  const data=readSession(token,env.CLUB_SESSION_SECRET,now());
  if(data?.role==='player'){
   const c=await credentials.doc(data.playerId).get();
   if(!c.exists||c.data().version!==data.version)return null;
  }
  return data;
 }
 function cookie(res,data){
  const value=data?signSession(data,env.CLUB_SESSION_SECRET,now()):'';
  res.setHeader('Set-Cookie',`club_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${data?(data.role==='admin'?28800:604800):0}${env.NODE_ENV==='production'?'; Secure':''}`);
 }
 const requireAdmin=s=>{if(s?.role!=='admin')throw error('Esta acción corresponde al administrador.',403);};
 const requirePlayer=s=>{if(s?.role!=='player')throw error('Ingresá con tu nombre y PIN.',401);};
 async function throttle(req,account){
  const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
  const names=[['ip:'+ip,80],['account:'+account,10]];
  await db.runTransaction(async tx=>{
   const refs=names.map(([id])=>db.collection('clubLoginLimits').doc(createHash('sha256').update(id).digest('hex')));
   const snaps=await Promise.all(refs.map(r=>tx.get(r)));
   const values=snaps.map(s=>s.exists?s.data():{});
   for(let i=0;i<refs.length;i++)if(values[i].until>now()&&values[i].count>=names[i][1])throw error('Demasiados intentos. Esperá 15 minutos antes de volver a ingresar.',429);
   for(let i=0;i<refs.length;i++){const active=values[i].until>now();tx.set(refs[i],{count:active?values[i].count+1:1,until:active?values[i].until:now()+900000});}
  });
 }
 async function mutate(key,fn){
  const ref=storage.doc(key);
  return db.runTransaction(async tx=>{
   const snap=await tx.get(ref);const result=await fn(parse(snap),tx);
   const rev=revision(snap)+1;tx.set(ref,{value:JSON.stringify(result),revision:rev,updatedAt:now()});return {value:JSON.stringify(result),revision:rev,key,shared:true};
  });
 }
 function accessKey(key,s){
  if(!safeKey(key))throw error('Clave inválida.');
  if(!s&&(key==='magazine'||key==='matches'||key==='votes'||key==='upcomingMatchday'||/^awardBallots_/.test(key)||/^attendance_/.test(key)))throw error('Ingresá para ver el detalle de los partidos.',401);
  if(publicKey(key))return;
  if(key.startsWith(MISSION_PREFIX)&&(s?.role==='admin'||(s?.role==='player'&&key.endsWith('_'+s.playerId))))return;
  throw error('No tenés acceso a ese registro.',403);
 }
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  try{
   if(!env.CLUB_SESSION_SECRET||env.CLUB_SESSION_SECRET.length<32)throw error('Falta activar el acceso del club en el servidor.',503);
   if(!['GET','POST'].includes(req.method))throw error('Método no permitido.',405);
   let body={};
   if(req.method==='POST'){
    const origin=req.headers.origin;const host=req.headers.host;
    if(origin&&origin!==(env.CLUB_ORIGIN||`https://${host}`)&&!(env.NODE_ENV!=='production'&&origin===`http://${host}`))throw error('Origen no permitido.',403);
    if(!(req.headers['content-type']||'').startsWith('application/json'))throw error('Formato no permitido.',415);
    body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
    if(JSON.stringify(body).length>900000)throw error('La solicitud es demasiado grande.',413);
   }
   const action=req.method==='GET'?req.query?.action:body.action;
   const s=await session(req);
   const requirePost=()=>{if(req.method!=='POST')throw error('Esta acción necesita POST.',405);};
   if(['videoStatus','videoList','videoStart','videoFinish','videoPlay','videoDelete'].includes(action))return await videos(action,{req,res,body,session:s,origin:env.CLUB_ORIGIN||`${env.NODE_ENV==='production'?'https':'http'}://${req.headers.host}`});
   if(action==='awardFlyerUpload'){
    requirePost();requireAdmin(s);
    if(!AWARD_FLYERS.some(f=>f.key===body.key))throw error('Flyer inexistente.',404);
    const match=/^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(body.image||'');
    if(!match||match[1].length>700000)throw error('Usá una imagen WebP de hasta 500 KB.');
    const image=Buffer.from(match[1],'base64');
    if(image.length<20||image.length>500000||image.toString('ascii',0,4)!=='RIFF'||image.toString('ascii',8,12)!=='WEBP'||image.readUInt32LE(4)!==image.length-8)throw error('Imagen WebP inválida.');
    await db.runTransaction(async tx=>{
     const state=parse(await tx.get(storage.doc('season2026')));
     if(state?.galaFlyersPublished===true)throw error('Ocultá los flyers antes de reemplazarlos.',409);
     tx.set(db.collection('clubAwardFlyers').doc(body.key),{image:match[1],updatedAt:now()});
    });
    return res.status(200).json({saved:body.key});
   }
   if(action==='awardFlyer'){
    if(req.method!=='GET')throw error('Esta consulta necesita GET.',405);
    const key=req.query?.key;
    if(!AWARD_FLYERS.some(f=>f.key===key))throw error('Flyer inexistente.',404);
    if(s?.role!=='admin'){
     const state=parse(await storage.doc('season2026').get());
     const roster=parse(await storage.doc('players').get())||[],grant=!galaOpen(state||{})&&roster.some(p=>p.id===s?.playerId)?recordingGrant(state||{},s):null;
     if(state?.galaFlyersPublished!==true&&!grant?.awardKeys.includes(key))throw error('Flyers disponibles solo para los usuarios habilitados.',403);
    }
    const snap=await db.collection('clubAwardFlyers').doc(key).get();
    if(!snap.exists)throw error('Todavía no se cargó este flyer.',404);
    const image=Buffer.from(snap.data().image,'base64');
    res.setHeader('Content-Type','image/webp');
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Vary','Cookie');
    return res.status(200).end(image);
   }
   if(action==='weeklyBest'){
    if(!s)throw error('Ingresá con tu PIN para ver el ranking semanal.',401);
    if(req.method!=='GET')throw error('Esta consulta necesita GET.',405);
    const date=req.query?.date,mode=req.query?.mode||'F8';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||!['F5','F6','F8','F11'].includes(mode))throw error('Semana o modalidad inválida.');
    const [ps,ms,vs,ss,assignments]=await Promise.all([storage.doc('players').get(),storage.doc('matches').get(),storage.doc('votes').get(),storage.doc('season2026').get(),storage.orderBy('__name__').startAt('missionAssignment:').endAt('missionAssignment:\uf8ff').get()]);
    const missions=assignments.docs.map(d=>{const m=parse(d)||{};return {matchId:m.matchId,playerId:m.playerId,status:m.status};});
    return res.status(200).json(buildWeeklyBest({players:parse(ps)||[],matches:parse(ms)||[],votes:parse(vs)||{},external:(parse(ss)||{}).external||[],missions,date,mode,today:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now()))}));
   }
   if(action==='stickerValues'){
    if(req.method==='GET'&&!s)throw error('Ingresá con tu PIN para ver las valoraciones.',401);
    const ref=storage.doc('stickerValues');
    if(req.method==='GET'){
     const values=parse(await ref.get())||{},matches=parse(await storage.doc('matches').get())||[];
     const ratings={};
     for(const [id,value] of Object.entries(values)){
      const pj=matches.filter(m=>isOfficialMode(m.mode)&&m.participants?.some(p=>p.playerId===id)).length;
      ratings[id]={value,pj,...stickerLevel(value,pj)};
     }
     return res.status(200).json({ratings});
    }
    requirePost();requireAdmin(s);
    if(!Array.isArray(body.ratings)||!body.ratings.length||body.ratings.length>50)throw error('Lista de valoraciones inválida.');
    const roster=parse(await storage.doc('players').get())||[];
    const normalize=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
    const aliases={'lee son':'lee','cris brat':'cris prat'};
    const key=n=>aliases[normalize(n)]||normalize(n);
    const incoming={};
    for(const item of body.ratings){
     const found=roster.filter(p=>item.playerId?p.id===item.playerId:key(p.name)===key(item.name));
     if(found.length!==1)throw error('No se pudo identificar al jugador: '+String(item.name||item.playerId));
     if(Object.hasOwn(incoming,found[0].id))throw error('Jugador repetido.');
     incoming[found[0].id]=validateStickerValue(item.value);
    }
    await db.runTransaction(async tx=>{const snap=await tx.get(ref);tx.set(ref,{value:JSON.stringify({...parse(snap),...incoming}),revision:revision(snap)+1,updatedAt:now()});});
    return res.status(200).json({saved:Object.keys(incoming).length});
   }
   if(action==='importPlayerDescriptions'){
    requirePost();requireAdmin(s);
    if(!Array.isArray(body.profiles)||body.profiles.length>50)throw error('Lista de perfiles inválida.');
    const roster=parse(await storage.doc('players').get())||[];
    const normalize=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
    const aliases={'lee son':'lee',zica:'zicario','cris brat':'cris prat',seba:'sebas','sebas manu':'sebas',facu:'faku'};
    const key=name=>aliases[normalize(name)]||normalize(name);
    const incoming={},missing=[];
    for(const item of body.profiles){
     const matches=roster.filter(p=>key(p.name)===key(item.name));
     if(matches.length!==1){missing.push(item.name);continue;}
     const description=String(item.description||'').trim(),style=String(item.style||'').trim();
     const count=description.split(/\s+/).filter(Boolean).length;
     if(count<35||count>85||description.length>1800||!style||style.length>120)throw error('Perfil inválido: '+item.name);
     incoming[matches[0].id]={description,style};
    }
    const ref=storage.doc('playerDescriptions');
    await db.runTransaction(async tx=>{const snap=await tx.get(ref);tx.set(ref,{value:JSON.stringify({...parse(snap),...incoming}),revision:revision(snap)+1,updatedAt:now()});});
    return res.status(200).json({saved:Object.keys(incoming).length,missing});
   }
   if(action==='playerDescription'){
    if(req.method!=='GET'&&!s)throw error('Ingresá para editar el perfil futbolístico.',401);
    const id=req.method==='GET'?req.query?.playerId:body.playerId;
    if(!safeKey(id))throw error('Jugador inválido.');
    const players=parse(await storage.doc('players').get())||[];
    if(!players.some(p=>p.id===id))throw error('Jugador inexistente.',404);
    const ref=storage.doc('playerDescriptions');
    if(req.method==='GET'){
     const profiles=parse(await ref.get())||{};
     return res.status(200).json({playerId:id,profile:profiles[id]||null});
    }
    requireAdmin(s);
    const profile=body.profile;
    if(!profile||typeof profile.description!=='string'||typeof profile.style!=='string')throw error('Perfil inválido.');
    const description=profile.description.trim(),style=profile.style.trim();
    const count=description.split(/\s+/).filter(Boolean).length;
    if(count<35||count>85||description.length>1800||!style||style.length>120)throw error('Usá entre 35 y 85 palabras y un estilo de hasta 120 caracteres.');
    await db.runTransaction(async tx=>{const snap=await tx.get(ref),profiles=parse(snap)||{};tx.set(ref,{value:JSON.stringify({...profiles,[id]:{description,style}}),revision:revision(snap)+1,updatedAt:now()});});
    return res.status(200).json({playerId:id,profile:{description,style}});
   }
   if(action==='portrait'){
    const id=req.method==='GET'?req.query?.playerId:body.playerId;
    if(!safeKey(id))throw error('Jugador inválido.');
    const ref=storage.doc('playerPortrait:'+id);
    if(req.method==='GET'){const snap=await ref.get();if(!snap.exists)throw error('Foto no disponible.',404);const {image}=snap.data();const [,type,encoded]=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(image)||[];if(!encoded)throw error('Foto inválida.',404);res.setHeader('Content-Type',type);res.setHeader('Cache-Control','public, max-age=0, must-revalidate');return res.status(200).end(Buffer.from(encoded,'base64'));}
    requirePost();requireAdmin(s);const image=body.image;
    if(typeof image!=='string'||image.length>350000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))throw error('Usá una foto JPG, PNG o WebP comprimida.');
    await db.runTransaction(async tx=>{const rosterRef=storage.doc('players'),snap=await tx.get(rosterRef),players=parse(snap)||[];if(!players.some(p=>p.id===id))throw error('Jugador inexistente.');tx.set(ref,{image,updatedAt:now()});tx.set(rosterRef,{value:JSON.stringify(players.map(p=>p.id===id?{...p,photoUrl:'/api/club?action=portrait&playerId='+encodeURIComponent(id)+'&v='+now()}:p)),revision:revision(snap)+1,updatedAt:now()});});return res.status(200).json({ok:true});
   }
   if(action==='season'){const result=await seasonService({session:s,changes:body?.changes,revision:body?.revision,method:req.method});return res.status(200).json(result);}
   if(action==='session')return res.status(200).json({session:s?{role:s.role,playerId:s.playerId||null}:null});
   if(action==='logout'){requirePost();cookie(res,null);return res.status(200).json({ok:true});}
   if(action==='login'){
    requirePost();const id=String(body.playerId||'');if(!safeKey(id))throw error('Seleccioná tu nombre.');
    await throttle(req,id);
    const credential=await credentials.doc(id).get();
    if(!credential.exists||!await verifyPin(body.pin,credential.data()))throw error('Nombre o PIN incorrectos. Pedile al administrador tu PIN si todavía no tenés uno.',401);
    const roster=parse(await storage.doc('players').get())||[];if(!roster.some(p=>p.id===id))throw error('Nombre o PIN incorrectos.',401);
    cookie(res,{role:'player',playerId:id,version:credential.data().version});return res.status(200).json({session:{role:'player',playerId:id}});
   }
   if(action==='adminLogin'){
    requirePost();await throttle(req,'admin');
    if(!env.CLUB_ADMIN_PASSWORD||env.CLUB_ADMIN_PASSWORD.length<12)throw error('Falta configurar la contraseña de administrador.',503);
    if(!constantEqual(body.user,env.CLUB_ADMIN_USER||'admin')||!constantEqual(body.password,env.CLUB_ADMIN_PASSWORD))throw error('Usuario o contraseña incorrectos.',401);
    cookie(res,{role:'admin'});return res.status(200).json({session:{role:'admin',playerId:null}});
   }
   if(action==='provisionPin'){
    requirePost();requireAdmin(s);const id=body.playerId;if(!safeKey(id))throw error('Jugador inválido.');
    const roster=parse(await storage.doc('players').get())||[];if(!roster.some(p=>p.id===id))throw error('Jugador inexistente.');
    const pin=String(randomInt(0,1000000)).padStart(6,'0');const hashed=await hashPin(pin);
    await db.runTransaction(async tx=>{const ref=credentials.doc(id),old=await tx.get(ref);tx.set(ref,{...hashed,version:(old.exists?old.data().version:0)+1,updatedAt:now()});});
    return res.status(200).json({pin});
   }
   if(action==='changePin'){
    requirePost();requirePlayer(s);if(!validPin(body.newPin))throw error('El PIN debe tener 6 dígitos.');
    await throttle(req,s.playerId);
    const old=await credentials.doc(s.playerId).get();if(!await verifyPin(body.oldPin,old.data()))throw error('El PIN actual es incorrecto.',401);
    const hashed=await hashPin(body.newPin);
    const version=await db.runTransaction(async tx=>{const ref=credentials.doc(s.playerId),latest=await tx.get(ref);if(latest.data().version!==s.version)throw error('Tu sesión venció. Volvé a ingresar.',401);const v=s.version+1;tx.set(ref,{...hashed,version:v,updatedAt:now()});return v;});
    cookie(res,{role:'player',playerId:s.playerId,version});return res.status(200).json({ok:true});
   }
   if(action==='profile'){
    requirePost();if(!s)throw error('Ingresá con tu PIN.',401);
    const id=s.role==='admin'?body.playerId:s.playerId;
    if(s.role!=='admin'&&body.playerId&&body.playerId!==s.playerId)throw error('Solo podés editar tu perfil.',403);
    const result=await mutate('players',players=>{const list=players||[];if(!list.some(p=>p.id===id))throw error('Jugador inexistente.');const patch=normalizeProfile(body.profile||{},list,id,{admin:s.role==='admin'});return assertRoster(list.map(p=>p.id===id?{...p,...patch}:p));});
    return res.status(200).json(result);
   }
   if(action==='addPlayer'){
    requirePost();requireAdmin(s);
    const result=await mutate('players',players=>{const list=players||[];if(list.length>=MAX_PLAYERS)throw error('Ya hay 50 jugadores cargados.');const id='p'+randomUUID().replaceAll('-','');const profile={...body.profile,number:body.profile.number||availableNumbers(list)[0]};const patch=normalizeProfile(profile,list,id,{admin:true});if(!patch.name||!patch.position)throw error('Completá nombre y posición.');return assertRoster([...list,{id,...patch}]);});
    return res.status(200).json(result);
   }
   if(action==='repairNumbers'){
    requirePost();requireAdmin(s);const ref=storage.doc('players');
    const result=await db.runTransaction(async tx=>{const snap=await tx.get(ref),players=parse(snap)||[];const proposal=repairRosterNumbers(players);
     if(!body.confirm)return {...proposal,revision:revision(snap)};
     if(body.revision!==revision(snap))throw error('El plantel cambió. Revisá de nuevo la propuesta.',409);
     const rev=revision(snap)+1;tx.set(ref,{value:JSON.stringify(proposal.players),revision:rev,updatedAt:now()});return {key:'players',value:JSON.stringify(proposal.players),revision:rev,changes:proposal.changes,shared:true};});return res.status(200).json(result);
   }
   if(action==='deletePlayer'){
    requirePost();requireAdmin(s);const id=body.playerId;
    const result=await mutate('players',players=>{const target=players?.find(p=>p.id===id);if(!target)throw error('Jugador inexistente.');if(target.name.trim().toLowerCase().replace(/\s+/g,' ')==='cris 8')throw error('Cris 8 no se puede eliminar.');return players.filter(p=>p.id!==id);});
    if(safeKey(id))await credentials.doc(id).delete();return res.status(200).json(result);
   }
   if(action==='closeVoting'||action==='reopenVoting'){
    requirePost();requireAdmin(s);const id=body.matchId;if(!safeKey(id))throw error('Partido inválido.');
    const result=await db.runTransaction(async tx=>{
     const ref=storage.doc('matches'),snap=await tx.get(ref),matches=parse(snap)||[];
     const match=matches.find(m=>m.id===id);if(!match)throw error('Partido inexistente.');
     const ballots=action==='closeVoting'?(parse(await tx.get(storage.doc(awardBallotKey(id))))||{}):{};
     const elected=action==='closeVoting'?RECOGNITIONS.flatMap(c=>ballotLeaders(ballots,c.id).filter(w=>eligibleForAward(match,c.id).includes(w.playerId)).map(w=>({label:c.label,playerId:w.playerId,countsForRating:false,source:'vote',votes:w.votes}))):[];
     const next=matches.map(m=>m.id===id?{...m,votingOpen:action==='reopenVoting',awards:[...(m.awards||[]).filter(a=>a.source!=='vote'),...elected]}:m);
     const rev=revision(snap)+1;tx.set(ref,{value:JSON.stringify(next),revision:rev,updatedAt:now()});return {key:'matches',value:JSON.stringify(next),revision:rev,shared:true};
    });
    if(action==='closeVoting'){const match=JSON.parse(result.value).find(m=>m.id===id);result.missions=await settleMissions(match);}
    return res.status(200).json(result);
   }
   if(action==='vote'||action==='awardVote'){
    requirePost();requirePlayer(s);const id=body.matchId;if(!safeKey(id))throw error('Partido inválido.');
    const result=await db.runTransaction(async tx=>{
     const matches=parse(await tx.get(storage.doc('matches')))||[];
     const match=matches.find(m=>m.id===id);if(!match?.votingOpen)throw error('La votación está cerrada.');
     if(!match.participants.some(p=>p.playerId===s.playerId))throw error('Solo votan los participantes de esta fecha.',403);
     const key=action==='vote'?'votes':awardBallotKey(id),ref=storage.doc(key),snap=await tx.get(ref);const values=parse(snap)||{};
     if(action==='vote'){
      if(!match.participants.some(p=>p.playerId===body.candidate))throw error('El candidato no jugó esta fecha.');
      if(values[id]?.[s.playerId])throw error('Ya votaste en este partido.');values[id]={...values[id],[s.playerId]:body.candidate};
     }else{
      if(!RECOGNITIONS.some(c=>c.id===body.category)||!eligibleForAward(match,body.category).includes(body.candidate))throw error('Ese jugador no es elegible para el reconocimiento.');
      if(values[s.playerId]?.[body.category])throw error('Ya votaste esta categoría.');values[s.playerId]={...values[s.playerId],[body.category]:body.candidate};
     }
     const rev=revision(snap)+1;tx.set(ref,{value:JSON.stringify(values),revision:rev,updatedAt:now()});return {value:JSON.stringify(values),revision:rev,key,shared:true};
    });return res.status(200).json(result);
   }
   if(action==='attendance'){
    requirePost();requirePlayer(s);if(!['yes','no','maybe'].includes(body.status))throw error('Elegí una respuesta válida.');
    const result=await db.runTransaction(async tx=>{
     const draft=parse(await tx.get(storage.doc('upcomingMatchday')));
     if(!draft||draft.id!==body.matchId)throw error('La convocatoria cambió. Actualizá la previa.');
     const roster=parse(await tx.get(storage.doc('players')))||[];if(!roster.some(p=>p.id===s.playerId))throw error('Jugador inexistente.');
     const key='attendance_'+draft.id,ref=storage.doc(key),snap=await tx.get(ref),values=parse(snap)||{};values[s.playerId]=body.status;const rev=revision(snap)+1;
     tx.set(ref,{value:JSON.stringify(values),revision:rev,updatedAt:now()});return {value:JSON.stringify(values),revision:rev,key,shared:true};
    });return res.status(200).json(result);
   }
   if(action==='get'){
    const key=req.query.key;accessKey(key,s);const snap=await storage.doc(key).get();let value=snap.exists?snap.data().value:null;if(key==='players'&&!s&&value)value=JSON.stringify(JSON.parse(value).map(({id,name,nickname,number,position,photoUrl})=>({id,name,nickname,number,position,photoUrl})));if(key.startsWith(MISSION_PREFIX)&&s?.role!=='admin'&&value)value=JSON.stringify(toPublicView(JSON.parse(value)));if(key==='magazine'&&s?.role!=='admin'&&value)value=JSON.stringify(JSON.parse(value).filter(e=>e.status==='published'));return res.status(200).json({key,value,revision:revision(snap),shared:true});
   }
   if(action==='list'){
    const prefix=req.query.prefix||'';
    if(prefix!==MISSION_PREFIX)throw error('Listado no disponible.',403);
    const snaps=await storage.get();const keys=snaps.docs.map(d=>d.id).filter(k=>k.startsWith(prefix)&&(s?.role==='admin'||(s?.role==='player'&&k.endsWith('_'+s.playerId))));return res.status(200).json({keys});
   }
   if(action==='set'||action==='delete'){
    requirePost();requireAdmin(s);const key=body.key;accessKey(key,s);
    if(!PUBLIC_KEYS.includes(key)&&!key.startsWith(MISSION_PREFIX))throw error('Registro de solo lectura.',403);
    if(key==='players')throw error('Usá la edición de jugadores para preservar los cambios de cada perfil.');
    if(action==='delete'){
     if(key!=='upcomingMatchday')throw error('No se puede borrar ese registro.');
     await storage.doc(key).delete();return res.status(200).json({key,deleted:true});
    }
    const value=JSON.parse(body.value);
    if(key==='magazine')validateEditions(value);
    if(key==='upcomingMatchday')validatePreview(value,parse(await storage.doc('players').get())||[],!!value.confirmed);
    if(key==='matches'){
     if(!Array.isArray(value))throw error('Partidos inválidos.');
     for(const m of value){if(m.seasonYear!==undefined&&!validSeasonYear(m.seasonYear))throw error('Temporada inválida.');if(!safeKey(m.id)||!Array.isArray(m.participants)||!m.date||!m.mode)throw error('Revisá los datos del partido.');const ids=m.participants.map(p=>p.playerId);for(const team of ['A','B']){const captain=m.captains?.[team];if(captain&&!m.participants.some(p=>p.playerId===captain&&p.team===team))throw error('El capitán debe pertenecer a su equipo.');}if(new Set(ids).size!==ids.length||(m.awards||[]).some(a=>!ids.includes(a.playerId)))throw error('Los participantes y reconocimientos del partido no son válidos.');}
    }
    const ref=storage.doc(key);
    const result=await db.runTransaction(async tx=>{const snap=await tx.get(ref);if(body.revision!==revision(snap))throw error('Los datos cambiaron. Actualizá y volvé a guardar.',409);const rev=revision(snap)+1;tx.set(ref,{value:JSON.stringify(value),revision:rev,updatedAt:now()});return {key,value:JSON.stringify(value),revision:rev,shared:true};});if(key==='upcomingMatchday'&&value?.confirmed)result.missions=await assignDraftMissions(value);return res.status(200).json(result);
   }
   throw error('Acción no disponible.',404);
  }catch(e){const status=e.status||400;res.status(status).json({error:status>=500?'Falta activar el acceso del club en el servidor.':e.message||'No se pudo completar la operación.'});}
 };
}

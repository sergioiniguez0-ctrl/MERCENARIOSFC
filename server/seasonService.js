import {recordSeason,inSeason} from '../src/lib/seasonIdentity.js';
import {activeSeason,seasonArchive} from '../src/lib/seasons.js';
import {recordingGrant,DEFAULT_GALA_RECORDING_ACCESS,GALA_DELIVERY_ORDER} from '../src/lib/galaAccess.js';
import {awardDisplayNames} from '../src/lib/awardPlayerNames.js';
import {albumOrder} from '../src/lib/albumRoster.js';
import {validateAwardTeamLayout} from '../src/lib/awardTeams.js';
import {AWARD_FLYERS} from '../src/lib/awardFlyers.js';
import {AGE_RANGES,FORMATIONS,ROLES,validatePost,validateTeam,publicStats,nameOf} from '../src/lib/seasonPreview.js';
import {annualWinners,galaOpen} from '../src/lib/yearEnd.js';
import {normalizeProfile,assertRoster} from '../src/lib/playerProfile.js';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,180}$/.test(id);
const empty=()=>({activeSeasonYear:2026,seasonRollovers:{},galaMemberRelease:true,galaRecordingAccess:structuredClone(DEFAULT_GALA_RECORDING_ACCESS),ballots:{},specialists:{},teams:{},awardTeamLayouts:{},posts:[],external:[],editions:[],honors:[],awardsOpen:true,awardsResultsPublished:false,rolesOpen:true,galaDeadline:'',galaFlyersPublished:false,attendance:{},assignments:{A:[],B:[]},upcoming:{date:'',time:'',venue:'',mode:'F8'}});
const allowed=new Set(Object.keys(empty()));
const privateKeys=['ballots','specialists','teams'];
function onlyOwn(old,next,id,validate){
 if(!next||typeof next!=='object'||Array.isArray(next))fail('Elecciones inválidas.');
 for(const voter of new Set([...Object.keys(old||{}),...Object.keys(next)])){
  if(voter!==id&&own(next,voter)&&!same(old?.[voter],next[voter]))fail('Solo podés cambiar tu elección.',403);
  if(voter===id&&own(next,voter))validate(next[voter]);
 }
 return own(next,id)?{...old,[id]:next[id]}:Object.fromEntries(Object.entries(old||{}).filter(([k])=>k!==id));
}
export function applySeasonChanges(state,changes,{session,players,matches,now=Date.now()}){
 if(!session)fail('Ingresá al club.',401);
 if(!changes||typeof changes!=='object'||Array.isArray(changes))fail('Cambios inválidos.');
 const admin=session.role==='admin',id=session.playerId,ids=players.map(p=>p.id),me=players.find(p=>p.id===id),next=structuredClone(state);
 const member=()=>{if(!ids.includes(id))fail('Elegí tu perfil de jugador para participar.',403);};
 for(const [key,value] of Object.entries(changes)){
  if(!allowed.has(key))fail('Ese registro no se modifica desde esta pantalla.');
  if(privateKeys.includes(key)){
   member();if(!AGE_RANGES.includes(me.ageRange))fail('Completá tu rango de edad para votar.');
   if(!galaOpen(state,now))fail('La gala está cerrada.',409);
   if(!value||typeof value!=='object'||Array.isArray(value))fail('Votos inválidos.');
   const old=state[key]||{},merged={...old};
   for(const category of new Set([...Object.keys(old),...Object.keys(value)])){
    // Clients see only their own choices; omitted ballots belonging to others survive.
    const before=old[category]||{},visible=own(before,id)?{[id]:before[id]}:{};
    const submitted=value[category]||{};if(!admin&&Object.keys(submitted).some(v=>v!==id))fail('Solo podés enviar tu elección.',403);
    if(same(visible,submitted))continue;
    const parts=/^(20\d{2}):([A-Za-z0-9_-]+)$/.exec(category);if(!parts)fail('Edición inválida.');
    const [,year,kind]=parts;
    const validate=candidate=>{
     if(key==='teams'){validateTeam(candidate,kind,players);return;}
     let candidates=ids;
     if(key==='specialists'){if(!ROLES.some(([r])=>r===kind))fail('Especialidad inválida.');}
     else if(kind==='young')candidates=players.filter(p=>p.ageRange==='18–21').map(p=>p.id);
     else if(['goal','play'].includes(kind))candidates=state.posts.filter(p=>(String(p.date||'').startsWith(year+'-')||p.date===''&&p.year===Number(year))&& (kind==='goal'?p.type==='Gol':['Gol','Asistencia','Atajada','Quite','Jugada'].includes(p.type))).map(p=>p.id);
     else if(!['gold','coach','keeper'].includes(kind))fail('Premio inválido.');
     if(!candidates.includes(candidate))fail('Candidato inválido.');
    };
    // Administrators audit all ballots but still cannot impersonate a voter.
    merged[category]=onlyOwn(before,submitted,id,validate);
   }
   next[key]=merged;continue;
  }
  if(key==='posts'){
   if(!admin)member();if(!Array.isArray(value)||value.length>2000)fail('Publicaciones inválidas.');
   const existing=new Map(state.posts.map(p=>[p.id,p]));const submitted=new Set();
   for(const post of value){if(!safeId(post.id)||submitted.has(post.id))fail('Publicación inválida.');submitted.add(post.id);const previous=existing.get(post.id);
    if(!previous){validatePost(post,players,matches);if(!admin&&(post.date===''||post.protagonistName))fail('Solo el administrador puede agregar nominaciones sin fecha o nombres externos.',403);if((admin?(!['Frase','Gol'].includes(post.type)||post.authorId!=null):post.authorId!==id)||post.voterIds?.length)fail('Autor o votos inválidos.',403);next.posts.push({...post,authorId:admin?'club_admin':id,authorName:admin?'Administrador':nameOf(me),createdAt:new Date(now).toISOString(),voterIds:[]});continue;}
    if(same(post,previous))continue;
    if(admin&&same(post.voterIds,previous.voterIds)&&post.authorId===previous.authorId&&post.authorName===previous.authorName&&post.createdAt===previous.createdAt&&same(post.protagonistIds,previous.protagonistIds)&&post.protagonistName===previous.protagonistName&&post.type===previous.type&&post.mode===previous.mode&&post.matchId===previous.matchId){
     validatePost(post,players,matches);
     const permitted=['date','year','title','description','teams','link'];
     if(Object.keys({...post,...previous}).some(k=>!permitted.includes(k)&&!same(post[k],previous[k])))fail('Solo se puede corregir el texto y la fecha.',403);
     next.posts=next.posts.map(p=>p.id===post.id?post:p);continue;
    }
    if(!same({...post,voterIds:[]},{...previous,voterIds:[]}))fail('La publicación no se puede modificar.',403);
    member();const voters=post.voterIds;if(!Array.isArray(voters)||new Set(voters).size!==voters.length||voters.some(v=>!ids.includes(v)))fail('Votos inválidos.');
    if(previous.authorId===id)fail('No podés votar tu publicación.');
    if(!same(voters.filter(v=>v!==id).sort(),previous.voterIds.filter(v=>v!==id).sort()))fail('Solo podés cambiar tu voto.',403);
    next.posts=next.posts.map(p=>p.id===post.id?{...p,voterIds:voters}:p);
   }
   if([...existing.keys()].some(k=>!submitted.has(k)))fail('No se pueden borrar publicaciones desde esta operación.');continue;
  }
  if(key==='attendance'){member();next.attendance=onlyOwn(state.attendance,value,id,v=>{if(!['Voy','No voy','Por confirmar'].includes(v))fail('Asistencia inválida.');});continue;}
  if(key==='external'&&!admin){member();if(!Array.isArray(value)||value.length!==state.external.length)fail('Solo el administrador carga partidos.',403);next.external=state.external.map(m=>{const submitted=value.find(v=>v.id===m.id);const clean=x=>{const {responses,figureVotes,figureResult,figureTotal,...rest}=x||{};return rest;};if(!submitted||!same(clean(m),clean(submitted)))fail('Partido inválido.',403);const figureVotes=onlyOwn(m.figureVotes||{},submitted.figureVotes||{},id,v=>{if(m.status!=='played'||m.figureVotingOpen===false)fail('La votación está cerrada.',409);if(!m.participantIds.includes(v)&&!(m.guests||[]).some(n=>`guest:${n}`===v))fail('Elegí a alguien que jugó.');});return {...m,figureVotes,responses:onlyOwn(m.responses||{},submitted.responses||{},id,v=>{if(!['Voy','No voy','Por confirmar'].includes(v))fail('Respuesta inválida.');})};});continue;}
  if(!admin)fail('Solo el administrador puede modificar ese registro.',403);
  if(key==='galaRecordingAccess'){if(!value||typeof value!=='object'||Array.isArray(value)||value.year!==2026||typeof value.playerId!=='string'||(value.playerId&&!ids.includes(value.playerId))||!Array.isArray(value.awardKeys)||new Set(value.awardKeys).size!==value.awardKeys.length||value.awardKeys.some(k=>!GALA_DELIVERY_ORDER.includes(k)))fail('Elegí un jugador y premios válidos para el acceso privado.');}
  if(key==='seasonRollovers')fail('El archivo de temporadas se genera en el servidor.');
  if(key==='activeSeasonYear'&&(value!==2027||activeSeason(state)!==2026))fail('Solo se puede iniciar la temporada 2027 desde 2026.');
  if(key==='awardTeamLayouts')validateAwardTeamLayout(value,next,players);
  if(key==='honors')fail('El historial se genera al cerrar la gala; no acepta resultados enviados por el navegador.');
  if(['awardsOpen','awardsResultsPublished','rolesOpen','galaFlyersPublished','galaMemberRelease'].includes(key)){if(typeof value!=='boolean')fail('Estado inválido.');}
  if(key==='galaDeadline'&&value!==''&&(!Number.isFinite(Date.parse(value))||typeof value!=='string'))fail('Fecha de cierre inválida.');
  if(key==='external'){
   if(!Array.isArray(value)||value.length>1000)fail('Partidos externos inválidos.');
   for(const m of value){if(!safeId(m.id)||!m.opponent?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||!['scheduled','played'].includes(m.status))fail('Revisá el encuentro.');
    for(const list of [m.participantIds,m.calledIds])if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(v=>!ids.includes(v)))fail('Jugadores inválidos.');
    if(m.playerStats!==undefined&&(!Array.isArray(m.playerStats)||new Set(m.playerStats.map(p=>p.playerId)).size!==m.playerStats.length||m.playerStats.some(p=>!m.participantIds.includes(p.playerId)||![p.goals,p.assists].every(n=>Number.isInteger(n)&&n>=0&&n<=100))))fail('Estadísticas del partido inválidas.');
    const guests=m.guests||[];if(!Array.isArray(guests)||guests.length>30||guests.some(n=>typeof n!=='string'||!n.trim()||n.length>60)||new Set(guests.map(n=>n.trim().toLocaleLowerCase())).size!==guests.length)fail('Invitados inválidos.');
    if(m.figure&&!m.participantIds.includes(m.figure)&&!guests.some(n=>`guest:${n}`===m.figure))fail('La figura debe haber participado.');if(m.figure){const expected=m.figure.startsWith('guest:')?m.figure.slice(6):players.find(p=>p.id===m.figure)?.name;if(m.status!=='played'||m.figureName!==expected)fail('Figura inválida.');}
    if(m.status==='played'&&(!(m.participantIds.length+guests.length)||![m.for,m.against].every(n=>Number.isInteger(n)&&n>=0)))fail('Resultado inválido.');
    const prior=state.external.find(p=>p.id===m.id);if(!same(m.figureVotes||{},prior?.figureVotes||{}))fail('No se pueden modificar votos de usuarios.',403);if(m.figureVotingOpen!==undefined&&typeof m.figureVotingOpen!=='boolean')fail('Estado de votación inválido.');if(!same(m.responses||{},prior?.responses||{}))fail('No se pueden inventar respuestas de jugadores.');
   }
  }
  if(key==='editions'){if(!Array.isArray(value)||value.some(e=>!safeId(e.id)||!e.title?.trim()||!e.body?.trim()||typeof e.published!=='boolean'))fail('Edición inválida.');}
  if(key==='assignments'){const all=[...(value?.A||[]),...(value?.B||[])];if(!Array.isArray(value?.A)||!Array.isArray(value?.B)||new Set(all).size!==all.length||all.some(v=>!ids.includes(v)))fail('Equipos inválidos.');}
  if(key==='upcoming'&&(!value||typeof value!=='object'||!['F5','F6','F8','F9','F11','Otra'].includes(value.mode)))fail('Previa inválida.');
  next[key]=value;
 }
 if(changes.awardsResultsPublished===true&&galaOpen(next,now))fail('Cerrá la votación antes de publicar los resultados.');
 if(galaOpen(next,now))next.awardsResultsPublished=false;
 return next;
}
function enriched(state,players,matches,votes,magazine,stickerValues={}){return {...empty(),...state,players,matches,votes,albumOrder:albumOrder(players,stickerValues),editions:[...(state.editions||[]),...(magazine||[]).filter(e=>!(state.editions||[]).some(x=>x.id===e.id)).map(e=>({...e,published:e.status==='published'||e.published===true,body:e.body||'',deck:e.deck||''}))]};}
export function projectSeason(data,session){
 const admin=session?.role==='admin',id=session?.playerId,result=structuredClone(data),grant=!galaOpen(data)&&data.players.some(p=>p.id===id)?recordingGrant(data,session):null,canSeeResults=admin||!!grant||(!galaOpen(data)&&data.awardsResultsPublished===true);
 if(grant)result.galaPresenterAccess=grant;else delete result.galaPresenterAccess;
 if(!admin){delete result.galaRecordingAccess;delete result.galaMemberRelease;}
 result.seasonRollovers=Object.fromEntries(Object.entries(data.seasonRollovers||{}).map(([year,entry])=>[year,{year:Number(year),savedAt:entry.savedAt,nextYear:entry.nextYear,matchCount:entry.matchCount,externalCount:entry.externalCount}]));
 result.awardsResultsHidden=!canSeeResults;result.awardsResultsPreview=admin;
 if(!canSeeResults){result.awardTeamLayouts={};}
 if(!canSeeResults)result.honors=(result.honors||[]).filter(e=>e.year!==2026||!!data.seasonRollovers?.['2026']);
 const years=new Set([2026,...Object.keys(data.ballots||{}).map(k=>Number(k.split(':')[0])),...Object.keys(data.teams||{}).map(k=>Number(k.split(':')[0])),...data.matches.map(m=>recordSeason(m))]);result.resolvedAwardsByYear=Object.fromEntries([...years].filter(Number.isInteger).map(year=>[year,canSeeResults&&!galaOpen(data)?annualWinners(data,year):[]]));const hideVoteTotals=award=>{const clean={...awardDisplayNames(award,data)};if(!clean.automatic)delete clean.count;delete clean.selectionCounts;return clean;};
 result.resolvedAwardsByYear=Object.fromEntries(Object.entries(result.resolvedAwardsByYear).map(([year,awards])=>[year,awards.map(hideVoteTotals)]));
 result.honors=(result.honors||[]).map(edition=>({...edition,awards:(edition.awards||[]).map(hideVoteTotals)}));
 if(grant&&data.awardsResultsPublished!==true){result.awardTeamLayouts=Object.fromEntries(Object.entries(result.awardTeamLayouts||{}).filter(([key])=>key.startsWith(grant.year+':')&&grant.awardKeys.includes(key.split(':')[1])));result.resolvedAwardsByYear=Object.fromEntries(Object.entries(result.resolvedAwardsByYear).map(([year,awards])=>[year,Number(year)===grant.year?awards.filter(a=>grant.awardKeys.includes(a.key)):[]]));result.honors=result.honors.filter(e=>e.year===grant.year).map(e=>({...e,awards:e.awards.filter(a=>grant.awardKeys.includes(a.key))}));}
 result.resolvedAwards=result.resolvedAwardsByYear[2026]||[];
 if(!admin){for(const key of privateKeys)result[key]=Object.fromEntries(Object.entries(data[key]||{}).map(([category,votes])=>[category,own(votes,id)?{[id]:votes[id]}:{}]));result.editions=result.editions.filter(e=>e.published);}
 if(grant){for(const key of privateKeys)result[key]={};}
 result.external=result.external.map(m=>{const counts={};for(const v of Object.values(m.figureVotes||{}))counts[v]=(counts[v]||0)+1;const max=Math.max(0,...Object.values(counts));const winners=Object.keys(counts).filter(k=>counts[k]===max);return {...m,figureTotal:Object.values(counts).reduce((a,b)=>a+b,0),figureResult:m.figureVotingOpen===false?winners.map(k=>k.startsWith('guest:')?k.slice(6):data.players.find(p=>p.id===k)?.name||'Jugador'):[],figureVotes:admin?m.figureVotes||{}:own(m.figureVotes,id)?{[id]:m.figureVotes[id]}:{}};});
 if(!session){
  const pick=(row,keys)=>Object.fromEntries(keys.filter(k=>row[k]!==undefined).map(k=>[k,row[k]]));
  return {...empty(),activeSeasonYear:activeSeason(data),seasonRollovers:result.seasonRollovers,galaMemberRelease:false,galaRecordingAccess:null,awardsOpen:galaOpen(data),awardsResultsPublished:data.awardsResultsPublished===true,awardsResultsHidden:!canSeeResults,rolesOpen:false,
   players:data.players.map(p=>pick(p,['id','name','nickname','number','position','photoUrl'])),
   matches:data.matches.map(m=>({...pick(m,['id','date','seasonYear','mode','teamAName','teamBName','venue']),scoreA:m.scoreA??(m.participants||[]).reduce((n,p)=>n+(Number(p.team==='A'?p.goals:p.ownGoals)||0),0),scoreB:m.scoreB??(m.participants||[]).reduce((n,p)=>n+(Number(p.team==='B'?p.goals:p.ownGoals)||0),0),participants:[],awards:[]})),
   votes:{},albumOrder:result.albumOrder||[],resolvedAwards:[],resolvedAwardsByYear:{},
   publicAwards:result.resolvedAwards.map(a=>pick(a,['key','title','names'])),
   external:result.external.filter(m=>m.status==='played').map(m=>pick(m,['id','date','opponent','status','for','against','venue','mode','figureResult'])),
   editions:result.editions.map(e=>pick(e,['id','date','seasonYear','title','deck','body','protagonist','matchId','published'])),
   upcoming:pick(data.upcoming||{},['date','time','venue','mode'])};
 }

 return result;
}
export function createSeasonService({db,now=Date.now}){
 const storage=db.collection('mercenarios').doc('shared').collection('storage');
 const parse=s=>s.exists?JSON.parse(s.data().value):null;
 const rev=s=>s.exists?s.data().revision||0:0;
 return async({session,changes,revision,method})=>db.runTransaction(async tx=>{
  const [ss,ps,ms,vs,mag,sv]=await Promise.all(['season2026','players','matches','votes','magazine','stickerValues'].map(k=>tx.get(storage.doc(k))));
  const players=parse(ps)||[],matches=parse(ms)||[],votes=parse(vs)||{},state={...empty(),...(parse(ss)||{})};
  let requested=changes?structuredClone(changes):{};
  if(method==='POST'){
   if(!session)fail('Ingresá al club.',401);
   if(revision!==rev(ss))fail('El club cambió. Recargamos los datos; intentá de nuevo.',409);
   if(requested?.galaFlyersPublished===true){
    if(session.role!=='admin')fail('Solo el administrador puede habilitar los flyers.',403);
    const images=await Promise.all(AWARD_FLYERS.map(f=>tx.get(db.collection('clubAwardFlyers').doc(f.key))));
    if(images.some(s=>!s.exists))fail('Cargá los 12 flyers antes de habilitarlos.');
   }
   if(requested?.honors){if(session.role!=='admin'||galaOpen(state,now()))fail('Cerrá la gala para guardar la edición.',403);const year=Number(requested.honors.at(-1)?.year);if(!Number.isInteger(year)||year<2020||year>2099||state.honors.some(e=>e.year===year)||requested.honors.length!==state.honors.length+1)fail('Edición ya guardada o inválida.');state.honors.push({year,savedAt:new Date(now()).toISOString(),awards:annualWinners(enriched(state,players,matches,votes,parse(mag),parse(sv)||{}),year)});requested={...requested};delete requested.honors;}
   if(requested.activeSeasonYear!==undefined){
    if(session.role!=='admin')fail('Solo el administrador puede activar temporadas.',403);
    if(requested.activeSeasonYear!==2027||activeSeason(state)!==2026||Object.keys(requested).length!==1)fail('Revisá la transición de temporada.');
    if(galaOpen(state,now()))fail('Cerrá la gala de 2026 antes de iniciar la nueva temporada.');
    const ref=db.collection('clubSeasonArchives').doc('2026'),existing=await tx.get(ref),source=enriched(state,players,matches,votes,parse(mag),parse(sv)||{}),snapshot=existing.exists?existing.data():{...seasonArchive(source,2026,now()),awards:annualWinners(source,2026)};
    if(Buffer.byteLength(JSON.stringify(snapshot),'utf8')>850000)fail('El archivo requiere dividirse antes de activar la temporada. No se modificó ningún dato.');
    if(!existing.exists)tx.set(ref,snapshot);
    if(!state.honors.some(e=>e.year===2026))state.honors.push({year:2026,savedAt:snapshot.savedAt,awards:snapshot.awards});
    state.seasonRollovers={...(state.seasonRollovers||{}),2026:{savedAt:snapshot.savedAt,nextYear:2027,matchCount:snapshot.matches.length,externalCount:snapshot.external.length}};
   }
   const next=applySeasonChanges(state,requested,{session,players,matches,now:now()});
   if(Buffer.byteLength(JSON.stringify(next),'utf8')>850000)fail('La edición llegó al límite de tamaño. Archivá el contenido antes de agregar más.');
   tx.set(storage.doc('season2026'),{value:JSON.stringify(next),revision:rev(ss)+1,updatedAt:now()});
   return {data:projectSeason(enriched(next,players,matches,votes,parse(mag),parse(sv)||{}),session),revision:rev(ss)+1};
  }
  return {data:projectSeason(enriched(state,players,matches,votes,parse(mag),parse(sv)||{}),session),revision:rev(ss)};
 });
}

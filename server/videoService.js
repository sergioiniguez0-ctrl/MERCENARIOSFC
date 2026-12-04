import {randomUUID} from 'node:crypto';
import {readSession} from './security.js';
export const VIDEO_LIMITS={bytes:25*1024*1024,seconds:60};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
export function validateClip(v){
 if(!['video/mp4','video/webm'].includes(v.type))fail('Usá un video MP4 o WebM.');
 if(!Number.isInteger(v.size)||v.size<1||v.size>VIDEO_LIMITS.bytes)fail('El clip debe pesar hasta 25 MB.');
 if(!Number.isFinite(v.duration)||v.duration<=0||v.duration>60)fail('El clip debe durar hasta 60 segundos.');
 if(typeof v.title!=='string'||!v.title.trim()||v.title.length>100)fail('Escribí un título de hasta 100 caracteres.');
 if(typeof v.description!=='string'||v.description.length>1500)fail('La descripción admite hasta 1500 caracteres.');
}
export function createVideoHandler({db,bucket,env=process.env,now=Date.now}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{
   const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('club_session='))?.slice(13);
   const session=readSession(token,env.CLUB_SESSION_SECRET,now());
   if(!session)fail('Ingresá al club para ver las jugadas.',401);
   if(session.role==='player'){
    const credential=await db.collection('clubCredentials').doc(session.playerId).get();
    if(!credential.exists||credential.data().version!==session.version)fail('Volvé a ingresar al club.',401);
   }
   if(!['GET','POST'].includes(req.method))fail('Método no permitido.',405);
   const action=req.query?.action||'list';
   if(req.method==='GET'&&action==='list'){
    const snapshot=await db.collection('clubVideos').where('status','==','ready').limit(100).get();
    const clips=snapshot.docs.map(d=>{const v=d.data();return {id:d.id,title:v.title,description:v.description,createdAt:v.createdAt};}).sort((a,b)=>b.createdAt-a.createdAt);
    return res.status(200).json({enabled:!!bucket,clips,limits:VIDEO_LIMITS});
   }
   if(!bucket)fail('Falta activar el almacenamiento de videos del club.',503);
   const videos=db.collection('clubVideos');
   if(req.method==='GET'&&action==='play'){
    if(!/^[a-f0-9-]{36}$/.test(req.query.id||''))fail('Video inválido.');
    const snap=await videos.doc(req.query.id).get();
    if(!snap.exists||snap.data().status!=='ready')fail('Video no disponible.',404);
    const v=snap.data();
    const [url]=await bucket.file(v.path,{generation:v.generation}).getSignedUrl({version:'v4',action:'read',expires:now()+300000,responseDisposition:'inline'});
    res.statusCode=302;res.setHeader('Location',url);return res.end();
   }
   if(req.method!=='POST'||session.role!=='admin')fail('Solo el administrador puede subir videos.',403);
   if(req.headers.origin!==(env.CLUB_ORIGIN||`https://${req.headers.host}`))fail('Origen inválido.',403);
   const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});
   if(Buffer.byteLength(raw)>5000)fail('Solicitud demasiado grande.',413);
   const body=JSON.parse(raw);
   if(action==='prepare'){
    validateClip(body);
    const id=randomUUID(),path=`club-videos/${id}`;
    const quota=videos.doc(`quota-${new Date(now()).toISOString().slice(0,10)}`);
    await db.runTransaction(async tx=>{const q=await tx.get(quota);const count=q.exists?q.data().count:0;if(count>=10)fail('Se alcanzó el límite diario de 10 intentos de carga.',429);tx.set(quota,{count:count+1});});
    const [policy]=await bucket.file(path).generateSignedPostPolicyV4({expires:now()+600000,fields:{'Content-Type':body.type},conditions:[['content-length-range',1,VIDEO_LIMITS.bytes]]});
    await videos.doc(id).set({path,type:body.type,size:body.size,duration:body.duration,title:body.title.trim(),description:body.description.trim(),createdAt:now(),status:'pending'});
    return res.status(200).json({id,policy});
   }
   if(action==='finish'){
    if(!/^[a-f0-9-]{36}$/.test(body.id||''))fail('Video inválido.');
    const ref=videos.doc(body.id),snap=await ref.get();
    if(!snap.exists)fail('Carga inexistente.',404);
    const v=snap.data();if(v.status==='ready')return res.status(200).json({id:body.id});
    if(now()-v.createdAt>900000)fail('La carga venció. Volvé a seleccionar el archivo.');
    const [meta]=await bucket.file(v.path).getMetadata();
    if(Number(meta.size)!==v.size||Number(meta.size)>VIDEO_LIMITS.bytes||meta.contentType!==v.type)fail('El archivo no coincide con el video seleccionado.');
    const [head]=await bucket.file(v.path,{generation:meta.generation}).download({start:0,end:63});
    if(v.type==='video/mp4'?head.toString('ascii',4,8)!=='ftyp':head.subarray(0,4).toString('hex')!=='1a45dfa3')fail('El archivo no es un video compatible.');
    await ref.update({status:'ready',generation:String(meta.generation)});
    return res.status(200).json({id:body.id});
   }
   fail('Acción desconocida.');
  }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'No se pudo completar la operación de video. Intentá nuevamente.'});}
 };
}

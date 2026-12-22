import {randomUUID} from 'node:crypto';
import {MAX_VIDEO_BYTES,validateVideoDetails,isMp4Header} from '../src/lib/videoFiles.js';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
export function createVideoService({db,getVideoBucket,now=()=>Date.now()}){
 const records=db.collection('clubVideos');
 async function bucket(){if(!getVideoBucket)throw fail('Falta activar Firebase Storage para los videos.',503);return getVideoBucket();}
 function clean(d){return {id:d.id,title:d.title,matchId:d.matchId||'',size:d.size,createdAt:d.createdAt};}
 async function record(id){if(!validId(id))throw fail('Video inválido.');const ref=records.doc(id),snap=await ref.get();if(!snap.exists)throw fail('Video no disponible.',404);return {ref,data:snap.data()};}
 return async function video(action,{req,res,body,session,origin}){
  if(!session)throw fail('Ingresá con tu PIN para ver los videos.',401);
  if(['videoStatus','videoList','videoPlay'].includes(action)){if(req.method!=='GET')throw fail('Esta consulta necesita GET.',405);}
  else {if(req.method!=='POST')throw fail('Esta acción necesita POST.',405);if(session.role!=='admin')throw fail('Solo el administrador puede subir o borrar videos.',403);}
  if(action==='videoList'){
   const snap=await records.where('status','==','published').limit(100).get();
   return res.status(200).json({videos:snap.docs.map(s=>clean(s.data())).sort((a,b)=>b.createdAt-a.createdAt)});
  }
  if(action==='videoStatus'){
   if(session.role!=='admin')throw fail('Esta consulta corresponde al administrador.',403);
   try{await bucket();return res.status(200).json({ready:true,maxBytes:MAX_VIDEO_BYTES});}
   catch{return res.status(200).json({ready:false,maxBytes:MAX_VIDEO_BYTES,message:'Falta activar el almacenamiento de videos. Revisá Firebase Storage (plan Blaze), el bucket y los permisos de la cuenta del servidor.'});}
  }
  if(action==='videoStart'){
   const details=validateVideoDetails(body);
   const matchId=body.matchId||'';
   if(typeof matchId!=='string'||matchId.length>180)throw fail('Partido inválido.');
   if(matchId){
    const shared=db.collection('mercenarios').doc('shared').collection('storage');
    const external=matchId.startsWith('external:');const snap=await shared.doc(external?'season2026':'matches').get();
    const data=snap.exists?JSON.parse(snap.data().value):external?{}:[];
    const games=external?data.external||[]:data;
    if(!games.some(m=>(external?'external:'+m.id:m.id)===matchId))throw fail('El partido seleccionado no existe.');
   }
   const b=await bucket(),id=randomUUID(),path=`club-videos/${id}.mp4`;
   // A unique object and generation precondition prevent replacing a published file.
   const file=b.file(path,{generation:0});
   const [uploadUrl]=await file.createResumableUpload({origin,metadata:{contentType:'video/mp4',contentLength:details.size,cacheControl:'private, max-age=0, no-store'}});
   await records.doc(id).set({id,path,bucket:b.name,...details,matchId,status:'pending',createdAt:now()});
   return res.status(200).json({id,uploadUrl});
  }
  const {ref,data}=await record(req.method==='GET'?req.query?.id:body.id);
  const b=await bucket();if(data.bucket!==b.name)throw fail('El almacenamiento de este video no coincide con el configurado.',503);
  if(action==='videoFinish'){
   if(data.status==='published')return res.status(200).json({video:clean(data)});
   if(data.status!=='pending'||now()-data.createdAt>86400000)throw fail('La carga venció. Volvé a elegir el archivo.');
   const file=b.file(data.path),[meta]=await file.getMetadata(),size=Number(meta.size);
   if(size!==data.size||size>MAX_VIDEO_BYTES||meta.contentType!=='video/mp4'){
    await file.delete({ifGenerationMatch:meta.generation});await ref.delete();throw fail('El archivo recibido no coincide o supera los 100 MB.');
   }
   const pinned=b.file(data.path,{generation:meta.generation}),[header]=await pinned.download({start:0,end:63,validation:false});
   if(!isMp4Header(header)){await pinned.delete();await ref.delete();throw fail('El contenido del archivo no corresponde a un MP4 compatible.');}
   const next={...data,status:'published',generation:String(meta.generation),publishedAt:now()};
   await ref.set(next);return res.status(200).json({video:clean(next)});
  }
  if(action==='videoPlay'){
   if(data.status!=='published')throw fail('Video no disponible.',404);
   const [url]=await b.file(data.path,{generation:data.generation}).getSignedUrl({version:'v4',action:'read',expires:now()+3600000,responseType:'video/mp4',responseDisposition:'inline'});
   return res.status(200).json({url});
  }
  if(action==='videoDelete'){
   await b.file(data.path,data.generation?{generation:data.generation}:{}).delete({ignoreNotFound:true});await ref.delete();return res.status(200).json({deleted:true});
  }
  throw fail('Acción de video inválida.');
 };
}

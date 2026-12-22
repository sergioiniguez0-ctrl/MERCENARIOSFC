// Reuse the existing Firebase service account. Never create a bucket or enable billing automatically.
export function videoBucketResolver(storage,projectId,configuredName){
 let cached;
 return async()=>{
  if(cached)return cached;
  const names=configuredName?[configuredName]:[`${projectId}.firebasestorage.app`,`${projectId}.appspot.com`];
  for(const name of names){
   const b=storage.bucket(name);
   try{await b.getMetadata();cached=b;return b;}
   catch(e){if(Number(e.code)!==404)throw e;}
  }
  throw Object.assign(new Error('Falta activar Firebase Storage y crear el bucket de videos.'),{status:503});
 };
}

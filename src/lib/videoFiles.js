export const MAX_VIDEO_BYTES=100000000;
export function validateVideoDetails({title,size,type}){
 if(typeof title!=='string'||!title.trim()||title.trim().length>100)throw new Error('Escribí un título de hasta 100 caracteres.');
 if(!Number.isSafeInteger(size)||size<12||size>MAX_VIDEO_BYTES)throw new Error('El MP4 debe pesar como máximo 100 MB.');
 if(type!=='video/mp4')throw new Error('Elegí un video en formato MP4.');
 return {title:title.trim(),size,type};
}
export function isMp4Header(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 const text=(a,z)=>String.fromCharCode(...b.slice(a,z));
 return b.length>=12&&text(4,8)==='ftyp'&&/^(isom|iso[2-9]|mp4[12]|avc1|dash|M4V |MSNV)$/.test(text(8,12));
}

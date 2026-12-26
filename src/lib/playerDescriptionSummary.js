// Keep the stored profile intact; show a concise version of legacy long profiles.
export function conciseDescription(value){
 const text=String(value||'').trim(),words=text.split(/\s+/).filter(Boolean);
 if(words.length<=45)return text;
 const target=Math.ceil(words.length/2),limit=Math.min(45,target),prefix=words.slice(0,limit).join(' ');
 const sentences=prefix.match(/^.*[.!?](?=\s|$)/)?.[0];
 return sentences&&sentences.split(/\s+/).length>=35?sentences:prefix.replace(/[,;:]$/,'')+'…';
}

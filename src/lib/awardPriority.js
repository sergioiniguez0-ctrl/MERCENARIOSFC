// Individual season awards precede ideal teams and specialist mentions.
export const AWARD_PRIORITY=['gold','young','goals','assists','keeper','coach','goal','play','pj','F11','F8','F6','F5','capitan','motivador','creacion','definicion','marca','ultimo','salida','cabeza','libres','penales','corners','arquero'];
export function prioritizedAwards(awards=[]){const rank=key=>{const n=AWARD_PRIORITY.indexOf(key);return n<0?AWARD_PRIORITY.length:n;};return [...awards].sort((a,b)=>rank(a.key)-rank(b.key)||(Number(b.year)||0)-(Number(a.year)||0)||String(a.key).localeCompare(String(b.key)));}

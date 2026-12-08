const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/\s+/g,' ').trim();
export function parseMatchText(text,players){
 const result={teamAName:'',teamBName:'',participants:[],declared:{},errors:[]};let side=null;const used=new Set();
 for(const [i,raw] of text.split(/\r?\n/).entries()){const line=raw.trim();if(!line)continue;const header=line.match(/^equipo\s*([ab])\s*:\s*(.+)$/i);if(header){side=header[1].toUpperCase();result[`team${side}Name`]=header[2].trim();continue;}
 const score=line.match(/^resultado\s*:\s*(\d+)\s*[-–:]\s*(\d+)$/i);if(score){result.declared={A:Number(score[1]),B:Number(score[2])};continue;}
 if(!side){result.errors.push(`Línea ${i+1}: indicá Equipo A: o Equipo B: antes de los jugadores.`);continue;}
 if(/-\s*\d/.test(line)){result.errors.push(`Línea ${i+1}: no se admiten estadísticas negativas.`);continue;}
 const split=line.search(/\d+\s*(?:gol(?:es)?|g\b|asistencias?|asist\b|a\b|autogol(?:es)?|en contra)/i);const name=(split<0?line:line.slice(0,split)).replace(/[:;,\-\s]+$/,'').trim(),stats=split<0?'':line.slice(split);
 const found=players.filter(p=>[p.name,p.nickname].filter(Boolean).some(n=>norm(n)===norm(name)));if(found.length!==1){result.errors.push(`Línea ${i+1}: ${name||line} ${found.length?'es ambiguo':'no coincide con un nombre o apodo'}.`);continue;}const p=found[0];if(used.has(p.id)){result.errors.push(`Línea ${i+1}: ${p.name} aparece más de una vez.`);continue;}used.add(p.id);
 const part={playerId:p.id,position:p.position,team:side,goals:0,assists:0,ownGoals:0};let remaining=stats;
 for(const [key,re] of [['ownGoals',/(\d+)\s*(?:autogol(?:es)?|en contra)\b/gi],['goals',/(\d+)\s*(?:gol(?:es)?|g)\b/gi],['assists',/(\d+)\s*(?:asistencias?|asist|a)\b/gi]]){let count=0;remaining=remaining.replace(re,(_,n)=>{part[key]+=Number(n);count++;return ''});if(count>1)result.errors.push(`Línea ${i+1}: repetiste ${key}; revisá los datos.`);}
 if(remaining.replace(/[\s,;:+.⚽👟]/gu,''))result.errors.push(`Línea ${i+1}: no se pudo interpretar «${remaining.trim()}».`);
 result.participants.push(part);
 }
 for(const s of ['A','B'])if(!result[`team${s}Name`]||!result.participants.some(p=>p.team===s))result.errors.push(`Completá el nombre y jugadores del equipo ${s}.`);
 for(const s of ['A','B']){const goals=result.participants.reduce((n,p)=>n+(p.team===s?p.goals:p.ownGoals),0);if(result.declared[s]!==undefined&&result.declared[s]!==goals)result.errors.push(`El resultado del equipo ${s} (${result.declared[s]}) no coincide con los goles cargados (${goals}).`);}
 return result;
}

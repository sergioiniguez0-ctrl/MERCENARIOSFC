import {ROLES,FORMATIONS,keyFor} from './seasonPreview.js';
import {annualWinners} from './yearEnd.js';
export function createGalaDemo(source){const d=structuredClone(source);if(!d.players.length)return d;const ps=d.players,ids=ps.map(p=>p.id),pick=n=>ids[n%ids.length];d.players=ps.map((p,i)=>({...p,ageRange:i%4===0?'18–21':p.ageRange||'+30'}));d.awardsOpen=false;d.galaDeadline='';d.demoInvented=true;d.ballots={};d.specialists={};d.teams={};
 const choices={gold:ps.find(p=>p.name==='Lee')?.id||pick(2),young:pick(0),coach:ps.find(p=>p.name==='Chuwa')?.id||pick(4),keeper:ps.find(p=>p.name==='Chicho')?.id||pick(8)};
 for(const [key,id] of Object.entries(choices))d.ballots[keyFor(2026,key)]=Object.fromEntries(ids.map((v,i)=>[v,i<Math.ceil(ids.length*.65)?id:key==='young'?pick(0):pick(i)]));
 const post=(id,type,title,protagonist)=>({id,type,title,description:'Historia inventada exclusivamente para mostrar la gala terminada.',date:'2026-12-01',mode:'F5',teams:'Equipo Verde vs Equipo Negro',protagonistIds:[protagonist],authorId:pick(1),authorName:ps[1]?.name||ps[0].name,voterIds:ids.filter(v=>v!==pick(1)).slice(0,7),createdAt:'2026-12-01T23:00:00Z'});
 d.posts=[...d.posts,post('demo_gala_goal','Gol','Golazo de mitad de cancha · Ejemplo',pick(2)),post('demo_gala_play','Jugada','Pared y asistencia de taco · Ejemplo',pick(0)),post('demo_gala_phrase','Frase','Yo la tenía controlada · Ejemplo',pick(3))];
 for(const [key,id] of [['goal','demo_gala_goal'],['play','demo_gala_play']])d.ballots[keyFor(2026,key)]=Object.fromEntries(ids.map(v=>[v,id]));
 ROLES.forEach(([role],n)=>{d.specialists[keyFor(2026,role)]=Object.fromEntries(ids.map((v,i)=>[v,pick(i<Math.ceil(ids.length*.7)?n:i+n)]))});
 for(const [mode,formation] of Object.entries(FORMATIONS)){const size=formation.reduce((a,b)=>a+b,0);if(ids.length>=size)d.teams[keyFor(2026,mode)]=Object.fromEntries(ids.map(v=>[v,ids.slice(0,size)]));}
 d.honors=[{year:2026,savedAt:'2026-12-31T23:00:00Z',awards:annualWinners(d,2026),invented:true}];return d;
}

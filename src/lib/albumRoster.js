import {portraitFor} from './playerPortraits.js';
const number=p=>p.number!==null&&p.number!==''&&Number.isFinite(Number(p.number))?Number(p.number):Infinity;
const rating=value=>{const n=typeof value==='object'&&value!==null?value.value:value;return n!==null&&n!==''&&n!==undefined&&Number.isFinite(Number(n))?Number(n):-Infinity;};
const tie=(a,b)=>number(a)-number(b)||String(a.name||'').localeCompare(String(b.name||''),'es')||String(a.id).localeCompare(String(b.id));
export function albumOrder(players,values={}){return [...players].sort((a,b)=>{const av=rating(values[a.id]),bv=rating(values[b.id]);return (av===bv?0:bv-av)||tie(a,b);}).map(p=>p.id);}
export function albumCards(players,ratings={},order=[],failed=[]){
 const indexes=new Map(order.map((id,i)=>[id,i])),bad=new Set(failed);
 return players.map(p=>({...p,name:p.name?.trim()||'Jugador',position:portraitFor(p)?.position||p.position,photo:portraitFor(p)?.photo||null,sticker:p.number??'—'})).filter(p=>p.photo&&!bad.has(p.id)).sort((a,b)=>{const av=rating(ratings[a.id]),bv=rating(ratings[b.id]);if(av!==bv)return bv-av;return (indexes.get(a.id)??Infinity)-(indexes.get(b.id)??Infinity)||tie(a,b);});
}

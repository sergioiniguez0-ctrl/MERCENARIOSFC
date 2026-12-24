import {FORMATIONS,keyFor} from './seasonPreview.js';
import {awardPlayerName as nameOf} from './awardPlayerNames.js';
export const AWARD_BENCH={F5:0,F6:0,F8:3,F11:5};
export const AWARD_POSITIONS=['ARQ','DFC','LAT','MCD','MC','VOL','MCO','EXT','SD','DC'];
const rankPlayers=(a,b)=>(b.votes-a.votes)||(Number(a.player.number??999)-Number(b.player.number??999))||a.player.id.localeCompare(b.player.id);
export function awardTeam(data,mode,year=2026){
 const formation=FORMATIONS[mode];if(!formation)return null;
 const size=formation.reduce((a,b)=>a+b,0),players=data.players||[],byId=new Map(players.map(p=>[p.id,p]));
 const ballots=Object.values(data.teams?.[keyFor(year,mode)]||{}).filter(team=>Array.isArray(team)&&team.length===size&&new Set(team).size===size&&team.every(id=>byId.has(id)));
 if(!ballots.length)return null;
 const counts=new Map();for(const team of ballots)for(const id of team)counts.set(id,(counts.get(id)||0)+1);
 const ranked=[...counts].map(([id,votes])=>({player:byId.get(id),votes})).sort(rankPlayers),selected=ranked.slice(0,size),reserves=ranked.slice(size,size+AWARD_BENCH[mode]);
 // Assign the elected roster to the most supported ballot slots without reusing anyone.
 const weights=Array.from({length:size},(_,slot)=>selected.map(c=>ballots.filter(team=>team[slot]===c.player.id).length)),memo=new Map();
 function solve(slot,mask){if(slot===size)return {score:0,order:[]};if(memo.has(mask))return memo.get(mask);let best=null;for(let j=0;j<size;j++){if(mask&(1<<j))continue;const tail=solve(slot+1,mask|(1<<j)),score=weights[slot][j]+tail.score;if(!best||score>best.score)best={score,order:[j,...tail.order]};}memo.set(mask,best);return best;}
 const order=solve(0,0).order;let slot=0;
 const lineup=formation.flatMap((count,row)=>Array.from({length:count},(_,col)=>({playerId:selected[order[slot++]].player.id,position:row===0?'ARQ':row===1?'DFC':row===2?'MC':'DC',x:Math.round((col+1)*100/(count+1)),y:Math.round(86-row*(72/(formation.length-1)))})));
 const saved=data.awardTeamLayouts?.[keyFor(year,mode)];if(Array.isArray(saved)&&saved.length===size&&new Set(saved.map(p=>p.playerId)).size===size&&saved.every(p=>lineup.some(q=>q.playerId===p.playerId))&&saved.filter(p=>p.position==='ARQ').length===1)for(const item of lineup){const override=saved.find(x=>x.playerId===item.playerId);if(override&&AWARD_POSITIONS.includes(override.position)&&[override.x,override.y].every(Number.isFinite)){item.position=override.position;item.x=Math.max(6,Math.min(94,override.x));item.y=Math.max(10,Math.min(90,override.y));}}
 const ids=lineup.map(p=>p.playerId),benchIds=reserves.map(c=>c.player.id),boundaryTie=ranked[size-1]?.votes===ranked[size]?.votes||reserves.length>0&&ranked[size+reserves.length-1]?.votes===ranked[size+reserves.length]?.votes;
 return {key:mode,title:`Equipo ideal ${mode}`,kind:'team',team:true,ids:[...ids,...benchIds],names:ids.map(id=>nameOf(byId.get(id))),benchIds,benchNames:benchIds.map(id=>nameOf(byId.get(id))),lineup,count:ballots.length,starterCount:size,benchLimit:AWARD_BENCH[mode],missingBench:AWARD_BENCH[mode]-benchIds.length,selectionCounts:Object.fromEntries(ranked.map(c=>[c.player.id,c.votes])),tieBreakNote:boundaryTie?'Empate en el corte de selección: los jugadores empatados se ordenan por dorsal.':''};
}
export function validateAwardTeamLayout(value,state,players){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>100)throw Error('Formaciones de premiación inválidas.');
 for(const [key,lineup] of Object.entries(value)){
  if(JSON.stringify(state.awardTeamLayouts?.[key])===JSON.stringify(lineup))continue;
  const match=/^(20\d{2}):(F5|F6|F8|F11)$/.exec(key);if(!match)throw Error('Edición o modalidad inválida.');
  const award=awardTeam({...state,players,awardTeamLayouts:{}},match[2],Number(match[1]));
  if(!award||!Array.isArray(lineup)||lineup.length!==award.starterCount||new Set(lineup.map(p=>p.playerId)).size!==award.starterCount||lineup.some(p=>!award.lineup.some(q=>q.playerId===p.playerId)||!AWARD_POSITIONS.includes(p.position)||![p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100))||lineup.filter(p=>p.position==='ARQ').length!==1)throw Error('Usá los titulares elegidos, sin repetir y con un solo arquero.');
 }
 return value;
}

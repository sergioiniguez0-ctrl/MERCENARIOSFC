import {withRatingHistory,computeMatchRating} from './rating.js';
import {rankingSnapshot} from './weeklyJournal.js';
import {isOfficialMode,teamGoalsFor} from './sportsConfig.js';
export function fullRanking(players,matches,votes={}){
 const rated=withRatingHistory(matches,votes),ranked=rankingSnapshot(players,rated,votes),official=rated.filter(m=>isOfficialMode(m.mode)),latest=official.map(m=>m.date).sort().at(-1);
 const order=list=>players.map(p=>{const h=list.filter(m=>m.participants.some(x=>x.playerId===p.id));return {id:p.id,pj:h.length,avg:h.length?h.reduce((s,m)=>s+computeMatchRating(m,p.id,votes[m.id]).rating,0)/h.length:0}}).sort((a,b)=>b.avg-a.avg||b.pj-a.pj);
 const prior=order(official.filter(m=>m.date!==latest)),now=order(official);
 return ranked.map(p=>{const history=official.filter(m=>m.participants.some(x=>x.playerId===p.id)).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).map(m=>({...m,performance:computeMatchRating(m,p.id,votes[m.id])}));const old=prior.find(x=>x.id===p.id);return {...p,history,average:p.avg,goals:history.reduce((s,m)=>s+m.performance.goals,0),assists:history.reduce((s,m)=>s+m.performance.assists,0),cleanSheets:history.filter(m=>m.performance.cleanSheet).length,votes:history.reduce((s,m)=>s+m.performance.votes,0),movement:!p.pj?null:!old.pj?'nuevo':prior.findIndex(x=>x.id===p.id)-now.findIndex(x=>x.id===p.id),form:history.slice(0,4).map(m=>m.performance.win?'G':m.performance.teamGoals===m.performance.rivalGoals?'E':'P')};});
}
export function captainHistory(matches){
 const rows=new Map(),games=[...matches].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 for(const m of games)for(const side of ['A','B']){const id=m.captains?.[side];if(!id||!m.participants.some(p=>p.playerId===id&&p.team===side))continue;const other=side==='A'?'B':'A',gf=teamGoalsFor(m,side),ga=teamGoalsFor(m,other),r=rows.get(id)||{id,pj:0,wins:0,draws:0,losses:0,gf:0,ga:0,games:[]};r.pj++;r.gf+=gf;r.ga+=ga;r[gf>ga?'wins':gf===ga?'draws':'losses']++;r.games.push(m);rows.set(id,r);}
 return {rows:[...rows.values()].sort((a,b)=>b.wins/b.pj-a.wins/a.pj||b.pj-a.pj),games};
}

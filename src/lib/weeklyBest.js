import {computeMatchRating,progressiveRating,RATING_CONFIG} from './rating.js';
import {coefficientsFor,teamGoalsFor} from './sportsConfig.js';
import {externalPlayerStats} from './seasonPreview.js';
import {weekRange,localToday} from './weeklyJournal.js';
const round=n=>Math.round(n*100)/100;
const amount=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
export const weeklyGroup=position=>position==='ARQ'?'ARQ':['DFC','LAT','DEF'].includes(position)?'DEF':['DC','SD','EXT','DEL'].includes(position)?'DEL':'MED';
export function weeklyIdeal(ranking,mode='F8'){
 const counts={F5:[1,1,2,1],F6:[1,2,2,1],F8:[1,3,2,2],F11:[1,4,3,3]}[mode]||[1,3,2,2],groups=['ARQ','DEF','MED','DEL'],used=new Set(),lines=groups.map((group,i)=>({group,target:counts[i],players:ranking.filter(p=>p.group===group).slice(0,counts[i])}));
 for(const line of lines)for(const p of line.players)used.add(p.id);
 return {mode,formation:counts.join('–'),lines,missing:lines.reduce((n,l)=>n+l.target-l.players.length,0),bench:ranking.filter(p=>!used.has(p.id)).slice(0,7)};
}
export function buildWeeklyBest({players=[],matches=[],votes={},external=[],missions=[],date=localToday(),today=localToday(),mode='F8'}){
 const range=weekRange(date),inWeek=d=>typeof d==='string'&&d>=range.start&&d<=range.end&&d<=today;
 const rows=new Map(players.map(p=>[p.id,{id:p.id,name:p.name,position:p.position,number:p.number,photoUrl:p.photoUrl,games:[],goals:0,assists:0,wins:0,draws:0,figures:0,missions:0,clubPj:0}]));
 const completed=new Set(missions.filter(m=>m.status==='completed').map(m=>m.matchId+'|'+m.playerId));
 function add(match,part,{club=false,rating,forGoals,againstGoals,figure=false,awards=0,provisional=false}){
  const row=rows.get(part.playerId);if(!row||row.games.some(g=>g.id===(club?'external:':'internal:')+match.id))return;
  const group=weeklyGroup(part.position||row.position),coef=coefficientsFor(part.position||row.position),goals=amount(part.goals),assists=amount(part.assists),saves=amount(part.saves);
  const clean=['ARQ','DEF'].includes(group)&&againstGoals===0;
  const mission=!club&&completed.has(match.id+'|'+part.playerId)?1:0;
  // Fixed scales, never normalized against another player's score.
  const weighted={performance:rating/10*5,contribution:Math.min(5,goals*.7*coef.goal+assists*.4*coef.assist+(clean?.5:0)+(group==='ARQ'?Math.min(1,saves/10):0))/5*2.5,results:forGoals>againstGoals?1.5:forGoals===againstGoals?.75:0,recognition:Math.min(2,(figure?1:0)+awards+mission)/2};
  const components=Object.fromEntries(Object.entries(weighted).map(([key,value])=>[key,value*.4]));
  const base=6+Object.values(components).reduce((a,b)=>a+b,0),bonus=club?base*.1:0;
  row.goals+=goals;row.assists+=assists;row.wins+=forGoals>againstGoals?1:0;row.draws+=forGoals===againstGoals?1:0;row.figures+=figure?1:0;row.missions+=mission;row.clubPj+=club?1:0;
  row.games.push({id:(club?'external:':'internal:')+match.id,date:match.date,club,mode:match.mode,group,rating:round(rating),goals,assists,saves,clean,figure,mission,awards,provisional,components:Object.fromEntries(Object.entries(components).map(([k,v])=>[k,round(v)])),startingScore:6,base:round(base),bonus:round(bonus),score:round(base+bonus)});
 }
 for(const m of matches.filter(m=>inWeek(m.date)&&!['scheduled','cancelled'].includes(m.status))){
  const count={};for(const id of Object.values(votes[m.id]||{}))if((m.participants||[]).some(p=>p.playerId===id))count[id]=(count[id]||0)+1;
  const max=Math.max(0,...Object.values(count)),closed=m.votingOpen===false;
  for(const p of m.participants||[]){const r=computeMatchRating(m,p.playerId,closed?votes[m.id]:{});if(!r)continue;const awards=(m.awards||[]).filter(a=>a.playerId===p.playerId);const figure=awards.some(a=>/figura|mvp/i.test(a.label||''))||closed&&max>0&&count[p.playerId]===max;
   add(m,p,{rating:r.rating,forGoals:teamGoalsFor(m,p.team),againstGoals:teamGoalsFor(m,p.team==='A'?'B':'A'),figure,awards:awards.filter(a=>!/figura|mvp/i.test(a.label||'')).length,provisional:!closed});
  }
 }
 for(const m of external.filter(m=>m.status==='played'&&inWeek(m.date))){
  const counts={};for(const id of Object.values(m.figureVotes||{}))counts[id]=(counts[id]||0)+1;const max=Math.max(0,...Object.values(counts));
  for(const p of externalPlayerStats(m,players)){const player=rows.get(p.playerId);if(!player)continue;const stat=(m.playerStats||[]).find(s=>s.playerId===p.playerId)||{},position=stat.position||player.position,coef=coefficientsFor(position),clean=['ARQ','DEF'].includes(weeklyGroup(position))&&m.against===0;
   const rating=Math.max(2,Math.min(10,progressiveRating(amount(p.goals)*RATING_CONFIG.GOAL_INC*coef.goal+amount(p.assists)*RATING_CONFIG.ASSIST_INC*coef.assist+(m.for>m.against?RATING_CONFIG.WIN_INC:0)+(clean?RATING_CONFIG.CLEAN_SHEET_INC:0))-amount(stat.ownGoals)));
   add(m,{...p,position,saves:stat.saves},{club:true,rating,forGoals:m.for,againstGoals:m.against,figure:m.figureVotingOpen===false&&max>0&&counts[p.playerId]===max,provisional:m.figureVotingOpen!==false});
  }
 }
 const ranking=[...rows.values()].filter(p=>p.games.length).map(p=>{const pj=p.games.length,groups=p.games.reduce((n,g)=>(n[g.group]=(n[g.group]||0)+1,n),{});return {...p,pj,group:Object.keys(groups).sort((a,b)=>groups[b]-groups[a]||a.localeCompare(b))[0],average:round(p.games.reduce((n,g)=>n+g.rating,0)/pj),score:round(p.games.reduce((n,g)=>n+g.score,0)/pj),bonus:round(p.games.reduce((n,g)=>n+g.bonus,0)/pj)};}).sort((a,b)=>b.score-a.score||b.pj-a.pj||a.name.localeCompare(b.name,'es'));
 return {range,ranking,ideal:weeklyIdeal(ranking,mode),matchCount:new Set(ranking.flatMap(p=>p.games.map(g=>g.id))).size,provisional:ranking.some(p=>p.games.some(g=>g.provisional))};
}

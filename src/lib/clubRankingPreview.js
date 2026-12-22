import {fullRanking} from './fullRanking.js';
import {externalPlayerStats} from './seasonPreview.js';
import {progressiveRating,RATING_CONFIG} from './rating.js';
import {coefficientsFor,posGroupOf} from './sportsConfig.js';

const round=value=>Math.round(value*100)/100;
// A read-only scenario: existing ranking score + each completed club match's
// performance points. Uses the same external performance formula as weeklyBest.
export function clubRankingPreview(data){
 const rows=fullRanking(data.players,data.matches,data.votes).map(player=>({...player,originalScore:player.rankingScore,clubPoints:0,clubPj:0,clubGoals:0,clubAssists:0,clubMvp:0}));
 const byId=new Map(rows.map(player=>[player.id,player]));
 const seen=new Set();
 for(const match of data.external||[]){
  if(match.status!=='played'||seen.has(match.id))continue;seen.add(match.id);
  for(const part of externalPlayerStats(match,data.players)){
   const player=byId.get(part.playerId);if(!player)continue;
   const stat=(match.playerStats||[]).find(p=>p.playerId===part.playerId)||{};
   const position=stat.position||player.position,coef=coefficientsFor(position);
   const clean=['ARQ','DEF'].includes(posGroupOf(position))&&Number(match.against)===0;
   const merit=part.goals*RATING_CONFIG.GOAL_INC*coef.goal+part.assists*RATING_CONFIG.ASSIST_INC*coef.assist+(Number(match.for)>Number(match.against)?RATING_CONFIG.WIN_INC:0)+(clean?RATING_CONFIG.CLEAN_SHEET_INC:0);
   player.clubPoints+=Math.max(RATING_CONFIG.MIN,Math.min(RATING_CONFIG.MAX,progressiveRating(merit)-Math.max(0,Number(stat.ownGoals)||0)));
   player.clubPj++;player.clubGoals+=part.goals;player.clubAssists+=part.assists;
   // The server supplies finalized figure names to members without exposing ballots.
   if(match.figureVotingOpen===false&&(match.figureResult||[]).some(name=>[player.name,player.nickname].includes(name)))player.clubMvp++;
  }
 }
 return rows.map(player=>({...player,clubPoints:round(player.clubPoints),rankingScore:round(player.originalScore+player.clubPoints),pj:player.pj+player.clubPj,goals:player.goals+player.clubGoals,assists:player.assists+player.clubAssists})).sort((a,b)=>b.rankingScore-a.rankingScore||b.pj-a.pj||b.presenciasF56-a.presenciasF56);
}

import {fullRanking} from './fullRanking.js';
import {externalPlayerStats} from './seasonPreview.js';
import {progressiveRating,RATING_CONFIG} from './rating.js';
import {coefficientsFor,posGroupOf} from './sportsConfig.js';

const round=value=>Math.round(value*100)/100;
export const RANKING_MIN_MATCHES=10;
export const RANKING_FULL_CONFIDENCE_MATCHES=5;
export function adjustedRankingAverage(average,pj){
 if(!pj)return {confidence:0,rankingScore:0,rankingEligible:false};
 const confidence=Math.min(1,pj/RANKING_FULL_CONFIDENCE_MATCHES);
 const lifted=7+(average-6)*confidence;
 // Preserve differences while tapering exceptional scores towards 9.5.
 const adjusted=lifted>9?9+(lifted-9)/(1+2*(lifted-9)):lifted;
 return {confidence:Math.round(confidence*100),rankingScore:round(adjusted),rankingEligible:pj>=RANKING_MIN_MATCHES};
}
// Each official internal / completed club match carries equal weight, followed
// by confidence regularization and the display lift. Stored match notes stay intact.
export function clubRankingPreview(data){
 const rows=fullRanking(data.players,data.matches,data.votes).map(player=>({...player,originalScore:player.rankingScore,internalTotal:player.history.reduce((total,match)=>total+match.performance.rating,0),internalPj:player.pj,clubPoints:0,clubPj:0,clubGoals:0,clubAssists:0,clubMvp:0}));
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
 return rows.map(player=>{const pj=player.internalPj+player.clubPj,rawAverage=pj?(player.internalTotal+player.clubPoints)/pj:0;return {...player,clubPoints:round(player.clubPoints),clubAverage:player.clubPj?round(player.clubPoints/player.clubPj):null,rawAverage:round(rawAverage),...adjustedRankingAverage(rawAverage,pj),pj,goals:player.goals+player.clubGoals,assists:player.assists+player.clubAssists};}).sort((a,b)=>Number(b.rankingEligible)-Number(a.rankingEligible)||b.rankingScore-a.rankingScore||b.confidence-a.confidence||b.pj-a.pj||a.name.localeCompare(b.name,'es'));
}

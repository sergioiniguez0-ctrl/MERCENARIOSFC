import {publicStats} from './seasonPreview.js';
export const PREPARED_SEASON=2027;
export function activeSeason(data){const year=Number(data?.activeSeasonYear);return Number.isInteger(year)&&year>=2026?year:2026;}
export function seasonYears(data){return [...new Set([2026,PREPARED_SEASON,activeSeason(data),...(data?.matches||[]).map(m=>Number(String(m.date).slice(0,4))),...(data?.external||[]).map(m=>Number(String(m.date).slice(0,4)))])].filter(y=>Number.isInteger(y)&&y>=2020&&y<=2099).sort((a,b)=>b-a);}
export function seasonView(data,year=activeSeason(data)){
 const inYear=row=>String(row.date||'').startsWith(`${year}-`)||!row.date&&Number(row.year)===Number(year),matches=(data.matches||[]).filter(inYear),ids=new Set(matches.map(m=>m.id));
 return {...data,selectedSeasonYear:Number(year),players:(data.players||[]).map(p=>{const {publicTotals,...player}=p;return player;}),matches,external:(data.external||[]).filter(inYear),posts:(data.posts||[]).filter(inYear),editions:(data.editions||[]).filter(inYear),votes:Object.fromEntries(Object.entries(data.votes||{}).filter(([id])=>ids.has(id)))};
}
export function seasonArchive(data,year,now=Date.now()){
 const view=seasonView(data,year),categories=key=>key.startsWith(`${year}:`)||Number(year)===2026&&!key.includes(':'),pick=key=>Object.fromEntries(Object.entries(data[key]||{}).filter(([id])=>categories(id)));
 return structuredClone({year,savedAt:new Date(now).toISOString(),players:view.players,matches:view.matches,external:view.external,posts:view.posts,editions:view.editions,votes:view.votes,ballots:pick('ballots'),specialists:pick('specialists'),teams:pick('teams'),awardTeamLayouts:pick('awardTeamLayouts')});
}

export function playerSeasonTotals(data,playerId){return seasonYears(data).sort((a,b)=>a-b).map(year=>{const view=seasonView(data,year),row=publicStats(view.players,view.matches,view.external).find(p=>p.id===playerId);return {year,pj:row?.pj||0,goals:row?.goals||0,assists:row?.assists||0};});}

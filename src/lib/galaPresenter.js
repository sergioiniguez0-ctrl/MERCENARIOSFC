import {awardDisplayNames,awardPlayerName} from './awardPlayerNames.js';
import {ceremonyAward} from './awardCeremony.js';
export const GALA_DELIVERY_ORDER=['F5','F6','F8','F11','penales','libres','corners','ultimo','cabeza','marca','salida','creacion','definicion','arquero','capitan','motivador','pj','play','goal','coach','keeper','assists','goals','young','gold'];
// Presentation is local to the administrator and never changes publication state.
export function presenterQueue(data,user,year=2026){if(user?.role!=='admin')return [];return GALA_DELIVERY_ORDER.map(key=>ceremonyAward(data,key,year)).filter(Boolean);}
export function galaSummaryRows(awards,data){return awards.map(original=>{const a=awardDisplayNames(original,data);let names=[...(a.names||[]),...(a.team?a.benchNames||[]:[])];if(data&&['goal','play'].includes(a.key)){const people=[...new Set((a.ids||[]).flatMap(id=>(data.posts||[]).find(p=>p.id===id)?.protagonistIds||[]))].map(id=>data.players.find(p=>p.id===id)).filter(Boolean).map(awardPlayerName);if(people.length)names=[...people,...names];}return {key:a.key,title:a.title,names,tied:!!a.tied};});}

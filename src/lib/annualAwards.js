import {inSeason} from './seasonIdentity.js';
export const TEAM_SLOTS = ['Arquero','Defensor izquierdo','Defensor central','Defensor derecho','Mediocampista izquierdo','Mediocampista derecho','Delantero izquierdo','Delantero derecho'];
export const emptyBallot = () => ({team:Array(8).fill(''),gold:'',young:'',goal:{player:'',match:'',description:''},play:{player:'',match:'',description:''}});
export const isYouthEligible = p => p.age !== null && p.age !== '' && Number.isInteger(Number(p.age)) && Number(p.age)>=18 && Number(p.age)<=21;
export function validateBallot(ballot, players, matches, year) {
 const ids=new Set(players.map(p=>p.id));
 if(!Array.isArray(ballot.team)||ballot.team.length!==8||ballot.team.some(id=>!ids.has(id))||new Set(ballot.team).size!==8)throw new Error('Completá los ocho puestos sin repetir jugadores.');
 if(!ids.has(ballot.gold))throw new Error('Elegí tu Balón de Oro.');
 if(players.some(isYouthEligible)&&!players.some(p=>p.id===ballot.young&&isYouthEligible(p)))throw new Error('Elegí un juvenil con edad registrada entre 18 y 21 años.');
 for(const category of ['goal','play']){
  const choice=ballot[category];
  const match=matches.find(m=>m.id===choice?.match&&inSeason(m,year));
  if(!match||!ids.has(choice.player)||!match.participants?.some(p=>p.playerId===choice.player))throw new Error('Elegí un partido del año y un participante para el gol y la jugada.');
  if(!choice.description?.trim()||choice.description.length>300)throw new Error('Describí el gol y la jugada en hasta 300 caracteres.');
 }
 return ballot;
}

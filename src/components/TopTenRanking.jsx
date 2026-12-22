import {clubRankingPreview} from '../lib/clubRankingPreview.js';
import React,{useState,useId} from 'react';
import {PlayerPhoto} from './PlayerPicker.jsx';
import './topTenRanking.css';

const score=value=>value.toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2});
export function rankingLeaders(data){
 return clubRankingPreview(data).filter(player=>player.rankingEligible).slice(0,10).map(player=>({...player,mvp:(player.clubMvp||0)+player.history.filter(match=>{
  if((match.awards||[]).some(award=>award.playerId===player.id&&/figura|mvp/i.test(award.label||'')))return true;
  if(match.votingOpen!==false)return false;
  const counts={};for(const id of Object.values(data.votes?.[match.id]||{}))if(match.participants.some(p=>p.playerId===id))counts[id]=(counts[id]||0)+1;
  const max=Math.max(0,...Object.values(counts));return max>0&&counts[player.id]===max;
 }).length}));
}
export default function TopTenRanking({data}){
 const [expanded,setExpanded]=useState(false),id=useId(),leaders=rankingLeaders(data);
 return <section className="ranking-interactive" aria-label="Ranking del plantel">
  <button type="button" className="ranking-podium" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(value=>!value)}>
   <span className="ranking-podium-brand">PROMEDIO GENERAL · CONFIANZA</span><span className="ranking-podium-title">LOS 3 DEL RANKING</span>
   <span className="ranking-podium-players">{leaders.filter(player=>player.rankingEligible).slice(0,3).map((player,index)=><span className={`ranking-podium-player ranking-place-${index+1}`} key={player.id}>
    <span className="ranking-medal" aria-label={`Puesto ${index+1}`}>{index+1}</span><PlayerPhoto player={player}/><strong>{player.name}</strong><span className="ranking-podium-meta">{player.position||'—'} · #{player.number??'—'}</span><b>{score(player.rankingScore)} <small>prom.</small></b>
   </span>)}</span>
   <span className="ranking-podium-action">{expanded?'Cerrar top 10 ↑':'Tocá para ver los 10 mejores ↓'}</span>
  </button>
  <div id={id} hidden={!expanded} className="ranking-top-ten">
   <h1>Los 10 mejores del plantel</h1><p className="s-help">Promedio de partidos internos y contra clubes, ajustado por confianza y elevado aproximadamente un punto. Mínimo 10 partidos para entrar al top 10, sumando F8/F9 internos y encuentros finalizados contra otros clubes. Confianza del 100 % desde 5 partidos. Solo aparecen quienes cumplen el mínimo, aunque la lista tenga menos de diez jugadores.</p>
   {leaders.length?<ol className="ranking-player-list">{leaders.map((player,index)=><li key={player.id}>
    <article className="ranking-player-card" aria-label={`${player.name} · Confianza ${player.confidence}%${player.rankingEligible?'':' · Provisional'}`}><div className="ranking-player-heading"><span className="ranking-player-place" aria-label={`Puesto ${index+1}`}>{index+1}</span><PlayerPhoto player={player}/><div><h2>{player.name}</h2><p><span>Posición <b>{player.position||'—'}</b></span><span>Camiseta <b>#{player.number??'—'}</b></span></p></div></div>
     <dl className="ranking-player-stats">{[['Partidos',player.pj],['Goles',player.goals],['Asistencias',player.assists],['MVP',player.mvp],['Puntaje',score(player.rankingScore)]].map(([label,value])=><div key={label}><dt>{label}</dt><dd title={label==='Puntaje'?`Confianza ${player.confidence}%${player.rankingEligible?'':' · Provisional'}`:undefined}>{value}</dd></div>)}</dl>
    </article>
   </li>)}</ol>:<p className="s-empty">Todavía no hay jugadores con los 10 partidos necesarios para entrar al ranking.</p>}
  </div>
 </section>;
}

import {clubRankingPreview} from '../lib/clubRankingPreview.js';
import React,{useState,useId} from 'react';
import {fullRanking} from '../lib/fullRanking.js';
import {PlayerPhoto} from './PlayerPicker.jsx';
import './topTenRanking.css';

const score=value=>value.toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2});
export function rankingLeaders(data,includeClubs=false){
 return (includeClubs?clubRankingPreview(data):fullRanking(data.players,data.matches,data.votes)).slice(0,10).map(player=>({...player,mvp:(player.clubMvp||0)+player.history.filter(match=>{
  if((match.awards||[]).some(award=>award.playerId===player.id&&/figura|mvp/i.test(award.label||'')))return true;
  if(match.votingOpen!==false)return false;
  const counts={};for(const id of Object.values(data.votes?.[match.id]||{}))if(match.participants.some(p=>p.playerId===id))counts[id]=(counts[id]||0)+1;
  const max=Math.max(0,...Object.values(counts));return max>0&&counts[player.id]===max;
 }).length}));
}
export default function TopTenRanking({data}){
 const [expanded,setExpanded]=useState(false),[includeClubs,setIncludeClubs]=useState(false),id=useId(),leaders=rankingLeaders(data,includeClubs);
 return <section className="ranking-interactive" aria-label="Ranking del plantel">
  <button type="button" className="ranking-podium" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(value=>!value)}>
   <span className="ranking-podium-brand">{includeClubs?'SIMULACIÓN · CON OTROS CLUBES':'MERCENARIOS FC'}</span><span className="ranking-podium-title">LOS 3 DEL RANKING</span>
   <span className="ranking-podium-players">{leaders.slice(0,3).map((player,index)=><span className={`ranking-podium-player ranking-place-${index+1}`} key={player.id}>
    <span className="ranking-medal" aria-label={`Puesto ${index+1}`}>{index+1}</span><PlayerPhoto player={player}/><strong>{player.name}</strong><span className="ranking-podium-meta">{player.position||'—'} · #{player.number??'—'}</span><b>{score(player.rankingScore)} <small>pts</small></b>
   </span>)}</span>
   <span className="ranking-podium-action">{expanded?'Cerrar top 10 ↑':'Tocá para ver los 10 mejores ↓'}</span>
  </button>
  <div id={id} hidden={!expanded} className="ranking-top-ten">
   <h1>Los 10 mejores del plantel</h1><label className="ranking-simulation-toggle"><input type="checkbox" checked={includeClubs} onChange={event=>setIncludeClubs(event.target.checked)}/>Simular sumando partidos contra otros clubes</label>{includeClubs&&<p className="s-help">Vista previa: puntaje actual + puntos de cada encuentro finalizado contra clubes. No modifica el ranking definitivo.</p>}{includeClubs&&<div className="ranking-comparison"><table><caption>Ranking actual y simulado</caption><thead><tr><th>Jugador</th><th>Actual</th><th>Clubes</th><th>Simulado</th></tr></thead><tbody>{leaders.map(player=><tr key={player.id}><th scope="row">{player.name}</th><td>{score(player.originalScore)}</td><td>+{score(player.clubPoints)}</td><td><b>{score(player.rankingScore)}</b></td></tr>)}</tbody></table></div>}
   {leaders.length?<ol className="ranking-player-list">{leaders.map((player,index)=><li key={player.id}>
    <article className="ranking-player-card"><div className="ranking-player-heading"><span className="ranking-player-place" aria-label={`Puesto ${index+1}`}>{index+1}</span><PlayerPhoto player={player}/><div><h2>{player.name}</h2><p><span>Posición <b>{player.position||'—'}</b></span><span>Camiseta <b>#{player.number??'—'}</b></span></p></div></div>
     <dl className="ranking-player-stats">{[['Partidos',player.pj],['Goles',player.goals],['Asistencias',player.assists],['MVP',player.mvp],['Puntaje',score(player.rankingScore)]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </article>
   </li>)}</ol>:<p className="s-empty">Todavía no hay jugadores en el plantel.</p>}
  </div>
 </section>;
}

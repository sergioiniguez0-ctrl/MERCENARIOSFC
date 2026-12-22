import React from 'react';
import {fullRanking} from '../lib/fullRanking.js';
import {PlayerPhoto} from './PlayerPicker.jsx';
import './topTenRanking.css';

export default function TopTenRanking({data,onFullRanking}){
 const leaders=fullRanking(data.players,data.matches,data.votes).slice(0,10);
 return <section className="top-ten" aria-labelledby="top-ten-title">
  <div className="s-heading"><span className="s-eyebrow">RANKING DE PUNTAJE DE LA APP</span><h1 id="top-ten-title">Top 10 del plantel</h1><p>Los diez primeros de todo el plantel, ordenados por su puntaje en el ranking general.</p></div>
  {leaders.length?<><div className="top-ten-labels" aria-hidden="true"><span>Jugador</span><span>Puntaje</span></div><ol className="top-ten-list">{leaders.map((player,index)=><li key={player.id} className={index<3?'top-ten-podium':undefined}><span className="top-ten-place" aria-label={`Puesto ${index+1}`}>{index+1}</span><span className="top-ten-player"><PlayerPhoto player={player}/><strong>{player.name}</strong></span><strong className="top-ten-score">{player.rankingScore.toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})}<small>pts</small></strong></li>)}</ol></>:<p className="s-empty">Todavía no hay jugadores en el plantel.</p>}
  <button className="s-button secondary" onClick={onFullRanking}>Ver ranking completo</button>
 </section>;
}

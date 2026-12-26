import React from 'react';
import {playerSeasonTotals} from '../lib/seasons.js';
import './playerSeasonTotals.css';
export default function PlayerSeasonTotals({data,playerId,compact=false}){
 const rows=playerSeasonTotals(data,playerId);
 return <section className={`player-season-totals ${compact?'compact':''}`} aria-label="Totales por temporada"><strong>Totales</strong><div>{rows.map(row=><div className="player-season-total" key={row.year}><b>{row.year}</b><dl>{[['PJ',row.pj],['G',row.goals],['A',row.assists]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>)}</div>{!compact&&<small>PJ: partidos · G: goles · A: asistencias. Cada año se cuenta por separado.</small>}</section>;
}

import ClassicPublicClub from './ClassicPublicClub.jsx';
import CampaignHome from './CampaignHome.jsx';
import React from 'react';
import SponsorStrip from './SponsorStrip.jsx';
import './publicClub.css';
const dateLabel=value=>value?new Date(`${value}T12:00:00`).toLocaleDateString('es-AR',{day:'numeric',month:'long'}):'';
function Stories({editions}){return <section className="pc-stories"><span className="s-eyebrow">CÓDIGO MERCENARIO</span><h2>Historias de la cancha</h2>{editions.length?editions.map(e=><article className="s-panel" key={e.id}><small>{dateLabel(e.date)}</small><h3>{e.title}</h3><p>{e.deck}</p>{e.body&&<details><summary>Leer la crónica</summary><div className="pc-story-body">{e.body}</div></details>}</article>):<p className="s-empty">Las próximas crónicas aparecerán acá cuando se publiquen.</p>}</section>}
function Score({match}){return <article className="s-panel pc-match"><small>{dateLabel(match.date)}{match.venue?` · ${match.venue}`:''}</small><div className="s-score"><span>{match.external?'Mercenarios FC':match.teamAName}</span><strong>{match.external?match.for:match.scoreA}–{match.external?match.against:match.scoreB}</strong><span>{match.external?match.opponent:match.teamBName}</span></div>{!!match.figureResult?.length&&<p>⭐ Figura: {match.figureResult.join(' · ')}</p>}</article>}
function AdminPublicClub({page,data,go}){
 const editions=[...(data.editions||[])].filter(e=>e.published||e.status==='published').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const matches=[...(data.matches||[]),...(data.external||[]).filter(m=>m.status==='played').map(m=>({...m,external:true}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const upcoming=data.upcoming||{};
 const awards=data.publicAwards||data.resolvedAwards||[];
 return <div className="public-club">
 {page==='inicio'&&<><CampaignHome go={go}/>{upcoming.date&&<section className="s-panel"><span className="s-eyebrow">PRÓXIMO ENCUENTRO</span><h2>{dateLabel(upcoming.date)}{upcoming.time?` · ${upcoming.time}`:''}</h2><p>{[upcoming.venue,upcoming.mode].filter(Boolean).join(' · ')}</p></section>}<SponsorStrip/></>}
 {(page==='resultados'||page==='diario')&&<><div className="s-heading"><span className="s-eyebrow">DENTRO Y FUERA DE LA CANCHA</span><h1>{page==='diario'?'Diario Mercenario':'Resultados'}</h1></div>{page==='resultados'&&(matches.length?matches.map(m=><Score key={`${m.external?'club':'interno'}:${m.id}`} match={m}/>):<p className="s-empty">El próximo capítulo todavía está por jugarse.</p>)}{page==='diario'&&<Stories editions={editions}/>}</>}
 {page==='multimedia'&&<><div className="s-heading"><span className="s-eyebrow">MOMENTOS MERCENARIOS</span><h1>Las historias quedan.</h1><p>Protagonistas y recuerdos de nuestra camiseta.</p></div><section className="s-panel"><span className="s-eyebrow">LOS ELEGIDOS</span><h2>Premios Mercenarios</h2>{awards.length?awards.map(a=><article className="pc-award" key={a.key}><h3>🏆 {a.title}</h3><p>{a.names?.join(' · ')}</p></article>):<p>Los ganadores se anunciarán cuando el administrador habilite los resultados.</p>}</section><section className="s-panel"><h2>Más momentos del equipo</h2><p>Encontrá nuestras fotos y videos en Instagram.</p><a className="s-button secondary" href="https://www.instagram.com/mercenarios.sm/" target="_blank" rel="noopener noreferrer">@mercenarios.sm ↗</a></section></>}
 </div>
}

export default function PublicClub(props){return props.user?.role==='admin'?<AdminPublicClub {...props}/>:<ClassicPublicClub {...props}/>;}

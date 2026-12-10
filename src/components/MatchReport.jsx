import React,{useState} from 'react';
import {PlayerPhoto} from './PlayerPicker.jsx';
import {nameOf} from '../lib/seasonPreview.js';

// Existing records retain their original notes; sections are presentation only.
export function splitMatchNotes(notes=''){
 const text=String(notes).replace(/\r\n/g,'\n');
 const marker=text.search(/^CRÓNICA\s*$/m);
 const header=marker<0?'':text.slice(0,marker).trim();
 const rest=marker<0?text:text.slice(marker).replace(/^CRÓNICA\s*\n?/,'');
 const ratingsAt=rest.search(/^UNO POR UNO\s*$/m);
 return {summary:header.split('\n').filter(Boolean),chronicle:(ratingsAt<0?rest:rest.slice(0,ratingsAt)).trim(),ratings:ratingsAt<0?'':rest.slice(ratingsAt).replace(/^UNO POR UNO\s*\n?/,'').trim()};
}
const row={display:'flex',alignItems:'center',gap:12,minWidth:0};
export default function MatchReport({match,players=[],canViewDetails=false,onEdit,onLogin,compact=false,currentUserId,onFigureVote,isAdmin=false,onCloseFigureVoting}){
 const parts=splitMatchNotes(match.notes);
 const [candidate,setCandidate]=useState('');const guests=match.guests||[];const roster=(match.status==='played'?match.participantIds:match.calledIds)||[];
 const coach=players.find(p=>p.id===match.coachId),captain=players.find(p=>p.id===match.captainId);
 return <section className="s-panel s-shirt-match" style={{overflow:'hidden'}}>
  <div className="s-row"><span className="s-eyebrow">DEFENDIENDO LA CAMISETA · {match.mode} · {match.status==='played'?'FINAL':'PRÓXIMO PARTIDO'}</span>{onEdit&&<button className="s-button secondary" onClick={onEdit}>Editar encuentro</button>}</div>
  <div className="s-score"><span>Mercenarios FC</span><strong>{match.status==='played'?`${match.for}–${match.against}`:'VS'}</strong><span>{match.opponent}</span></div>
  {match.status==='played'&&<section className="s-panel"><h3>⭐ Figura del partido</h3>{match.figureVotingOpen===false?<p>{match.figureResult?.length?match.figureResult.join(' · ')+' · Elegida por los usuarios':'Votación cerrada sin votos'}</p>:<><p>Votación abierta para todos los usuarios · {match.figureTotal||0} votos. Los votos individuales solo los ve su autor y el administrador.</p>{currentUserId&&onFigureVote?<><label>Tu figura<select value={candidate||match.figureVotes?.[currentUserId]||''} onChange={e=>setCandidate(e.target.value)}><option value="">Elegí a quien jugó</option>{players.filter(p=>roster.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}{guests.map(n=><option key={n} value={`guest:${n}`}>{n} · Invitado</option>)}</select></label><button className="s-button" disabled={!candidate} onClick={()=>onFigureVote(candidate)}>{match.figureVotes?.[currentUserId]?'Actualizar mi voto':'Votar figura'}</button>{match.figureVotes?.[currentUserId]&&<p>✅ Tu voto está registrado.</p>}</>:<p>Ingresá con tu usuario de jugador para votar.</p>}</>}{isAdmin&&<div className="s-stack"><details className="s-vote-details"><summary style={{cursor:'pointer',fontWeight:700,padding:'14px 0'}}>🔎 Auditoría de votos · {Object.keys(match.figureVotes||{}).length}</summary><p className="s-help">Solo visible para el administrador. Cada usuario puede registrar una elección.</p>{Object.entries(match.figureVotes||{}).length?<div style={{overflowX:'auto'}}><table className="s-table"><thead><tr><th scope="col">Usuario que votó</th><th scope="col">Figura elegida</th></tr></thead><tbody>{Object.entries(match.figureVotes||{}).map(([voter,candidate])=><tr key={voter}><td>{players.find(p=>p.id===voter)?.name||'Usuario no disponible'}</td><td>{candidate.startsWith('guest:')?candidate.slice(6)+' · Invitado':players.find(p=>p.id===candidate)?.name||'Jugador no disponible'}</td></tr>)}</tbody></table></div>:<p>Todavía no hay votos registrados.</p>}</details>{match.figureVotingOpen!==false&&onCloseFigureVoting&&<><p className="s-help">Al cerrar se publica la figura elegida por los usuarios, incluidos los empates, y no se aceptan más votos.</p><button className="s-button" onClick={onCloseFigureVoting}>🔒 Cerrar votación de figura</button></>}</div>}</section>}<p className="s-help">{match.date.split('-').reverse().join('/')} {match.time&&`· ${match.time}`} · {match.venue}</p>
  {parts.summary.length>0&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,margin:'20px 0'}}>{parts.summary.map((line,i)=>{const colon=line.indexOf(':');return <div key={i} style={{background:'#0c1d15',padding:16,borderRadius:12,border:'1px solid #314a37'}}><small style={{display:'block',color:'#b8ef8b',fontWeight:700,fontSize:14,marginBottom:6}}>{colon<0?'DEL PARTIDO':line.slice(0,colon)}</small><span style={{fontSize:16,lineHeight:1.6}}>{colon<0?line:line.slice(colon+1).trim()}</span></div>})}</div>}
  {canViewDetails?<details className="s-vote-details" open={!compact}>
   <summary style={{cursor:'pointer',fontWeight:700,padding:'14px 0',fontSize:16}}>Jugadores y crónica · {roster.length+guests.length} jugadores</summary>
   <h3>Representaron al club</h3>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10,margin:'16px 0'}}>{roster.map(id=>{const p=players.find(p=>p.id===id);return <div key={id} style={{...row,padding:10,background:'#102319',borderRadius:12}}><PlayerPhoto player={p}/><div style={{minWidth:0}}><b style={{display:'block',overflowWrap:'anywhere'}}>{p?.name||nameOf(p)}</b>{p?.nickname&&p.nickname!==p.name&&<small style={{display:'block',color:'#b2bfae'}}>{p.nickname}</small>}</div></div>})}</div>
   {guests.length>0&&<div className="s-panel"><h3>🤝 Invitados</h3>{guests.map((n,i)=><p key={i}>{n} · Invitado</p>)}</div>}{(coach||captain)&&<p className="s-help">{coach&&`DT: ${coach.name}`}{coach&&captain?' · ':''}{captain&&`Capitán: ${captain.name}`}</p>}
   {parts.chronicle&&<details className="s-vote-details"><summary style={{cursor:'pointer',fontSize:16,fontWeight:700,padding:'14px 0'}}>Leer crónica completa</summary><div style={{whiteSpace:'pre-wrap',fontSize:16,lineHeight:1.85,padding:'12px 0',overflowWrap:'anywhere'}}>{parts.chronicle}</div></details>}
   {parts.ratings&&<details className="s-vote-details"><summary style={{cursor:'pointer',fontSize:16,fontWeight:700,padding:'14px 0'}}>Uno por uno · notas de la crónica</summary><p style={{whiteSpace:'pre-wrap',fontSize:16,lineHeight:1.85,overflowWrap:'anywhere'}}>{parts.ratings}</p></details>}
  </details>:onLogin&&<button className="s-button secondary" onClick={onLogin}>Ingresá para ver jugadores y crónica</button>}
 </section>;
}

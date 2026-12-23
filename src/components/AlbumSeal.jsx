import React from 'react';
import {AwardIcon} from './AwardCover.jsx';
import {awardPresentation} from '../lib/awardPresentations.js';
import './albumSeals.css';
export default function AlbumSeal({award,season=false,primary=false,onClick,playerName=''}){
 const theme=season?{light:'#b8e7be',deep:'#235a3b'}:awardPresentation(award.key),year=String(award?.year||2026).slice(-2),ball=['gold','young'].includes(award?.key),label=season?`Temporada 2026 · Estadísticas de ${playerName}`:`${award.title} · ${award.year||2026} · ${playerName}`;
 return <button type="button" className={`album-seal ${primary?'primary-award-seal':''} ${season?'season-seal':''} ${ball?'ball-seal':''}`} style={{'--seal-light':theme.light,'--seal-deep':theme.deep}} aria-label={primary?`Distinción principal: ${label}`:label} title={primary?`Distinción principal: ${label}`:label} onClick={onClick}>
 {ball?<svg viewBox="0 0 60 66" aria-hidden="true"><path d="M18 58h24l4 5H14Z" fill="currentColor"/><path d="M25 47h10v11H25Z" fill="currentColor"/><circle cx="30" cy="26" r="23" fill="var(--seal-deep)" stroke="currentColor" strokeWidth="3"/><path d="m30 5 10 9-3 13H23l-3-13Zm-7 22-11 8m25-8 11 8M20 14l-9 2m29-2 9 2M23 40l7 8 7-8" stroke="currentColor" strokeWidth="1.5" fill="none"/><rect x="14" y="18" width="32" height="23" rx="10" fill="var(--seal-deep)"/><text x="30" y="36" textAnchor="middle" fill="currentColor" fontSize="23" fontFamily="Arial,sans-serif" fontWeight="900">{year}</text></svg>:season?<svg viewBox="0 0 60 66" aria-hidden="true"><path d="m30 3 23 9v21Q53 49 30 62 7 49 7 33V12Z" fill="var(--seal-deep)" stroke="currentColor" strokeWidth="3"/><path d="M16 16h28M16 48h28" stroke="currentColor"/><text x="30" y="41" textAnchor="middle" fill="currentColor" fontSize="27" fontFamily="Arial,sans-serif" fontWeight="900">26</text></svg>:<><AwardIcon awardKey={award.key} size={25}/><small>{year}</small></>}
 </button>;
}

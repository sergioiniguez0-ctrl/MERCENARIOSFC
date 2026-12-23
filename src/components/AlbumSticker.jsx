import React,{useState} from 'react';
import {RotateCw,BookOpen} from 'lucide-react';
import './albumExperience.css';
import AlbumSeal from './AlbumSeal.jsx';
import {awardPresentation} from '../lib/awardPresentations.js';
export default function AlbumSticker({player,rating,publicView,totals,awardKey,onDescription,onDetails,onAward,onImageError,eager=false}){
 const [flipped,setFlipped]=useState(false),p=player,distinction=p.distinctions?.find(a=>a.key===awardKey)||p.distinctions?.[0];
 const featured=['gold','young','goals','assists'],frameAward=p.distinctions?.find(a=>a.key===awardKey&&featured.includes(a.key))||featured.map(key=>p.distinctions?.find(a=>a.key===key)).find(Boolean),frameTheme=frameAward?awardPresentation(frameAward.key):null;
 function tilt(e){if(!window.matchMedia('(hover:hover)').matches)return;const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--sticker-x',`${(e.clientY-r.top-r.height/2)/r.height*-7}deg`);e.currentTarget.style.setProperty('--sticker-y',`${(e.clientX-r.left-r.width/2)/r.width*8}deg`);}
 return <article className={`pa-sticker pa-interactive-sticker ${publicView?'pa-sticker-public':''} complete ${p.distinctions?.length?'special':''} ${flipped?'is-flipped':''}`} data-level={!publicView?rating?.key:undefined} data-award-frame={frameAward?.key} style={frameTheme?{'--frame-light':frameTheme.light,'--frame-deep':frameTheme.deep}:undefined} onPointerMove={tilt} onPointerLeave={e=>{e.currentTarget.style.setProperty('--sticker-x','0deg');e.currentTarget.style.setProperty('--sticker-y','0deg');}}>
  <div className="pa-card-3d">
   <div className="pa-card-front" aria-hidden={flipped||undefined} inert={flipped?'':undefined}>
    <button type="button" className="pa-turn-photo" onClick={()=>setFlipped(true)} aria-label={`Dar vuelta la figurita de ${p.name}`} aria-pressed={false}>
     <div className="pa-portrait"><img src={p.photo} alt={`${p.name} con la camiseta de Mercenarios FC`} loading={eager?'eager':'lazy'} onError={()=>onImageError(p.id)}/>{!publicView&&rating&&<span className="pa-collection-value" aria-label={`Valoración ${rating.value}`}>{rating.value}</span>}<span className="pa-position">{p.position||'—'}</span><span className="pa-turn-hint"><RotateCw size={13}/> Dar vuelta</span></div>
    </button>
    <div className="pa-award-seals">{p.distinctions?.length?[...p.distinctions].sort((a,b)=>(a.key===awardKey?-1:b.key===awardKey?1:0)).map(a=><AlbumSeal key={`${a.year}:${a.key}`} award={a} playerName={p.name} onClick={()=>onAward(p,a)}/>):<AlbumSeal season playerName={p.name} onClick={()=>onDetails(p)}/>}</div>
   </div>
   <div className="pa-card-back" aria-hidden={!flipped||undefined} inert={!flipped?'':undefined}>
    <span className="pa-back-edition">MERCENARIOS FC · 2026</span><img src="/escudo-circular.webp" alt="" className="pa-back-crest"/><strong>{p.name}</strong><span className="pa-back-position">#{p.number??'—'} · {p.position||'Jugador'}</span>
    {totals&&<div className="pa-back-numbers">{[['PJ',totals.pj],['G',totals.goals],['A',totals.assists]].map(([label,n])=><span key={label}><b>{n}</b><small>{label}</small></span>)}</div>}
    <button type="button" className="pa-back-description" onClick={()=>onDescription(p)}><BookOpen size={14}/> Leer descripción</button>
    <button type="button" className="pa-back-more" onClick={()=>onDetails(p)}>Abrir ficha completa</button>
    <button type="button" className="pa-turn-return" onClick={()=>setFlipped(false)} aria-label={`Volver al frente de ${p.name}`}><RotateCw size={14}/> Volver al frente</button>
   </div>
  </div>
  <div className="pa-card-footer"><span>{p.number??'—'}</span><button type="button" className="pa-name-button" onClick={()=>onDescription(p)} aria-label={`Leer descripción de ${p.name}`}>{p.name}</button>{!!p.distinctions?.length&&<AlbumSeal season playerName={p.name} onClick={()=>onDetails(p)}/>}</div>
 </article>;
}

import React,{useEffect,useRef,useState,useId} from 'react';
import {createPortal} from 'react-dom';
import {ceremonyAward} from '../lib/awardCeremony.js';
import {awardPresentation,presentationStyle} from '../lib/awardPresentations.js';
import {galaOpen,galaResultsVisible} from '../lib/yearEnd.js';
import IndividualAwardPlate from './IndividualAwardPlate.jsx';
import TeamAwardPresentation from './TeamAwardPresentation.jsx';
import AwardCover from './AwardCover.jsx';
import './awardCeremony.css';

function Fireworks(){return <div className="walkout-fireworks" aria-hidden="true">{[0,1,2,3].map(burst=><div key={burst} className={`walkout-burst burst-${burst}`}>{Array.from({length:16},(_,i)=><i key={i} style={{'--angle':`${i*22.5}deg`,'--delay':`${burst*.65}s`}}/>)}</div>)}</div>;}
export function Walkout({award,data,awardKey,year,motion}){
 const reduced=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const [step,setStep]=useState(reduced?3:0);
 useEffect(()=>{if(step>=3||!motion)return;const timer=setTimeout(()=>setStep(n=>n+1),[900,1100,1000][step]);return()=>clearTimeout(timer);},[step,motion]);
 return <div className={`walkout ${award.team?'walkout-team':''} ${motion?'':'is-paused'}`} data-step={step}>
  <div className="walkout-tunnel" aria-hidden="true"><div className="walkout-grid"/><i className="walkout-beam beam-left"/><i className="walkout-beam beam-right"/><div className="walkout-smoke smoke-left"/><div className="walkout-smoke smoke-right"/><div className="walkout-door door-left"/><div className="walkout-door door-right"/><div className="walkout-floor"/><div className="walkout-sparks"/></div>
  <p className="walkout-announcement" role="status">{step===0?'SE ABRE LA PREMIACIÓN':step===1?'UNA CARTA ESPECIAL':step===2?'Y EL PREMIO ES PARA…':award.team?'EL EQUIPO ELEGIDO':award.tied?'PREMIO COMPARTIDO':'GANADOR DE LA TEMPORADA'}</p>
  <div className="walkout-card">
   <div className="walkout-card-shine" aria-hidden="true"/>
   <div className="walkout-card-top"><img src="/escudo-circular.webp" alt="Escudo Mercenarios FC"/><span>EDICIÓN {year}</span></div>
   <AwardCover awardKey={awardKey} year={year} compact/>
   <section className="walkout-identity" aria-label="Ganadores del premio" aria-hidden={step<3||undefined} inert={step<3?'':undefined}>
    <IndividualAwardPlate award={award} data={data} year={year}/>
    <p className="walkout-count">{award.automatic?`${award.count} ${award.key==='goals'?'GOLES':award.key==='assists'?'ASISTENCIAS':'PRESENCIAS'}`:award.team?`${award.count} EQUIPOS ENVIADOS`:`${award.count} VOTOS${award.tied?' POR GANADOR':''}`}</p>
    {award.team&&<p className="walkout-tie-note">Los empates comparten su puesto.</p>}
    <p className="walkout-signature">{awardPresentation(awardKey).tagline}</p>
   </section>
   {step<3&&<div className="walkout-mystery" aria-hidden="true"><span>✦</span><i/><i/><i/></div>}
  </div>
  {step===3&&<Fireworks/>}
  {step<3&&<button type="button" className="walkout-skip" onClick={()=>setStep(3)}>Saltar presentación</button>}
 </div>;
}
export function AwardCeremony({awardKey,data,year=2026,onClose}){
 const dialog=useRef(null),titleId=useId(),[replay,setReplay]=useState(0),[motion,setMotion]=useState(true);
 const [snapshot,setSnapshot]=useState(data);useEffect(()=>setSnapshot(data),[data]);
 const award=ceremonyAward(snapshot,awardKey,year),theme=awardPresentation(awardKey);
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow;dialog.current?.showModal();document.body.style.overflow='hidden';return()=>{document.body.style.overflow=overflow;previous?.focus?.();};},[]);
 return createPortal(<dialog ref={dialog} className="award-ceremony" style={presentationStyle(awardKey)} aria-labelledby={titleId} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <div className="ceremony-stage">
   <button className="ceremony-close" type="button" autoFocus onClick={onClose} aria-label="Cerrar premiación">✕</button>
   <header className="ceremony-header"><p>MERCENARIOS FC · GALA {year}</p>{snapshot.awardsResultsPreview&&!snapshot.awardsResultsPublished&&<span className="ceremony-private">VISTA PRIVADA DEL ADMINISTRADOR</span>}<h2 id={titleId}>{theme.title}</h2>{award?.team&&<p className="ceremony-category-description">{theme.description}</p>}</header>
   {award?award.team&&award.lineup?<TeamAwardPresentation key={`${replay}:${awardKey}`} award={award} data={snapshot} year={year} motion={motion} onSaved={setSnapshot}/>:<Walkout key={`${replay}:${awardKey}`} award={award} data={snapshot} awardKey={awardKey} year={year} motion={motion}/>:<section className="ceremony-reserved"><AwardCover awardKey={awardKey} year={year}/><h3>{!galaResultsVisible(data)?galaOpen(data)?'La votación sigue abierta':'Resultados reservados':'Sin ganador registrado'}</h3><p>{!galaResultsVisible(data)?'La premiación se revela cuando el administrador publique los resultados.':'Esta categoría todavía no tiene un ganador con votos o registros válidos.'}</p></section>}
   <footer className="ceremony-footer">{award&&<div className="ceremony-actions"><button type="button" className="s-button" onClick={()=>{setMotion(true);setReplay(n=>n+1);dialog.current?.scrollTo({top:0,behavior:'auto'});}}>Repetir presentación</button><button type="button" className="s-button secondary" aria-pressed={!motion} onClick={()=>setMotion(v=>!v)}>{motion?'Pausar animación':'Activar animación'}</button></div>}<button className="ceremony-back" type="button" onClick={onClose}>Volver a los premios</button></footer>
  </div>
 </dialog>,document.body);
}
export function AwardCeremonyButton({awardKey,data,year=2026}){const [open,setOpen]=useState(false);return <><button className="s-button secondary" type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>Ver premiación</button>{open&&<AwardCeremony awardKey={awardKey} data={data} year={year} onClose={()=>setOpen(false)}/>}</>;}

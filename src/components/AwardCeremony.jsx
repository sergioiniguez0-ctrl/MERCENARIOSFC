import React,{useEffect,useRef,useState,useId} from 'react';
import {createPortal} from 'react-dom';
import {AWARD_FLYERS,showAwardFlyers} from '../lib/awardFlyers.js';
import {ceremonyAward} from '../lib/awardCeremony.js';
import {galaOpen,galaResultsVisible} from '../lib/yearEnd.js';
import AwardPeople from './AwardPeople.jsx';
import AwardEmblem from './AwardEmblem.jsx';
import './awardCeremony.css';

function Celebration(){
 return <div className="ceremony-celebration" aria-hidden="true">
  {[0,1,2,3].map(burst=><div key={burst} className={`ceremony-firework burst-${burst}`}>{Array.from({length:14},(_,i)=><i key={i} style={{'--angle':`${i*360/14}deg`,'--delay':`${burst*.7}s`}}/>)}</div>)}
  {Array.from({length:28},(_,i)=><b className="ceremony-confetti" key={i} style={{'--left':`${(i*37)%100}%`,'--delay':`${(i%9)*.3}s`,'--spin':`${i%2?-340:340}deg`,'--color':['#e7c66c','#4cb581','#fff4c9'][i%3]}}/>)}
  <span className="ceremony-trumpet left">🎺</span><span className="ceremony-trumpet right">🎺</span>
 </div>;
}

export function AwardCeremony({awardKey,data,year=2026,onClose}){
 const dialog=useRef(null),titleId=useId(),[replay,setReplay]=useState(0),[motion,setMotion]=useState(true);
 const award=ceremonyAward(data,awardKey,year),flyer=AWARD_FLYERS.find(f=>f.key===awardKey);
 const title=flyer?.title||award?.title||'Premiación Mercenarios';
 const showArt=year===2026&&flyer&&showAwardFlyers(data.awardsResultsPreview,data.galaFlyersPublished);
 useEffect(()=>{
  const previous=document.activeElement,overflow=document.body.style.overflow;
  dialog.current?.showModal();document.body.style.overflow='hidden';
  return()=>{document.body.style.overflow=overflow;previous?.focus?.();};
 },[]);
 return createPortal(<dialog ref={dialog} className="award-ceremony" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <div className="ceremony-stage">
   <button className="ceremony-close" type="button" autoFocus onClick={onClose} aria-label="Cerrar premiación">✕</button>
   {award&&motion&&<Celebration key={replay}/>}
   <div className="ceremony-content">
    <p className="ceremony-edition">MERCENARIOS FC · GALA {year}</p>
    {data.awardsResultsPreview&&!data.awardsResultsPublished&&<p className="ceremony-private">VISTA PRIVADA DEL ADMINISTRADOR</p>}
    <h2 id={titleId}>{title}</h2>
    {showArt?<img className="ceremony-flyer" src={`/api/club?action=awardFlyer&key=${awardKey}`} alt={`Flyer de ${title}`} decoding="async"/>:<AwardEmblem kind={award?.kind||'gold'} large/>}
    {award?<section className="ceremony-winner" aria-label="Ganadores del premio">
     <span className="ceremony-winner-label">{award.team?'EL EQUIPO ELEGIDO':award.tied?'PREMIO COMPARTIDO':'EL PREMIO ES PARA'}</span>
     <AwardPeople award={award} data={data}/>
     <p className="ceremony-count">{award.automatic?`${award.count} ${award.key==='goals'?'goles':award.key==='assists'?'asistencias':'presencias'}`:award.team?`${award.count} equipos enviados · Los empates comparten su puesto`:`${award.count} votos${award.tied?' por ganador':''}`}</p>
     <p className="ceremony-congrats">Una camiseta. Un lugar en la historia.</p>
    </section>:<section className="ceremony-reserved"><AwardEmblem kind="gold"/><h3>{!galaResultsVisible(data)?galaOpen(data)?'La votación sigue abierta':'Resultados reservados':'Sin ganador registrado'}</h3><p>{!galaResultsVisible(data)?'La premiación se revela cuando el administrador publique los resultados.':'Esta categoría todavía no tiene un ganador con votos o registros válidos.'}</p></section>}
    {award&&<div className="ceremony-actions"><button type="button" className="s-button" onClick={()=>{setMotion(true);setReplay(n=>n+1);}}>Repetir festejo</button><button type="button" className="s-button secondary" aria-pressed={!motion} onClick={()=>setMotion(v=>!v)}>{motion?'Pausar animación':'Activar animación'}</button></div>}
    <button className="ceremony-back" type="button" onClick={onClose}>Volver a los premios</button>
   </div>
  </div>
 </dialog>,document.body);
}

export function AwardCeremonyButton({awardKey,data,year=2026}){
 const [open,setOpen]=useState(false);
 return <><button className="s-button secondary" type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>Ver premiación</button>{open&&<AwardCeremony awardKey={awardKey} data={data} year={year} onClose={()=>setOpen(false)}/>}</>;
}

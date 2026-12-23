import React,{useEffect,useRef,useState,useId} from 'react';
import {createPortal} from 'react-dom';
import {Play,Maximize,Minimize,ChevronLeft,ChevronRight,Download,X,RotateCcw} from 'lucide-react';
import {presenterQueue,galaSummaryRows} from '../lib/galaPresenter.js';
import {downloadGalaPoster} from '../lib/galaPoster.js';
import {awardPresentation,presentationStyle} from '../lib/awardPresentations.js';
import {Walkout} from './AwardCeremony.jsx';
import AwardCover from './AwardCover.jsx';
import TeamAwardPresentation from './TeamAwardPresentation.jsx';
import './galaPresenter.css';
export default function GalaPresenterLaunch({data,user,year=2026}){
 const [open,setOpen]=useState(false);if(user?.role!=='admin')return null;
 const queue=presenterQueue(data,user,year);
 return <section className="gala-launch"><button className="gala-launch-flyer" type="button" disabled={!queue.length} aria-label="Abrir modo presentador privado" onClick={()=>setOpen(true)}><AwardCover awardKey="gold" year={year} compact/><span><Play size={23}/> Modo presentador</span></button><p>Solo administrador · Revelar acá no publica resultados en la app.</p>{!queue.length&&<p>Cerrá la votación para presentar las categorías que tengan ganador.</p>}{open&&<GalaPresenter data={data} user={user} year={year} onClose={()=>setOpen(false)}/>}</section>;
}
function GalaPresenter({data,user,year,onClose}){
 const [snapshot]=useState(()=>structuredClone(data)),queue=presenterQueue(snapshot,user,year),dialog=useRef(null),title=useId(),[index,setIndex]=useState(0),[phase,setPhase]=useState('waiting'),[count,setCount]=useState(3),[delivered,setDelivered]=useState(()=>new Set()),[full,setFull]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false),[final,setFinal]=useState(false),[replay,setReplay]=useState(0);
 const award=queue[index],complete=queue.length>0&&queue.every(a=>delivered.has(a.key)),theme=awardPresentation(award?.key);
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow;dialog.current?.showModal();document.body.style.overflow='hidden';const change=()=>setFull(document.fullscreenElement===dialog.current);document.addEventListener('fullscreenchange',change);return()=>{document.removeEventListener('fullscreenchange',change);document.body.style.overflow=overflow;if(document.fullscreenElement===dialog.current)document.exitFullscreen?.().catch(()=>{});previous?.focus?.();};},[]);
 useEffect(()=>{if(phase!=='countdown')return;const timer=setTimeout(()=>{if(count>1)setCount(n=>n-1);else{setPhase('revealed');setDelivered(old=>new Set([...old,award.key]));}},1000);return()=>clearTimeout(timer);},[phase,count,award?.key]);
 if(user?.role!=='admin'||!award)return null;
 function reveal(){setCount(3);setReplay(n=>n+1);setPhase('countdown');setError('');}
 function move(delta){if(phase==='countdown')return;setIndex(n=>Math.max(0,Math.min(queue.length-1,n+delta)));setPhase('waiting');setFinal(false);setError('');dialog.current?.scrollTo({top:0});}
 async function fullscreen(){setError('');try{if(document.fullscreenElement===dialog.current)await document.exitFullscreen();else if(dialog.current?.requestFullscreen)await dialog.current.requestFullscreen();else setError('Tu navegador no permite pantalla completa. La presentación ya ocupa toda la ventana.');}catch{setError('La pantalla completa no está disponible en este navegador. Podés seguir usando la presentación.');}}
 async function download(){setSaving(true);setError('');try{await downloadGalaPoster(queue,year,snapshot);}catch(e){setError(e.message);}finally{setSaving(false);}}
 return createPortal(<dialog ref={dialog} className="gala-presenter award-ceremony" style={presentationStyle(final?'gold':award.key)} aria-labelledby={title} onCancel={e=>{e.preventDefault();onClose();}}>
  <header className="gp-bar"><span>VISTA PRIVADA · GALA {year}</span><div><button type="button" onClick={fullscreen} aria-label={full?'Salir de pantalla completa':'Pantalla completa'}>{full?<Minimize/>:<Maximize/>}</button><button type="button" autoFocus onClick={onClose} aria-label="Cerrar modo presentador"><X/></button></div></header>
  <main className="gp-stage">
  {final?<section className="gp-finale"><img src="/escudo-circular.webp" alt="Escudo de Mercenarios FC"/><h2 id={title}>Los elegidos · {year}</h2><p>Una camiseta. Nuestra historia.</p><div className="gp-summary">{galaSummaryRows(queue,snapshot).map(a=><article key={a.key} style={presentationStyle(a.key)}><h3>{awardPresentation(a.key).title}</h3><p>{a.names.join(' · ')}</p>{a.tied&&<small>Premio compartido</small>}</article>)}</div><button type="button" className="gp-primary" disabled={saving} onClick={download}><Download size={20}/>{saving?'Preparando placa…':'Descargar placa final'}</button><p className="gp-privacy">Descargar no publica la imagen. Compartila cuando vos decidas.</p></section>:<><header className="gp-category"><small>{index+1} / {queue.length}</small><h2 id={title}>{theme.title}</h2></header>{phase==='waiting'?<div className="gp-curtain"><AwardCover awardKey={award.key} year={year}/><p>{theme.description}</p><button className="gp-primary" type="button" onClick={reveal}><Play size={22}/>Revelar en la gala</button></div>:phase==='countdown'?<div className="gp-countdown" role="status" aria-live="assertive"><i aria-hidden="true"/><strong key={count}>{count}</strong><span>Y el premio es para…</span><button type="button" onClick={()=>setPhase('waiting')}>Cancelar cuenta regresiva</button></div>:award.team&&award.lineup?<TeamAwardPresentation readOnly key={`${award.key}:${replay}`} award={award} data={snapshot} year={year} motion onSaved={()=>{}}/>:<Walkout key={`${award.key}:${replay}`} award={award} data={snapshot} awardKey={award.key} year={year} motion/>}</>}
  </main>
  <footer className="gp-controls">{!final&&<><button type="button" disabled={index===0||phase==='countdown'} onClick={()=>move(-1)}><ChevronLeft/>Anterior</button>{phase==='revealed'&&<button type="button" onClick={reveal}><RotateCcw/>Repetir</button>}<button type="button" disabled={index===queue.length-1||phase!=='revealed'} onClick={()=>move(1)}>Siguiente<ChevronRight/></button></>}<button type="button" className={complete?'gp-final-ready':''} disabled={!complete} onClick={()=>{setFinal(!final);dialog.current?.scrollTo({top:0});}}>{final?'Volver al premio':'Placa final'} · {delivered.size}/{queue.length}</button></footer>
  {error&&<p role="alert" className="gp-error">{error}</p>}<p className="gp-privacy">Revelación local. Para publicar resultados usá los controles de administración fuera del presentador.</p>
 </dialog>,document.body);
}

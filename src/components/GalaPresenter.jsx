import {canPresentGala} from '../lib/galaAccess.js';
import React,{useEffect,useLayoutEffect,useRef,useState,useId} from 'react';
import {createPortal} from 'react-dom';
import {Play,Maximize,Minimize,ChevronLeft,ChevronRight,Download,X,RotateCcw,Video,Volume2,VolumeX} from 'lucide-react';
import {presenterQueue,galaSummaryRows} from '../lib/galaPresenter.js';
import {presenterSceneScale,presenterSummaryPages,presenterLineup} from '../lib/presenterViewport.js';
import {downloadGalaPoster} from '../lib/galaPoster.js';
import {awardPresentation,presentationStyle} from '../lib/awardPresentations.js';
import {Walkout} from './AwardCeremony.jsx';
import AwardCover from './AwardCover.jsx';
import TeamAwardPresentation from './TeamAwardPresentation.jsx';
import './galaPresenter.css';
import './galaPresenterViewport.css';
import './galaPresenterCinema.css';
import './galaPresenterResponsive.css';
import GoldWinnerEntrance from './GoldWinnerEntrance.jsx';

function PresenterAtmosphere({phase,scene}){
 return <div className={`gp-cinema gp-cinema-${phase}`} aria-hidden="true" key={scene}>
  <div className="gp-stadium-glow"/><div className="gp-beam gp-beam-left"/><div className="gp-beam gp-beam-right"/>
  <div className="gp-stadium-lines"/>
  <div className="gp-sparks">{Array.from({length:18},(_,i)=><i key={i} style={{'--spark':i,left:`${(i*37)%100}%`,animationDelay:`${-(i%7)}s`}}/>)}</div>
  <div className="gp-ball-orbit gp-crest-orbit"><img src="/gala/escudo-puerta.webp" alt=""/></div>
  <div className="gp-transition-ribbon"/>
 </div>;
}
function PresenterFit({children,phase,awardKey}){
 const viewport=useRef(null),canvas=useRef(null),[fit,setFit]=useState({scale:0,width:1100});
 useLayoutEffect(()=>{let frame;const measure=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const box=viewport.current,scene=canvas.current;if(!box||!scene)return;const width=box.clientWidth/box.clientHeight<1?720:1100;scene.style.width=`${width}px`;const scale=presenterSceneScale(box.clientWidth,box.clientHeight,scene.scrollWidth,scene.scrollHeight);setFit(old=>Math.abs(old.scale-scale)<.0001&&old.width===width?old:{scale,width});});};const observer=new ResizeObserver(measure);observer.observe(viewport.current);observer.observe(canvas.current);measure();return()=>{observer.disconnect();cancelAnimationFrame(frame);};},[]);
 return <div ref={viewport} className="gp-fit"><div ref={canvas} className="gp-fit-canvas" data-layout={fit.width===720?'compact':'wide'} data-scale={fit.scale} style={{width:fit.width,transform:`translate(-50%,-50%) scale(${fit.scale})`,visibility:fit.scale?'visible':'hidden'}}>{children}</div>{awardKey!=='gold'&&['countdown','revealed'].includes(phase)&&<div key={phase} className={`gp-reveal-gate ${phase==='revealed'?'is-open':''}`} aria-hidden="true"><div className="gp-gate-half left"/><div className="gp-gate-half right"/><img className="gp-door-emblem" src="/gala/escudo-puerta.webp" alt=""/></div>}</div>;
}
export default function GalaPresenterLaunch({data,user,year=2026}){
 const [open,setOpen]=useState(false);if(!canPresentGala(data,user,year))return null;
 const queue=presenterQueue(data,user,year);
 return <section className="gala-launch"><button className="gala-launch-flyer" type="button" disabled={!queue.length} aria-label="Abrir modo presentador privado" onClick={()=>setOpen(true)}><AwardCover awardKey="gold" year={year} compact/><span><Play size={23}/> Modo presentador</span></button><p>Acceso privado para grabar · Revelar acá no publica resultados en la app.</p>{!queue.length&&<p>Cerrá la votación para presentar las categorías que tengan ganador.</p>}{open&&<GalaPresenter data={data} user={user} year={year} onClose={()=>setOpen(false)}/>}</section>;
}
function GalaPresenter({data,user,year,onClose}){
 const [snapshot]=useState(()=>structuredClone(data)),queue=presenterQueue(snapshot,user,year),dialog=useRef(null),title=useId(),[index,setIndex]=useState(0),[phase,setPhase]=useState('waiting'),[count,setCount]=useState(3),[delivered,setDelivered]=useState(()=>new Set()),[full,setFull]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false),[final,setFinal]=useState(false),[replay,setReplay]=useState(0),[recording,setRecording]=useState(false),[summaryPage,setSummaryPage]=useState(0),[sound,setSound]=useState(false),audioRef=useRef(null);
 const award=queue[index],complete=queue.length>0&&queue.every(a=>delivered.has(a.key)),theme=awardPresentation(award?.key),summaryPages=presenterSummaryPages(galaSummaryRows(queue,snapshot));
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow,el=dialog.current;el?.showModal();document.body.style.overflow='hidden';const change=()=>setFull(document.fullscreenElement===el);document.addEventListener('fullscreenchange',change);return()=>{document.removeEventListener('fullscreenchange',change);document.body.style.overflow=overflow;if(el&&document.fullscreenElement===el)document.exitFullscreen?.().catch(()=>{});previous?.focus?.();};},[]);
 useEffect(()=>{if(phase!=='countdown')return;const timer=setTimeout(()=>{if(count>1)setCount(n=>n-1);else{setPhase('revealed');setDelivered(old=>new Set([...old,award.key]));}},1000);return()=>clearTimeout(timer);},[phase,count,award?.key]);
 function stopAudio(){if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;}}
 useEffect(()=>()=>{audioRef.current?.pause();},[]);
 function reveal(){stopAudio();if(sound){const clip=audioRef.current||(audioRef.current=new Audio('/gala/reveal-impact-2026.mp3'));clip.volume=.85;clip.play().catch(()=>setError('Activá el sonido y volvé a revelar el premio.'));}setCount(3);setReplay(n=>n+1);setPhase('countdown');setError('');}
 function move(delta){stopAudio();if(phase==='countdown'||delta>0&&phase!=='revealed')return;setIndex(n=>Math.max(0,Math.min(queue.length-1,n+delta)));setPhase('waiting');setFinal(false);setError('');}
 function summaryMove(delta){setSummaryPage(n=>Math.max(0,Math.min(summaryPages.length-1,n+delta)));}
 async function fullscreen(){setError('');try{if(document.fullscreenElement===dialog.current)await document.exitFullscreen();else if(dialog.current?.requestFullscreen)await dialog.current.requestFullscreen();else setError('Tu navegador no permite pantalla completa. La presentación ya ocupa toda la ventana.');}catch{setError('La pantalla completa no está disponible en este navegador. Podés seguir usando la presentación.');}}
 async function download(){setSaving(true);setError('');try{await downloadGalaPoster(queue,year,snapshot);}catch(e){setError(e.message);}finally{setSaving(false);}}
 function toggleFinal(){setFinal(v=>!v);setSummaryPage(0);}
 useEffect(()=>{const el=dialog.current;const key=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.target.closest('input,textarea,select'))return;const k=e.key.toLowerCase();if(k==='h'){e.preventDefault();setRecording(v=>!v);}else if(k==='f'){e.preventDefault();fullscreen();}else if(e.key==='ArrowRight'){e.preventDefault();if(final)summaryMove(1);else if(phase==='revealed'&&index<queue.length-1)move(1);}else if(e.key==='ArrowLeft'){e.preventDefault();if(final)summaryMove(-1);else if(index>0)move(-1);}else if(k==='r'&&!final&&phase!=='countdown'){e.preventDefault();reveal();}else if(e.code==='Space'||e.key===' '){e.preventDefault();if(final)summaryMove(1);else if(phase==='waiting')reveal();else if(phase==='revealed'){if(index<queue.length-1)move(1);else if(complete)toggleFinal();}}};el?.addEventListener('keydown',key);return()=>el?.removeEventListener('keydown',key);},[phase,index,final,summaryPage,complete,queue.length,sound]);
 if(!canPresentGala(snapshot,user,year)||!award)return null;
 return createPortal(<dialog ref={dialog} className={`gala-presenter award-ceremony gp-viewport ${recording?'is-recording':''}`} data-scene={final?'finale':award.team?'team':award.key==='gold'?'gold':'individual'} style={presentationStyle(final?'gold':award.key)} aria-labelledby={title} onDoubleClick={()=>{if(recording)setRecording(false);}} onPointerDown={e=>{if(recording&&e.pointerType==='touch')setRecording(false);}} onCancel={e=>{e.preventDefault();if(recording)setRecording(false);else onClose();}}>
  <header className="gp-bar"><span>VISTA PRIVADA · GALA {year}</span><div><select aria-label="Ir a una categoría de la gala" value={index} disabled={phase==='countdown'} onChange={e=>{stopAudio();setIndex(Number(e.target.value));setPhase('waiting');setFinal(false);setError('');}}>{queue.map((a,i)=><option key={a.key} value={i}>{i+1}. {awardPresentation(a.key).title}</option>)}</select><button type="button" aria-label={sound?'Silenciar gala':'Activar sonido de la gala'} aria-pressed={sound} onClick={()=>{if(sound)stopAudio();setSound(v=>!v);}}>{sound?<Volume2/>:<VolumeX/>}<span>{sound?'Sonido activo':'Activar sonido'}</span></button><button type="button" onClick={()=>setRecording(v=>!v)} title="H vuelve a mostrar los controles" aria-label="Ocultar controles para grabar (H)"><Video/><span>Grabar sin controles</span></button><button type="button" onClick={fullscreen} aria-label={full?'Salir de pantalla completa':'Pantalla completa'}>{full?<Minimize/>:<Maximize/>}</button><button type="button" autoFocus onClick={onClose} aria-label="Cerrar modo presentador"><X/></button></div></header>
  <PresenterAtmosphere phase={final?'finale':phase} scene={`${award.key}:${replay}:${final}`}/>
  <main className="gp-stage">
  {!final&&<header className="gp-category"><small>MERCENARIOS FC · GALA {year} · {index+1}/{queue.length}</small><h2 id={title}>{theme.title}</h2></header>}
  <PresenterFit phase={phase} awardKey={award.key}>
  {final?<section className="gp-finale"><img src="/escudo-circular.webp" alt="Escudo de Mercenarios FC"/><h2 id={title}>Los elegidos · {year}</h2><p>Una camiseta. Nuestra historia. · Placa {summaryPage+1}/{summaryPages.length}</p><div className="gp-summary">{(summaryPages[summaryPage]||[]).map(a=><article key={a.key} style={presentationStyle(a.key)}><h3>{awardPresentation(a.key).title}</h3><p>{a.names.join(' · ')}</p>{a.tied&&<small>Premio compartido</small>}</article>)}</div><button type="button" className="gp-primary" disabled={saving} onClick={download}><Download size={20}/>{saving?'Preparando placa…':'Descargar placa final completa'}</button></section>:phase==='waiting'?<div className="gp-curtain"><AwardCover awardKey={award.key} year={year}/><div><p>{theme.description}</p><button className="gp-primary" type="button" onClick={reveal}><Play size={22}/>Revelar en la gala</button><small>Espacio para revelar · H para ocultar controles</small></div></div>:phase==='countdown'?<div className="gp-countdown" role="status" aria-live="assertive"><i aria-hidden="true"/><strong key={count}>{count}</strong><span>Y el premio es para…</span><button type="button" onClick={()=>{stopAudio();setPhase('waiting');}}>Cancelar cuenta regresiva</button></div>:award.team&&award.lineup?<TeamAwardPresentation readOnly key={`${award.key}:${replay}`} award={{...award,lineup:presenterLineup(award.lineup)}} data={snapshot} year={year} motion onSaved={()=>{}}/>:award.key==='gold'?<GoldWinnerEntrance key={`${award.key}:${replay}`} award={award} data={snapshot} year={year}/>:<Walkout key={`${award.key}:${replay}`} award={award} data={snapshot} awardKey={award.key} year={year} motion/>}
  </PresenterFit>
  </main>
  <footer className="gp-controls">{final?<><button type="button" disabled={summaryPage===0} onClick={()=>summaryMove(-1)}><ChevronLeft/>Placa anterior</button><span>{summaryPage+1}/{summaryPages.length}</span><button type="button" disabled={summaryPage===summaryPages.length-1} onClick={()=>summaryMove(1)}>Placa siguiente<ChevronRight/></button></>:<><button type="button" disabled={index===0||phase==='countdown'} onClick={()=>move(-1)}><ChevronLeft/>Anterior</button>{phase==='revealed'&&<button type="button" onClick={reveal}><RotateCcw/>Repetir</button>}<button type="button" disabled={index===queue.length-1||phase!=='revealed'} onClick={()=>move(1)}>Siguiente<ChevronRight/></button></>}<button type="button" className={complete?'gp-final-ready':''} disabled={!complete} onClick={toggleFinal}>{final?'Volver al premio':'Placa final'} · {delivered.size}/{queue.length}</button></footer>
  <p className="gp-shortcuts">Espacio: revelar / siguiente · ← →: navegar · R: repetir · F: pantalla completa · H: ocultar / mostrar controles</p>
  {error&&<p role="alert" className="gp-error">{error}</p>}<p className="gp-privacy">Revelación local. No publica resultados. En modo grabación, H o doble clic vuelve a mostrar los controles.</p>
 </dialog>,document.body);
}

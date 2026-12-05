import React,{useEffect,useRef,useState} from 'react';
export default function PlayerImageViewer({player,onClose}){
 const [zoom,setZoom]=useState(false),[error,setError]=useState(false),dialog=useRef(null),close=useRef(null);
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';close.current?.focus();return()=>{document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};},[]);
 return <div className="pa-image-overlay" onClick={onClose}><section ref={dialog} className="pa-image-viewer" role="dialog" aria-modal="true" aria-label={`Imagen completa de ${player.name}`} onClick={e=>e.stopPropagation()} onKeyDown={e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}
  if(e.key==='Tab'){const buttons=[...dialog.current.querySelectorAll('button:not(:disabled)')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
 }}><header><h2>{player.name} · Imagen completa</h2><div><button disabled={error} aria-pressed={zoom} onClick={()=>setZoom(z=>!z)}>{zoom?'Ajustar imagen':'Ampliar imagen'}</button><button ref={close} onClick={onClose}>Volver a la ficha</button></div></header><div className={`pa-image-stage ${zoom?'zoomed':''}`}>{error?<p role="alert">No se pudo cargar la imagen. Volvé a la ficha e intentá nuevamente.</p>:<img src={player.photo} alt={`Retrato completo de ${player.name}`} onError={()=>setError(true)}/>}</div></section></div>;
}

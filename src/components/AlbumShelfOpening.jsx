import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './albumShelfOpening.css';
export default function AlbumShelfOpening({onComplete}){
 const dialog=useRef(null),[step,setStep]=useState(0);
 useEffect(()=>{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){onComplete();return;}const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current.showModal();const timers=[setTimeout(()=>setStep(1),650),setTimeout(()=>setStep(2),1300),setTimeout(()=>setStep(3),2100),setTimeout(onComplete,2950)];return()=>{timers.forEach(clearTimeout);document.body.style.overflow=overflow;previous?.focus?.();};},[]);
 return createPortal(<dialog className="album-shelf-intro" ref={dialog} aria-label="Abriendo el álbum Mercenarios FC" onCancel={e=>{e.preventDefault();onComplete();}}>
  <div className="shelf-scene" data-step={step}>
   <p className="shelf-intro-label">LA BIBLIOTECA MERCENARIA</p><h2 role="status">{['Buscando nuestra historia…','Acá está nuestro álbum.','Lo sacamos del estante…','Abrimos una nueva página.'][step]}</h2>
   <div className="shelf-light" aria-hidden="true"/><div className="shelf-library" aria-hidden="true"><div className="shelf-books">{['CRÓNICAS','GOLES','LOS NUESTROS','','RECUERDOS','PARTIDOS','TEMPORADAS'].map((name,i)=><div key={i} className={`shelf-spine spine-${i}`}><span>{name}</span><b>{i===3?'':2020+i}</b></div>)}</div><div className="shelf-wood"/></div>
   <div className="shelf-selected-book" aria-hidden="true"><div className="shelf-book-pages"><span>LOS NUESTROS</span><div>{[0,1,2,3].map(n=><i key={n}/>)}</div></div><div className="shelf-book-front"><small>EDICIÓN DE FIN DE AÑO</small><strong>MERCENARIOS<br/>FC</strong><img src="/escudo-circular.webp" alt=""/><span>LOS NUESTROS</span><b>2026</b></div><div className="shelf-book-spine">MERCENARIOS FC · 2026</div></div>
   <button type="button" autoFocus className="shelf-skip" onClick={onComplete}>Saltar introducción</button>
  </div>
 </dialog>,document.body);
}

import React,{useEffect,useRef,useState} from 'react';
import './printedNewspapers.css';

const editions=[{id:'merce-2026-12-28',date:'28/12/2026',seasonYear:2027,title:'¡Del brindis al infarto!',subtitle:'Gabi Team 11–10 Benja Team · Temporada 2027',pages:[{src:'/newspapers/2026-12-28/cronica.webp',label:'Crónica con foto original del grupo',width:1024,height:1536},{src:'/newspapers/2026-12-28/uno-por-uno.webp',label:'Formaciones, puntajes y Zuko figura',width:506,height:1536}]},{id:'merce-2026-12-21',date:'21/12/2026',title:'¡Cris Prat fue imparable!',subtitle:'Team Lee 11–4 Zuko Team',pages:[
 {src:'/newspapers/2026-12-21/cronica.png',label:'Crónica y foto de la cancha',width:1024,height:1536},
 {src:'/newspapers/2026-12-21/uno-por-uno.png',label:'Formaciones y uno por uno',width:1024,height:1536},
]},{id:'merce-2026-12-19',date:'19/12/2026',title:'¡Un diez de equipo!',subtitle:'Mercenarios 10–3 Thima',pages:[
 {src:'/newspapers/2026-12-19/tapa.webp',label:'Tapa',width:1130,height:1536},
 {src:'/newspapers/2026-12-19/cronica.webp',label:'Crónica y foto del equipo',width:1024,height:1536},
 {src:'/newspapers/2026-12-19/uno-por-uno.webp',label:'Formación y uno por uno',width:1024,height:1536},
]}];

export default function PrintedNewspapers({seasonYear}){
 const available=editions.filter(e=>!seasonYear||(e.seasonYear||Number(e.date.slice(-4)))===Number(seasonYear));
 const [editionId,setEditionId]=useState(editions[0].id),[page,setPage]=useState(0),[opened,setOpened]=useState(false),[zoom,setZoom]=useState(1);
 const dialog=useRef(null),viewport=useRef(null),touch=useRef(null);
 const edition=available.find(e=>e.id===editionId)||available[0],image=edition?.pages[page]||edition?.pages[0];
 function move(index){setPage(Math.max(0,Math.min(edition.pages.length-1,index)));setZoom(1);viewport.current?.scrollTo(0,0);}
 useEffect(()=>{if(!opened)return;const node=dialog.current,old=document.body.style.overflow;node.showModal();document.body.style.overflow='hidden';return()=>{node.close();document.body.style.overflow=old;};},[opened]);
 if(!edition)return null;
 return <section className="pn-editions" aria-label="Ediciones del diario en imágenes"><div className="pn-heading"><div><p className="club-eyebrow">📰 EL DIARIO EN IMÁGENES</p><h3>{edition.title}</h3><p>{edition.date} · {edition.subtitle} · {edition.pages.length} páginas</p></div>{available.length>1&&<label>Elegí una edición<select value={edition.id} onChange={e=>{setEditionId(e.target.value);move(0);}}>{available.map(e=><option key={e.id} value={e.id}>{e.date} · {e.title}</option>)}</select></label>}</div>
 <div className="pn-pages">{edition.pages.map((p,i)=><button className="pn-page" key={p.src} onClick={()=>{move(i);setOpened(true);}}><img src={p.src} alt={`${edition.title}: ${p.label}`} width={p.width} height={p.height} loading="lazy"/><span>{i+1}. {p.label}</span><small>Tocá para leer y ampliar</small></button>)}</div>
 {opened&&<dialog className="pn-reader" ref={dialog} aria-label={`${edition.title} · Lector del diario`} onClose={()=>setOpened(false)} onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();move(page+1);}if(e.key==='ArrowLeft'){e.preventDefault();move(page-1);}}}><div className="pn-toolbar"><strong>{edition.title}</strong><button autoFocus className="club-secondary" onClick={()=>setOpened(false)}>Cerrar ✕</button></div><div className="pn-controls"><button className="club-secondary" disabled={page===0} onClick={()=>move(page-1)} aria-label="Página anterior">← Anterior</button><span aria-live="polite">{page+1} / {edition.pages.length} · {image.label}</span><button className="club-secondary" disabled={page===edition.pages.length-1} onClick={()=>move(page+1)} aria-label="Página siguiente">Siguiente →</button><div className="pn-zoom"><button className="club-secondary" disabled={zoom<=1} aria-label="Reducir imagen" onClick={()=>setZoom(z=>Math.max(1,z-.5))}>−</button><button className="club-secondary" onClick={()=>setZoom(1)} aria-label="Restablecer tamaño">{Math.round(zoom*100)}%</button><button className="club-secondary" disabled={zoom>=3} aria-label="Ampliar imagen" onClick={()=>setZoom(z=>Math.min(3,z+.5))}>+</button></div></div><div className="pn-viewport" ref={viewport} onTouchStart={e=>{touch.current=e.touches.length===1&&zoom===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;}} onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)move(page+(dx<0?1:-1));}}><img src={image.src} alt={`${edition.title}: ${image.label}`} width={image.width} height={image.height} style={{width:`${zoom*100}%`}}/></div><p className="pn-hint">Deslizá a los costados para pasar de página. Usá + para ampliar y desplazate por la imagen.</p></dialog>}
 </section>;
}

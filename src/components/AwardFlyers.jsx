import React,{useState} from 'react';
import {AWARD_FLYERS,showAwardFlyers} from '../lib/awardFlyers.js';
import {clubApi} from '../lib/clubApi.js';
import './awardFlyers.css';
import {AwardCeremony} from './AwardCeremony.jsx';
import AwardCover from './AwardCover.jsx';
import {AWARD_PRESENTATIONS,presentationStyle} from '../lib/awardPresentations.js';

export function AwardFlyer({awardKey,data,isAdmin=false,published=false,year=2026,onLoad,onError}){
 const [presenting,setPresenting]=useState(false);
 const original=AWARD_FLYERS.find(f=>f.key===awardKey),flyer=AWARD_PRESENTATIONS.find(f=>f.key===awardKey);
 if(year!==2026||!flyer||(!showAwardFlyers(isAdmin,published)&&!data?.galaPresenterAccess?.awardKeys?.includes(awardKey)))return null;
 const picture=original?<img className="award-flyer" src={`/api/club?action=awardFlyer&key=${flyer.key}`} alt={`${flyer.title} · Mercenarios FC · Temporada 2026`} loading="lazy" decoding="async" onLoad={onLoad} onError={onError}/>:<AwardCover awardKey={awardKey} year={year}/>;
 if(!data)return picture;
 return <><button className="award-flyer-open" style={presentationStyle(awardKey)} type="button" aria-label={`Abrir premiación: ${flyer.title}`} aria-haspopup="dialog" onClick={()=>setPresenting(true)}>{picture}<span className="award-flyer-invitation">✦ Tocá para ver la premiación <span aria-hidden="true">↗</span></span></button>{presenting&&<AwardCeremony awardKey={awardKey} data={data} year={year} onClose={()=>setPresenting(false)}/>}</>;
}

export function AwardFlyerPreview({data,update}){
 const [open,setOpen]=useState(false),[loaded,setLoaded]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[generation,setGeneration]=useState(0);
 const published=data.galaFlyersPublished===true,ready=AWARD_FLYERS.every(f=>loaded[f.key]===true);
 async function toggle(){
  setBusy(true);setError('');
  try{await update(d=>({...d,galaFlyersPublished:!published}));}catch{setError('No se pudo guardar. Intentá de nuevo.');}finally{setBusy(false);}
 }
 async function upload(file){
  if(!file)return;
  setBusy(true);setError('');setProgress('Revisando paquete…');
  try{
   if(file.size>9000000)throw Error('El paquete es demasiado grande.');
   const pack=JSON.parse(await file.text());
   if(pack.format!=='mercenarios-award-flyers-2026'||!Array.isArray(pack.flyers)||pack.flyers.length!==AWARD_FLYERS.length||new Set(pack.flyers.map(f=>f.key)).size!==AWARD_FLYERS.length||pack.flyers.some(f=>!AWARD_FLYERS.some(a=>a.key===f.key)||typeof f.image!=='string'||!f.image.startsWith('data:image/webp;base64,')||f.image.length>700023))throw Error('Paquete de premiación inválido.');
   setOpen(false);setLoaded({});
   for(let i=0;i<pack.flyers.length;i++){
    const f=pack.flyers[i];setProgress(`Cargando ${i+1} de ${pack.flyers.length}…`);
    await clubApi('awardFlyerUpload',f);
   }
   setGeneration(n=>n+1);setOpen(true);setProgress('Las 12 imágenes originales están cargadas. Tocá un flyer para probar la presentación.');
  }catch(e){setError(e.message||'No se pudo cargar el paquete.');setProgress('La carga no se completó. Los flyers siguen privados.');}finally{setBusy(false);}
 }
 return <section className="s-panel">
  <span className="s-eyebrow">PREMIACIÓN 2026 · ADMINISTRADOR</span>
  <h2>Nuevos flyers de premiación</h2>
  <p role="status">{published?'Habilitados para todos.':'Vista previa privada · Solo el administrador puede verlos.'}</p>
  <p>25 distinciones con diseño propio: premios, equipos ideales y especialistas.</p>
  {!published&&<label>Cargar paquete de flyers<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{upload(e.target.files?.[0]);e.target.value='';}}/></label>}
  {progress&&<p role="status">{progress}</p>}
  <div className="s-actions"><button className="s-button secondary" disabled={busy} onClick={()=>setOpen(!open)}>{open?'Cerrar vista previa':'Revisar los flyers'}</button><button className="s-button" disabled={busy||(!published&&!ready)} onClick={toggle}>{busy?'Guardando…':published?'Volver a ocultar para todos':'Habilitar flyers para todos'}</button></div>
  {!published&&!ready&&<p className="s-help">Abrí la vista previa y revisá las imágenes antes de habilitarlas.</p>}
  {error&&<p role="alert">{error}</p>}
  {open&&<div className="award-flyer-preview">{AWARD_PRESENTATIONS.map(f=><figure key={`${generation}:${f.key}`}><AwardFlyer awardKey={f.key} data={data} isAdmin onLoad={()=>setLoaded(old=>({...old,[f.key]:true}))} onError={()=>{setLoaded(old=>({...old,[f.key]:false}));setError(`No se pudo cargar ${f.title}. Cargá el paquete antes de publicar.`);}}/><figcaption>{f.title}</figcaption></figure>)}</div>}
 </section>;
}

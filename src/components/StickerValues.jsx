import React,{useEffect,useState} from 'react';
import {clubApi} from '../lib/clubApi.js';
export function useStickerValues(enabled=false){
 const [ratings,setRatings]=useState({}),[error,setError]=useState(''),[version,setVersion]=useState(0);
 useEffect(()=>{if(!enabled){setRatings({});setError('');return;}let active=true;clubApi('stickerValues',{},'GET').then(r=>{if(active){setRatings(r.ratings);setError('');}}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[version,enabled]);
 return {ratings:enabled?ratings:{},error:enabled?error:'',reload:()=>setVersion(v=>v+1)};
}
export default function StickerValuesAdmin({players,ratings,onSaved}){
 const [draft,setDraft]=useState({}),[json,setJson]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function save(rows){setBusy(true);setMessage('');try{const result=await clubApi('stickerValues',{ratings:rows});setMessage(`${result.saved} valoraciones guardadas.`);setDraft({});setJson('');onSaved();}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <details className="pa-player-description"><summary>Administrar valoraciones de figuritas</summary><p>Valoración manual de 0 a 99. No modifica el promedio de los partidos. Solo el administrador puede editarla.</p><form className="s-stack" onSubmit={e=>{e.preventDefault();save(Object.entries(draft).map(([playerId,value])=>({playerId,value:Number(value)})))}}><div className="pa-value-editor">{players.map(p=><label key={p.id}>{p.name}<input aria-label={`Valoración de ${p.name}`} type="number" min="0" max="99" step="1" value={draft[p.id]??ratings[p.id]?.value??''} placeholder="Pendiente" onChange={e=>setDraft({...draft,[p.id]:e.target.value})}/></label>)}</div><button disabled={busy||!Object.keys(draft).length}>{busy?'Guardando…':'Guardar valoraciones'}</button></form><details><summary>Importar valoraciones preparadas</summary><form className="s-stack" onSubmit={e=>{e.preventDefault();try{save(JSON.parse(json))}catch{setMessage('El JSON no es válido.')}}}><label>Valoraciones en formato JSON<textarea rows={5} value={json} onChange={e=>setJson(e.target.value)} required/></label><button disabled={busy}>Importar valoraciones</button></form></details><p role="status">{message}</p></details>;
}

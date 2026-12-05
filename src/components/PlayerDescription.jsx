import React,{useEffect,useState} from 'react';
import {clubApi} from '../lib/clubApi.js';
export default function PlayerDescription({playerId,user,onLogin}){
 const [state,setState]=useState({});
 const [retry,setRetry]=useState(0),[editing,setEditing]=useState(false),[draft,setDraft]=useState({description:'',style:''}),[saving,setSaving]=useState(false);
 useEffect(()=>{
  let active=true;setState({});
  if(user&&playerId)clubApi('playerDescription',{playerId},'GET').then(result=>{if(active)setState({loaded:true,profile:result.profile});}).catch(error=>{if(active)setState({error:error.message});});
  return()=>{active=false;};
 },[playerId,user?.id,user?.role,!!user,retry]);
 if(!user)return <div className="pa-login-prompt"><p>Ingresá para conocer el estilo de juego de este jugador.</p><button onClick={onLogin}>Ingresar</button></div>;
 return <section className="pa-player-description" aria-label="Perfil futbolístico"><h3>Perfil futbolístico</h3>{!playerId?<p>Perfil pendiente de vincular al plantel.</p>:state.error?<><p role="alert">{state.error}</p><button onClick={()=>setRetry(n=>n+1)}>Volver a intentar</button></>:!state.loaded?<p role="status">Cargando perfil…</p>:state.profile?<><p>{state.profile.description}</p><p className="pa-player-style"><strong>Estilo de juego:</strong> {state.profile.style}.</p></>:<p>Perfil pendiente. Todavía estamos completando la información de este jugador.</p>}{user.role==='admin'&&playerId&&<>{!editing?<button onClick={()=>{setDraft(state.profile||{description:'',style:''});setEditing(true);}}>Editar descripción</button>:<form className="s-stack" onSubmit={async e=>{e.preventDefault();setSaving(true);try{const result=await clubApi('playerDescription',{playerId,profile:draft});setState({loaded:true,profile:result.profile});setEditing(false);}catch(error){setState(s=>({...s,error:error.message}));}finally{setSaving(false);}}}><label>Descripción · entre 75 y 85 palabras<textarea required rows={8} maxLength={1800} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><small>{draft.description.trim().split(/\s+/).filter(Boolean).length} palabras</small><label>Estilo de juego<input required maxLength={120} value={draft.style} onChange={e=>setDraft({...draft,style:e.target.value})}/></label><button disabled={saving}>{saving?'Guardando…':'Guardar descripción'}</button><button type="button" disabled={saving} onClick={()=>setEditing(false)}>Cancelar</button></form>}</>}</section>;
}

export function ImportPlayerDescriptions(){
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 return <details className="pa-player-description"><summary>Administrar descripciones del plantel</summary><p>Importá los perfiles preparados. Solo el administrador puede guardarlos.</p><form className="s-stack" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');try{const profiles=JSON.parse(text);const result=await clubApi('importPlayerDescriptions',{profiles});setMessage(`${result.saved} perfiles guardados.${result.missing.length?' Sin coincidencia: '+result.missing.join(', '):''}`);setText('');}catch(error){setMessage(error.message);}finally{setBusy(false);}}}><label>Perfiles en formato JSON<textarea required rows={5} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/></label><button disabled={busy}>{busy?'Guardando perfiles…':'Guardar perfiles del plantel'}</button><p role="status">{message}</p></form></details>;
}

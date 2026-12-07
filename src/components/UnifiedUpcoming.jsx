import React,{useState,useEffect} from 'react';
import {MatchPreview} from './ClubFeatures.jsx';
import {PlayerPhoto} from './PlayerPicker.jsx';
import {clubStorage} from '../lib/clubApi.js';
import {saveUpcomingMatchday,clearUpcomingMatchday} from '../lib/upcomingMatchday.js';
import {cancelAssignmentsForMatch} from '../lib/secretMissionsStore.js';
export default function UnifiedUpcoming({players,matches,isAdmin,user,onTeams,onLogin}){
 const [draft,setDraft]=useState(null),[loaded,setLoaded]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;clubStorage.get('upcomingMatchday',true).then(r=>{if(active){setDraft(r.value?JSON.parse(r.value):null);setLoaded(true)}}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 async function save(next,confirm=false){if(!isAdmin)return;const confirmed=confirm||next.confirmed;if(draft?.confirmed&&(next.date!==draft.date||next.mode!==draft.mode))throw new Error('Descartá la convocatoria antes de cambiar fecha o modalidad.');const removed=(draft?.convocadoIds||[]).filter(id=>!next.convocadoIds.includes(id));if(removed.length)await cancelAssignmentsForMatch(clubStorage,next.id,removed);await saveUpcomingMatchday(clubStorage,{...next,confirmed});setDraft({...next,confirmed});}
 async function discard(){if(!isAdmin||!draft)return;if(!window.confirm('¿Cancelar la convocatoria? Se cancelarán sus misiones pendientes.'))return;if(draft.confirmed)await cancelAssignmentsForMatch(clubStorage,draft.id,draft.convocadoIds);await clearUpcomingMatchday(clubStorage);setDraft(null)}
 return <><div className="s-heading"><span className="s-eyebrow">MERCENARIOS 2026</span><h1>La previa del partido</h1></div><button className="s-button" onClick={onTeams}>Armar formación para captura · F5, F6, F8, F11</button>{error?<p role="alert">{error}</p>:!loaded?<p>Cargando convocatoria…</p>:<div className="unified-tools"><MatchPreview players={players} matches={matches} draft={draft} isAdmin={isAdmin} currentUserId={user.id} onSave={save} onConfirm={d=>save(d,true)} onDiscard={discard} onLogin={onLogin} Avatar={({player})=><PlayerPhoto player={player}/>} /></div>}</>;
}

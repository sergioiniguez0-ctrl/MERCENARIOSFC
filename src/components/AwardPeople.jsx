import React from 'react';
import {PlayerPhoto} from './PlayerPicker.jsx';
import {nameOf} from '../lib/seasonPreview.js';
import './awardPeople.css';

// Team labels preserve each elected slot, including shared positions.
export default function AwardPeople({award,data}){
 const resolve=id=>data.players.find(p=>p.id===id);
 const byName=name=>data.players.find(p=>nameOf(p).toLocaleLowerCase()===name.toLocaleLowerCase());
 const person=(player,key,label)=> <figure className="ap-person" key={key}><PlayerPhoto player={player||{name:label}} large/><figcaption>{label||nameOf(player)}</figcaption></figure>;
 if(award.team)return <div className="ap-team" aria-label={`Jugadores de ${award.title}`}>{award.names.map((slot,i)=><div className="ap-slot" key={i}><span className="ap-slot-label">Puesto {i+1}</span><div className="ap-ties">{slot.split(' / ').map((name,j)=>person(byName(name),`${i}-${j}`,name))}</div></div>)}</div>;
 const people=[...new Set(award.ids.flatMap(id=>resolve(id)?[id]:(data.posts||[]).find(p=>p.id===id)?.protagonistIds||[]))].map(resolve).filter(Boolean);
 return <>{people.length>0&&<div className="ap-winners" aria-label="Ganadores">{people.map(p=>person(p,p.id,nameOf(p)))}</div>}{(!people.length||award.key==='goal'||award.key==='play')&&<p>{award.names.join(' / ')}</p>}</>;
}

import React,{useEffect,useState} from 'react';
import {awardPlayerName as nameOf} from '../lib/awardPlayerNames.js';
import {PlayerPhoto} from './PlayerPicker.jsx';
export default function GoldWinnerEntrance({award,data,year}){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const [step,setStep]=useState(reduced?3:0);
 useEffect(()=>{if(step>=3)return;const timer=setTimeout(()=>setStep(n=>n+1),[1500,2000,1500][step]);return()=>clearTimeout(timer);},[step]);
 const people=award.ids.map(id=>data.players.find(p=>p.id===id)).filter(Boolean);
 const isFabri=p=>[p.name,p.nickname,p.portraitName].some(n=>n?.toLowerCase()==='fabri');
 const isTeddy=p=>[p.name,p.nickname,p.portraitName].some(n=>n?.toLowerCase()==='teddy');
 // This approved artwork belongs only to the shared 2026 winners.
 const standing=Number(year)===2026&&people.length===2&&people.some(isFabri)&&people.some(isTeddy);
 const ordered=standing?[people.find(isFabri),people.find(isTeddy)]:people;
 return <section className="gp-gold-entrance" data-step={step} aria-label="Entrada especial del Balón de Oro">
  <div className="gp-gold-rays" aria-hidden="true"/><div className="gp-gold-door left" aria-hidden="true"/><div className="gp-gold-door right" aria-hidden="true"/><img className="gp-gold-emblem" src="/gala/escudo-puerta.webp" alt="" aria-hidden="true"/>
  <div className="gp-gold-heading"><img src="/escudo-circular.webp" alt="Mercenarios FC"/><span>LA MÁXIMA DISTINCIÓN · {year}</span><strong>BALÓN DE ORO</strong></div>
  <p className="gp-gold-announcement" role="status">{step===0?'EL MOMENTO MÁS ESPERADO':step===1?'UNA TEMPORADA PARA LA HISTORIA':step===2?'SE ABRE EL TÚNEL…':award.tied?'LOS GANADORES DE LA TEMPORADA':'EL GANADOR DE LA TEMPORADA'}</p>
  <div className="gp-gold-winners" aria-hidden={step<3||undefined} inert={step<3?'':undefined}>
   {standing?<><img className="gp-gold-standing" src="/gala/gold-standing-2026.webp" alt={`${ordered.map(nameOf).join(' y ')} de pie, ganadores del Balón de Oro`}/><div className="gp-gold-names">{ordered.map(p=><strong key={p.id}>{nameOf(p)}</strong>)}</div></>:<div className="gp-gold-portraits">{people.map(p=><figure key={p.id}><PlayerPhoto player={p} large/><figcaption>{nameOf(p)}</figcaption></figure>)}</div>}
   <p className="gp-gold-caption">{award.tied?'PREMIO COMPARTIDO':'GANADOR'}</p>
  </div>
  <div className="gp-gold-confetti" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:`${(i*31)%100}%`,animationDelay:`${i%6*.23}s`,'--drift':`${i%2?30:-30}px`}}/>)}</div>
  <div className="gp-gold-podium" aria-hidden="true">26</div>
  {step<3&&<button className="walkout-skip" type="button" onClick={()=>setStep(3)}>Revelar ganadores</button>}
 </section>;
}

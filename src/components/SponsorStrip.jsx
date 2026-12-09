import React from 'react';
import {SPONSORS} from '../lib/sponsors.js';
import './sponsors.css';
export default function SponsorStrip({compact=false}){return <aside className={`sponsor-strip ${compact?'compact':''}`} aria-label="Sponsors de Mercenarios FC"><span className="sponsor-caption">NOS ACOMPAÑAN</span><ul>{SPONSORS.map((name,i)=><li key={name}>{name==='Mates Mari'?<img className="sponsor-logo" src="/sponsors/mates-mari.png" alt="Mates Mari" width="124" height="124" loading="lazy"/>:name==='Manza Burger'?<img className="sponsor-logo" src="/sponsors/manza-burger.png" alt="Manza Burger" width="124" height="124" loading="lazy"/>:<span className={`sponsor-name sponsor-${i}`}>{name}</span>}</li>)}</ul>{!compact&&<p>Los emprendimientos y proyectos que acompañan al grupo.</p>}</aside>}

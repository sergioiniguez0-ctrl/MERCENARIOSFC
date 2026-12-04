import React from 'react';
import {SPONSORS} from '../lib/sponsors.js';
import './sponsors.css';
export default function SponsorStrip({compact=false}){return <aside className={`sponsor-strip ${compact?'compact':''}`} aria-label="Sponsors de Mercenarios FC"><span className="sponsor-caption">NOS ACOMPAÑAN</span><ul>{SPONSORS.map((name,i)=><li key={name}><span className={`sponsor-name sponsor-${i}`}>{name}</span></li>)}</ul>{!compact&&<p>Los emprendimientos y proyectos que acompañan al grupo.</p>}</aside>}

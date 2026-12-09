import React,{createContext,useContext} from 'react';
import {SPONSORS,sponsorsForPage} from '../lib/sponsors.js';
import './sponsors.css';
const SponsorPage=createContext('inicio');
export function SponsorProvider({page,children}){return <SponsorPage.Provider value={page}>{children}</SponsorPage.Provider>}
const details=[
 {label:'Pizzería Los nueve de oro',category:'PIZZERÍA',title:'Los nueve de oro',icon:'🍕'},
 {label:'Cris Prat Mecánico de confianza',category:'MECÁNICA',title:'Cris Prat',subtitle:'Mecánico de confianza',icon:'🔧'},
 {label:'SebasmanuDJ',category:'MÚSICA · DJ',title:'SebasmanuDJ',icon:'🎧'},
 {label:'Mash Up Stream',category:'STREAMING',title:'Vemos Qué Onda',subtitle:'por Mashup Stream',logo:'/sponsors/vemos-que-onda.png'},
 {label:'Mates Mari',category:'MATES',title:'Mates Mari',logo:'/sponsors/mates-mari.png'},
 {label:'Manza Burger',category:'HAMBURGUESAS',title:'Manza Burger',logo:'/sponsors/manza-burger.png'}
];
export default function SponsorStrip({compact=false,variant='inline'}){
 const page=useContext(SponsorPage),slot=compact?'footer':variant;
 return <aside className={`sponsor-strip sponsor-placement-${slot}`} aria-label="Sponsors de Mercenarios FC"><div className="sponsor-heading"><span>NOS ACOMPAÑAN</span><small>Emprendimientos del grupo</small></div><ul>{sponsorsForPage(page,slot).map(name=>{const d=details.find(x=>x.label===name),i=SPONSORS.indexOf(name);return <li key={name} className={`sponsor-ad sponsor-ad-${i}`}><div className="sponsor-art">{d.logo?<img className="sponsor-logo" src={d.logo} alt={d.title} width="112" height="112" loading="lazy"/>:<span className="sponsor-icon" aria-hidden="true">{d.icon}</span>}</div><div className="sponsor-copy"><span className="sponsor-category">{d.category}</span><strong className={`sponsor-name sponsor-${i}`}>{d.title}</strong>{d.subtitle&&<span className="sponsor-tagline">{d.subtitle}</span>}<small>Sponsor de Mercenarios FC</small></div></li>})}</ul></aside>
}

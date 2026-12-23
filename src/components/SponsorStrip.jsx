import React,{createContext,useContext} from 'react';
import {SPONSORS,sponsorsForPage,consolidatedSponsorsForPage} from '../lib/sponsors.js';
import './sponsors.css';
const SponsorPage=createContext('inicio');
export function SponsorProvider({page,children}){return <SponsorPage.Provider value={page}>{children}</SponsorPage.Provider>}
const details=[
 {label:'SM Producciones',category:'PRODUCCIÓN · EVENTOS',title:'SM Producciones',logo:'/sponsors/sm-producciones.png',href:'https://www.instagram.com/sm.producciones1?jplx=eWVpaGtqczVja2Vj',channel:'Instagram'},
 {label:'Neko Impresiones',category:'IMPRESIONES',title:'Neko Impresiones',logo:'/sponsors/neko-impresiones.png',href:'https://www.instagram.com/neko_impresiones?evlk=cngzbDQxZ2RhamZz',channel:'Instagram'},
 {label:'Pizzería Los nueve de oro',category:'PIZZERÍA',title:'Los nueve de oro',icon:'🍕',href:'https://wa.me/5491126073775',channel:'WhatsApp'},
 {label:'Cris Prat Mecánico de confianza',category:'MECÁNICA',title:'Cris Prat',subtitle:'Mecánico de confianza',icon:'🔧'},
 {label:'SebasmanuDJ',category:'MÚSICA · DJ',title:'SebasmanuDJ',icon:'🎧',href:'https://www.instagram.com/sebasmanu.dj?lqvp=MXNicmduYnllZXMzNA==',channel:'Instagram'},
 {label:'Mash Up Stream',category:'STREAMING',title:'Vemos Qué Onda',subtitle:'por Mashup Stream',logo:'/sponsors/vemos-que-onda.png',href:'https://www.instagram.com/vemosqueonda2025?jplx=ZnVsOHJibDMwYjN2',channel:'Instagram'},
 {label:'Mates Mari',category:'MATES',title:'Mates Mari',logo:'/sponsors/mates-mari.png',href:'https://www.instagram.com/matesmari.ok?evlk=MWN0aTJscXg2aTI0bw==',channel:'Instagram'},
 {label:'Manza Burger',category:'HAMBURGUESAS',title:'Manza Burger',logo:'/sponsors/manza-burger.png',href:'https://www.instagram.com/manzaburgers?dmpr=d2JlNGpteXplOWxy',channel:'Instagram'}
];
export default function SponsorStrip({compact=false,variant='inline',consolidated=false}){
 const page=useContext(SponsorPage),slot=compact?'footer':variant,names=consolidated?consolidatedSponsorsForPage(page):sponsorsForPage(page,slot);
 return <aside className={`sponsor-strip${consolidated?' sponsor-consolidated':''} sponsor-placement-${slot}${names.includes('SM Producciones')?' sponsor-has-pair':''}`} aria-label="Sponsors de Mercenarios FC"><div className="sponsor-heading"><span>NOS ACOMPAÑAN</span><small>Emprendimientos del grupo</small></div><ul>{names.map(name=>{const d=details.find(x=>x.label===name),i=SPONSORS.indexOf(name),Tag=d.href?'a':'div';return <li key={name}><Tag className={`sponsor-ad sponsor-ad-${i}${d.href?' sponsor-link':''}`} {...(d.href?{href:d.href,target:'_blank',rel:'noopener noreferrer', 'aria-label':`Abrir ${d.title} en ${d.channel} · nueva pestaña`}:{})}><div className="sponsor-art">{d.logo?<img className={`sponsor-logo${d.label==='Neko Impresiones'?' sponsor-logo-neko':''}`} src={d.logo} alt={d.title} width="112" height="112" loading="lazy"/>:<span className="sponsor-icon" aria-hidden="true">{d.icon}</span>}</div><div className="sponsor-copy"><span className="sponsor-category">{d.category}</span><strong className={`sponsor-name sponsor-${i}`}>{d.title}</strong>{d.subtitle&&<span className="sponsor-tagline">{d.subtitle}</span>}<small>{d.href?`Abrir ${d.channel} ↗`:'Sponsor de Mercenarios FC'}</small></div></Tag></li>})}</ul></aside>
}

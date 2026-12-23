import {ClubSidebar as ClassicSidebar,ClubHub as ClassicHub} from './ClassicClubNavigation.jsx';
import SectionFlyer from './SectionFlyer.jsx';
import React,{useState} from 'react';
import {Search,Home,Compass,Settings,Shield,Goal,BarChart3,Wrench} from 'lucide-react';
import {NAVIGATION_GROUPS,groupedMenuEntries} from '../lib/navigationGroups.js';
import './navigation.css';
function FlyerLink({id,label,page,go}){return <button className="cn-flyer-card" aria-label={label} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><SectionFlyer section={id} compact/></button>}
function AdminClubSidebar({page,go}){
 const links=[['inicio','Inicio',Home],['miclub','Explorar',Compass],['admin','Administrar',Settings]];
 return <nav className="cn-compact-rail" aria-label="Accesos del club">{links.map(([id,label,Icon])=><button type="button" key={id} aria-label={label} aria-current={page===id?'page':undefined} title={label} onClick={()=>go(id)}><Icon size={22}/><span>{label}</span></button>)}</nav>;
}
function AdminClubHub({nav,isAdmin,go}){
 const [search,setSearch]=useState(''),[group,setGroup]=useState('club');
 const entries=groupedMenuEntries(nav,group,search,isAdmin),icons={club:Shield,cancha:Goal,rendimiento:BarChart3,gestion:Wrench};
 return <div className="cn-dashboard cn-organized"><header className="cn-organized-head"><div><span className="s-eyebrow">EXPLORAR</span><h1>Tu club, ordenado.</h1></div><label className="cn-search"><Search size={19}/><input aria-label="Buscar sección" placeholder="¿Qué buscás?" value={search} onChange={e=>setSearch(e.target.value)}/></label></header><div className="cn-group-tabs" role="group" aria-label="Grupos del menú">{NAVIGATION_GROUPS.map(g=>{const Icon=icons[g.id];return <button type="button" key={g.id} aria-pressed={!search&&group===g.id} onClick={()=>{setGroup(g.id);setSearch('');}}><Icon size={19}/><span>{g.label}</span></button>})}</div><div className="cn-cards">{entries.map(([id,label])=><FlyerLink key={id} id={id} label={label} go={go}/>)}</div>{!entries.length&&<p className="s-empty">No encontramos esa sección.</p>}</div>;
}

export function ClubSidebar(props){return props.isAdmin?<AdminClubSidebar {...props}/>:<ClassicSidebar {...props}/>;}
export function ClubHub(props){return props.isAdmin?<AdminClubHub {...props}/>:<ClassicHub {...props}/>;}

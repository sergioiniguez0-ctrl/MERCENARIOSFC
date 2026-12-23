import {ClubSidebar as ClassicSidebar,ClubHub as ClassicHub} from './ClassicClubNavigation.jsx';
import SectionFlyer from './SectionFlyer.jsx';
import React,{useState} from 'react';
import {ChevronDown,Search,Users} from 'lucide-react';
import './navigation.css';
const GROUPS=[['Tu recorrido',['mianio','perfil','ranking','semanal','evolucion','logros','misiones']],['Elegí y participá',['premios','fecha','phrases','previa']],['La historia del grupo',['honors','records','classics','capitanes','sociedades']],['Herramientas',['equipos','share','reglas','admin']]];
const HELP={semanal:'Ranking y equipo ideal semanal · todas las modalidades · +10 % contra clubes',inicio:'La actualidad del club',album:'Pasá las hojas y conocé al plantel',resultados:'Marcadores y encuentros',estadisticas:'Goles, asistencias y presencias',diario:'Crónicas e historias de la cancha',temporada:'El resumen de todos',camiseta:'Partidos contra otros clubes',mianio:'Tu resumen, logros e informe',perfil:'Tus datos y rango de edad',evolucion:'Puntaje, valor y gráfico por partido',logros:'Distinciones desbloqueadas y marcas de presencias',ranking:'Puntajes y rendimiento',misiones:'Tu desafío personal',premios:'Votá a los mejores del año',fecha:'Contá y votá lo que pasó',phrases:'Las declaraciones del vestuario',equipos:'F5, F6, F8 y F11 · Armá la formación para compartir',previa:'Confirmá si vas al próximo partido',honors:'Los premiados de cada edición',records:'Las marcas históricas',capitanes:'Tabla completa, todos los cruces y último partido',classics:'Historial entre equipos y capitanes',sociedades:'Los que se entienden en la cancha',share:'Imágenes listas para descargar',reglas:'Cómo funciona la puntuación',cierre:'Revisá votos, estadísticas y misiones antes de cerrar',admin:'Herramientas del administrador'};
const EMOJI={semanal:'🏅',inicio:'🏠',album:'🃏',resultados:'📅',estadisticas:'⚽',diario:'📰',temporada:'📖',camiseta:'🛡️',mianio:'📆',perfil:'👤',ranking:'📊',evolucion:'📈',logros:'🏆',misiones:'🎯',premios:'⭐',fecha:'💬',phrases:'🗣️',previa:'🏟️',equipos:'👥',capitanes:'🎖️',sociedades:'🤝',records:'🔥',classics:'⚔️',honors:'🥇',share:'📤',reglas:'📋',cierre:'✅',admin:'⚙️'};
const SECTIONS=[['📅 Partidos y equipos',['resultados','previa','equipos','capitanes','camiseta']],['📊 Rendimiento y recorrido',['ranking','semanal','estadisticas','evolucion','logros','misiones','mianio','perfil']],['📰 Historias y premios',['diario','temporada','premios','fecha','phrases','records','sociedades','classics','honors']],['🛠️ Herramientas',['share','reglas','cierre','admin']]];
const visible=(id,isAdmin)=>!['admin','cierre'].includes(id)||isAdmin;
function FlyerLink({id,label,page,go}){return <button className="cn-flyer-card" aria-label={label} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><SectionFlyer section={id} compact/></button>}
function AdminClubSidebar({nav,publicPages,page,user,isAdmin,go,onLogin}){
 const [search,setSearch]=useState('');
 const entries=(user?nav:[['inicio','Inicio'],['album','Plantel'],['resultados','Partidos'],['multimedia','Multimedia'],['diario','Diario']]).filter(([id,label])=>visible(id,isAdmin)&&(`${label} ${HELP[id]||''}`).toLocaleLowerCase().includes(search.toLocaleLowerCase()));
 return <><label className="cn-sidebar-search"><Search size={16}/><input aria-label="Buscar sección" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar sección…"/></label><div className="cn-sidebar-flyers">{entries.map(([id,label])=><FlyerLink key={id} id={id} label={label} page={page} go={go}/>)}{!user&&<button className="cn-flyer-card" aria-label="Ingresar al vestuario" onClick={onLogin}><SectionFlyer section="vestuario" compact/></button>}</div>{!entries.length&&<p>No encontramos esa sección.</p>}</>;
}
function AdminClubHub({nav,isAdmin,go,data,current}){
 const [search,setSearch]=useState('');
 const entries=nav.filter(([id,label])=>visible(id,isAdmin)&&(`${label} ${HELP[id]||''}`).toLocaleLowerCase().includes(search.toLocaleLowerCase()));
 return <div className="cn-dashboard"><label className="cn-search"><Search size={19}/><input aria-label="Buscar menú" placeholder="Buscar sección…" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="cn-cards">{entries.map(([id,label])=><FlyerLink key={id} id={id} label={label} go={go}/>)}</div>{!entries.length&&<p className="s-empty">No encontramos ese menú.</p>}</div>;
}

export function ClubSidebar(props){return props.isAdmin?<AdminClubSidebar {...props}/>:<ClassicSidebar {...props}/>;}
export function ClubHub(props){return props.isAdmin?<AdminClubHub {...props}/>:<ClassicHub {...props}/>;}

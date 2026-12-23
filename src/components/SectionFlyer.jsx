import React from 'react';
import './sectionFlyer.css';

const ART={album:['album','Álbum de jugadores'],diario:['diario','Diario Mercenario'],ranking:['ranking','Ranking y estadísticas'],estadisticas:['ranking','Ranking y estadísticas'],equipos:['equipos','Armá tu equipo'],premios:['gala','Gala 2026'],camiseta:['clubes','Contra otros clubes']};
const EXTRA={
 vestuario:['album','Ingresar al vestuario'],inicio:['clubes','Inicio'],multimedia:['clubes','Multimedia'],resultados:['clubes','Resultados'],
 temporada:['album','El año del grupo'],mianio:['album','Mi año'],perfil:['album','Mi perfil'],
 semanal:['gala','Lo mejor de la semana'],evolucion:['ranking','Evolución'],logros:['gala','Logros'],
 previa:['equipos','La previa'],fecha:['diario','Lo que dejó la fecha'],phrases:['diario','Frase de la fecha'],
 capitanes:['clubes','Capitanes y enfrentamientos'],sociedades:['equipos','Sociedades'],records:['ranking','Récords Mercenarios'],
 classics:['clubes','Clásicos del grupo'],honors:['gala','Historial de campeones'],share:['album','Placas para compartir'],
 misiones:['equipos','Mi misión'],reglas:['diario','Reglamento'],cierre:['equipos','Cierre de fecha'],
 admin:['equipos','Administrar Mercenarios'],miclub:['album','Todos los menús']
};

export default function SectionFlyer({section,compact=false,onOpen}){
 const exact=ART[section],entry=exact||EXTRA[section];
 if(!entry)return null;
 const [art,title]=entry;
 const Wrapper=onOpen&&!compact?'button':'div';
 return <Wrapper className={`section-flyer${compact?' section-flyer--compact':''}${onOpen&&!compact?' section-flyer--link':''}`} {...(onOpen&&!compact?{type:'button',onClick:onOpen,'aria-label':`Ir al menú ${title}`}:{'aria-hidden':true})}>
  {exact?<img src={`/flyers/${art}.webp`} width="752" height="324" alt="" decoding="async" loading={compact?'lazy':'eager'}/>:<div className="section-flyer-custom"><div className="section-flyer-art" style={{backgroundImage:`url(/flyers/${art}.webp)`}}/><div className="section-flyer-copy"><small>MERCENARIOS FC</small><strong>{title}</strong></div></div>}
 </Wrapper>;
}

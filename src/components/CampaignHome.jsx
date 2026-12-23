import ClassicCampaignHome from './ClassicCampaignHome.jsx';
import SectionFlyer from './SectionFlyer.jsx';
import React from 'react';
import './campaignHome.css';
const publicSections=[['album','Álbum de jugadores'],['resultados','Partidos'],['multimedia','Multimedia'],['diario','Diario Mercenario']];
function AdminCampaignHome({go,user}){
 const sections=[...publicSections,...(user?[['ranking','Ranking'],['premios','Gala 2026'],['equipos','Armar equipos'],['miclub','Todos los menús']]:[['miclub','Ingresar al vestuario']])];
 return <div className="campaign-home"><section className="campaign-hero" aria-label="Los Nuestros"><img src="/covers/los-nuestros-con-chuwa.png" width="1672" height="941" fetchPriority="high" alt="Los Nuestros: jugadores de Mercenarios FC y Chuwa, con los colores del club"/></section><nav className="campaign-links" aria-label="Explorá el club">{sections.map(([id,title])=><button className="campaign-flyer-card" key={id} aria-label={title} onClick={()=>go(id)}><SectionFlyer section={!user&&id==='miclub'?'vestuario':id} compact/></button>)}</nav></div>;
}

export default function CampaignHome(props){return props.user?.role==='admin'?<AdminCampaignHome {...props}/>:<ClassicCampaignHome {...props}/>;}

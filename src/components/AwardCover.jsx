import React from 'react';
import {Crown,Star,Compass,Hand,Footprints,Send,Clock,Flame,Sparkles,Users,Layers,Shield,Flag,Target,Goal,ArrowUpRight,Anchor,Wind,Eye,Route,Lightbulb,Zap,ShieldCheck,Medal,Heart,Trophy} from 'lucide-react';
import {awardPresentation,presentationStyle} from '../lib/awardPresentations.js';
import './awardCover.css';
const icons={Crown,Star,Compass,Hand,Footprints,Send,Clock,Flame,Sparkles,Users,Layers,Shield,Flag,Target,Goal,ArrowUpRight,Anchor,Wind,Eye,Route,Lightbulb,Zap,ShieldCheck,Medal,Heart,Trophy};
export function AwardIcon({awardKey,size=25}){const Icon=icons[awardPresentation(awardKey).icon]||Trophy;return <Icon size={size} strokeWidth={1.7} aria-hidden="true"/>;}
export default function AwardCover({awardKey,year=2026,compact=false}){
 const a=awardPresentation(awardKey),Icon=icons[a.icon]||Trophy;
 return <div className={`award-cover motif-${a.index%5}${compact?' compact':''}`} style={presentationStyle(awardKey)}>
  <svg className="award-cover-lines" viewBox="0 0 400 500" aria-hidden="true">{a.index%5===0?<>{[50,90,130,170].map(r=><circle key={r} cx="200" cy="230" r={r}/>)}<path d="M40 440 200 35 360 440"/></>:a.index%5===1?<>{[0,1,2,3,4].map(i=><path key={i} d={`M${40+i*20} 470 ${200} ${35+i*24} ${360-i*20} 470`}/>)}</>:a.index%5===2?<>{[0,1,2,3].map(i=><path key={i} d={`M20 ${140+i*55} 200 ${30+i*55} 380 ${140+i*55} 200 ${250+i*55}Z`}/>)}</>:a.index%5===3?<>{Array.from({length:10},(_,i)=><path key={i} d={`M200 250 ${20+i*40} 0 M200 250 ${20+i*40} 500`}/>)}</>:<>{[0,1,2,3,4].map(i=><rect key={i} x={40+i*16} y={60+i*18} width={320-i*32} height={370-i*36} rx={35-i*5} transform={`rotate(${i%2?12:-12} 200 245)`}/>)}</>}</svg>
  <span className="award-cover-edition">MERCENARIOS FC · {year}</span>
  <div className="award-cover-badge"><Icon size={78} strokeWidth={1.2} aria-hidden="true"/></div>
  <span className="award-cover-series">{a.key.startsWith('F')?'EL EQUIPO IDEAL':a.index>=13?'LOS ESPECIALISTAS':'EDICIÓN ESPECIAL'}</span>
  <strong className="award-cover-title">{a.title}</strong>
  <span className="award-cover-tagline">{a.description||a.tagline}</span>
  <span className="award-cover-footer">PREMIACIÓN · TEMPORADA {year}</span>
 </div>;
}

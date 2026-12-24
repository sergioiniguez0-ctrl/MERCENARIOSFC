import React,{useState} from 'react';
import AwardPeople from './AwardPeople.jsx';
import {awardPresentation} from '../lib/awardPresentations.js';
import {portraitFor} from '../lib/playerPortraits.js';
import {awardPlayerName as nameOf} from '../lib/awardPlayerNames.js';
import './individualAwardPlate.css';
export default function IndividualAwardPlate({award,data,year}){
 const theme=awardPresentation(award.key),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function download(){
  setBusy(true);setError('');
  try{
   const ids=[...new Set(award.ids.flatMap(id=>data.players.some(p=>p.id===id)?[id]:(data.posts||[]).find(p=>p.id===id)?.protagonistIds||[]))],people=ids.map(id=>data.players.find(p=>p.id===id)).filter(Boolean);
   const cols=Math.max(1,Math.min(3,people.length)),rows=Math.max(1,Math.ceil(people.length/cols)),canvas=document.createElement('canvas');canvas.width=1080;canvas.height=650+rows*440;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo crear la placa.');
   const gradient=ctx.createLinearGradient(0,0,1080,canvas.height);gradient.addColorStop(0,theme.deep);gradient.addColorStop(.6,'#07100c');gradient.addColorStop(1,'#030908');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,canvas.height);ctx.strokeStyle=theme.light;ctx.lineWidth=4;ctx.strokeRect(32,32,1016,canvas.height-64);ctx.lineWidth=1;ctx.strokeRect(46,46,988,canvas.height-92);ctx.textAlign='center';ctx.fillStyle=theme.light;
   const text=(value,y,width=900,size=34,line=45)=>{ctx.font=`700 ${size}px Arial`;const words=String(value).split(/\s+/);let row='',top=y;for(const word of words){if(ctx.measureText(row+' '+word).width>width&&row){ctx.fillText(row,540,top);top+=line;row=word;}else row+=(row?' ':'')+word;}if(row)ctx.fillText(row,540,top);return top+line;};
   text(`MERCENARIOS FC · GALA ${year}`,105,900,24,32);text(theme.title.toUpperCase(),185,900,58,68);text(award.tied?'PREMIO COMPARTIDO':'DISTINCIÓN DE LA TEMPORADA',270,900,22,30);
   const load=src=>new Promise(resolve=>{if(!src)return resolve(null);const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;});
   const images=await Promise.all(people.map(p=>load(portraitFor(p)?.photo)));
   for(let i=0;i<people.length;i++){
    const col=i%cols,row=Math.floor(i/cols),cell=920/cols,x=80+cell*col+(cell-250)/2,y=310+row*440,img=images[i];ctx.save();ctx.beginPath();ctx.roundRect(x,y,250,310,20);ctx.clip();if(img){const ratio=Math.max(250/img.width,310/img.height),w=img.width*ratio,h=img.height*ratio;ctx.drawImage(img,x+(250-w)/2,y+(310-h)*.2,w,h);}else{ctx.fillStyle='#173625';ctx.fillRect(x,y,250,310);ctx.fillStyle=theme.light;ctx.font='700 54px Arial';ctx.fillText(nameOf(people[i]).split(' ').map(n=>n[0]).slice(0,2).join(''),x+125,y+170);}ctx.restore();ctx.strokeStyle=theme.light;ctx.lineWidth=3;ctx.strokeRect(x,y,250,310);ctx.fillStyle=theme.light;ctx.font='700 30px Arial';ctx.fillText(nameOf(people[i]),x+125,y+355,cell-20);
   }
   if(!people.length)text(award.names.join(' / '),410,880,40,50);
   let y=310+rows*440;ctx.fillStyle='#f2e9d1';text(theme.description,y,900,26,37);ctx.fillStyle=theme.light;text(award.automatic?`${award.count} ${award.key==='goals'?'goles':award.key==='assists'?'asistencias':'presencias'}`:award.tied?'PREMIO COMPARTIDO':'DISTINCIÓN DE LA TEMPORADA',canvas.height-95,900,24,30);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('No se pudo descargar la placa.');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`Mercenarios_${year}_${award.key}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(e){setError(e.message||'No se pudo descargar la placa.');}finally{setBusy(false);}
 }
 return <div className="individual-award-plate"><AwardPeople award={award} data={data}/><p className="individual-award-description">{theme.description}</p><button className="plate-download" type="button" disabled={busy} onClick={download}>{busy?'Preparando placa…':'Descargar placa individual'}</button>{error&&<p role="alert">{error}</p>}</div>;
}

import React,{useEffect,useRef,useState} from 'react';
async function api(action,body){
 const r=await fetch('/api/media?action='+action,{credentials:'same-origin',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const data=await r.json();if(!r.ok)throw new Error(data.error||'No se pudo cargar el video.');return data;
}
function inspect(file){return new Promise((resolve,reject)=>{
 const url=URL.createObjectURL(file),v=document.createElement('video');
 const timer=setTimeout(()=>done(new Error('No se pudo leer el video. Usá un MP4 compatible.')),15000);
 function done(error){clearTimeout(timer);v.removeAttribute('src');v.load();URL.revokeObjectURL(url);error?reject(error):resolve(vDuration);}
 let vDuration;v.preload='metadata';v.onloadedmetadata=()=>{vDuration=v.duration;done();};v.onerror=()=>done(new Error('El navegador no puede leer este video.'));v.src=url;
});}
function upload(policy,file,onProgress){return new Promise((resolve,reject)=>{
 const form=new FormData();Object.entries(policy.fields).forEach(([k,v])=>form.append(k,v));form.append('file',file);
 const xhr=new XMLHttpRequest();xhr.open('POST',policy.url);xhr.timeout=180000;
 xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(Math.round(e.loaded/e.total*100));};
 xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(new Error('El almacenamiento rechazó la carga. Revisá su configuración.'));
 xhr.onerror=()=>reject(new Error('No se pudo subir el clip. Revisá la conexión y la configuración del almacenamiento.'));
 xhr.ontimeout=()=>reject(new Error('La carga tardó demasiado. Volvé a intentar con buena conexión.'));xhr.send(form);
});}
export default function ClipGallery({isAdmin}){
 const [state,setState]=useState({clips:[],enabled:false}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[file,setFile]=useState(null),[playing,setPlaying]=useState({});const input=useRef();
 const refresh=()=>api('list').then(setState).catch(e=>setError(e.message));useEffect(()=>{refresh();},[]);
 async function submit(e){e.preventDefault();setError('');setBusy(true);setProgress(0);
  try{
   if(!file||!['video/mp4','video/webm'].includes(file.type))throw new Error('Seleccioná un MP4 o WebM.');
   if(file.size>25*1024*1024)throw new Error('El clip debe pesar hasta 25 MB.');
   const duration=await inspect(file);if(!Number.isFinite(duration)||duration<=0||duration>60)throw new Error('El clip debe durar hasta 60 segundos.');
   const prepared=await api('prepare',{title,description,type:file.type,size:file.size,duration});
   await upload(prepared.policy,file,setProgress);await api('finish',{id:prepared.id});
   setTitle('');setDescription('');setFile(null);input.current.value='';await refresh();
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <section className="s-panel" aria-label="Videos de jugadas"><h2>Las jugadas, en video</h2><p className="s-help">Clips del club para ver sin salir de la app.</p>
 {isAdmin&&(state.enabled?<form onSubmit={submit} className="s-stack"><label>Título<input required maxLength={100} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label><label>Descripción<textarea maxLength={1500} value={description} disabled={busy} onChange={e=>setDescription(e.target.value)}/></label><label>Clip · MP4 o WebM · hasta 60 segundos y 25 MB<input ref={input} type="file" accept="video/mp4,video/webm" required disabled={busy} onChange={e=>setFile(e.target.files[0]||null)}/></label><button className="s-button" disabled={busy}>{busy?`Subiendo… ${progress}%`:'Subir y publicar video'}</button>{busy&&<p role="status">Mantené esta pantalla abierta hasta terminar.</p>}</form>:<p className="s-help">La carga estará disponible cuando se active el almacenamiento de videos.</p>)}
 {error&&<p role="alert" className="s-error">{error}</p>}
 {!state.clips.length&&<p className="s-help">Todavía no hay clips publicados.</p>}
 {state.clips.map(c=><article key={c.id}><h3>{c.title}</h3><p>{c.description}</p>{playing[c.id]?<video controls playsInline preload="metadata" style={{width:'100%',maxHeight:480,background:'#071a11'}} src={'/api/media?action=play&id='+c.id} onError={()=>{setPlaying(p=>({...p,[c.id]:false}));setError('No se pudo reproducir el clip. Intentá otra vez.');}}/>:<button className="s-button" onClick={()=>setPlaying(p=>({...p,[c.id]:true}))}>▶ Ver jugada</button>}</article>)}
 </section>;
}

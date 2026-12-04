import React from "react";
import ReactDOM from "react-dom/client";
import "./lib/storagePolyfill";
import {useEffect,useState} from "react";
const LegacyApp=React.lazy(()=>import("./App.jsx"));
import {clubApi} from "./lib/clubApi.js";
import SeasonApp from "./SeasonPreview.jsx";
function Management(){const [session,setSession]=useState(undefined);useEffect(()=>{clubApi('session',{},'GET').then(r=>setSession(r.session)).catch(()=>setSession(null));},[]);return session===undefined?<p>Cargando acceso…</p>:session?<><a href="/" style={{display:'block',padding:16,background:'#153521',color:'#ffe49a'}}>Volver a Mercenarios 2026</a><React.Suspense fallback={<p>Cargando gestión…</p>}><LegacyApp/></React.Suspense></>:<p>Ingresá al club para abrir la gestión. <a href="/">Volver al inicio</a></p>;}
const App=new URLSearchParams(window.location.search).has("gestion")?Management:SeasonApp;
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

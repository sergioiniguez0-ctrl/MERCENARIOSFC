import {AWARD_DESCRIPTIONS} from './awardDescriptions.js';
const entries=[
 ['gold','Balón de Oro','El mejor de la temporada','Crown','#ffd36c','#75420b'],
 ['young','Balón juvenil','El futuro ya está acá','Star','#d5adff','#4b227f'],
 ['coach','Mejor DT','La estrategia que cambia todo','Compass','#c8e3fa','#2c4565'],
 ['keeper','Guantes de Oro','El dueño del arco','Hand','#80edff','#07566e'],
 ['goals','Botín de Oro','La firma del goleador','Footprints','#ffbb5b','#8f3e0c'],
 ['assists','Máximo asistidor','El pase antes del festejo','Send','#9affce','#125337'],
 ['pj','Más presencias','Siempre con esta camiseta','Clock','#f0d9ae','#665234'],
 ['goal','Premio Puskás','Un gol para la historia','Flame','#ff916f','#82271e'],
 ['play','Jugada del año','Un instante inolvidable','Sparkles','#ff9fdb','#792453'],
 ['F5','Los más elegidos · F5','Cinco nombres. Un equipo.','Users','#d4f77b','#415d0c'],
 ['F6','Los más elegidos · F6','Seis elegidos del grupo','Layers','#8ce4ac','#185d3c'],
 ['F8','Los más elegidos · F8','Ocho que dejan huella','Shield','#88d3ff','#174d7c'],
 ['F11','Los más elegidos · F11','El once de la temporada','Flag','#a5b6ff','#2c347b'],
 ['penales','Penales','La calma desde los doce pasos','Target','#ffdb9e','#7b4c24'],
 ['libres','Tiros libres','La pelota parada tiene dueño','Goal','#ffb4aa','#802e42'],
 ['corners','Córners','El centro al lugar justo','ArrowUpRight','#d7f3a5','#47652b'],
 ['ultimo','Último hombre','El último muro','Anchor','#c7c6ff','#3b386b'],
 ['cabeza','Juego aéreo','El cielo también es suyo','Wind','#adf4ed','#246b6c'],
 ['marca','Marca','La sombra del más peligroso','Eye','#fcac78','#78391d'],
 ['salida','Salida','La primera pelota segura','Route','#9cdbd0','#25534f'],
 ['creacion','Creación','El que ve el pase antes que todos','Lightbulb','#fce68d','#75601b'],
 ['definicion','Definición','Frente al arco, decide','Zap','#ff9dae','#852e4c'],
 ['arquero','Arquero de emergencia','Los guantes cuando hacen falta','ShieldCheck','#b0d4f5','#345176'],
 ['capitan','Capitán','La voz dentro de la cancha','Medal','#f4c0f2','#753775'],
 ['motivador','Motivador','El que levanta al vestuario','Heart','#ffaeb6','#823a46'],
];
export const AWARD_PRESENTATIONS=entries.map(([key,title,tagline,icon,light,deep],index)=>({key,title,tagline,description:AWARD_DESCRIPTIONS[key],icon,light,deep,index}));
export const awardPresentation=key=>AWARD_PRESENTATIONS.find(a=>a.key===key)||{key,title:'Premiación Mercenarios',tagline:'Una camiseta. Nuestra historia.',icon:'Trophy',light:'#e8ce83',deep:'#486644',index:0};
export const presentationStyle=key=>{const a=awardPresentation(key);return {'--ceremony-light':a.light,'--ceremony-deep':a.deep};};

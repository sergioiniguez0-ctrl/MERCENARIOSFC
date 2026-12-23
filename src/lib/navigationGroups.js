export const NAVIGATION_GROUPS=[
 {id:'club',label:'El club',ids:['album','multimedia','diario','temporada','premios','honors','records','phrases']},
 {id:'cancha',label:'La cancha',ids:['resultados','camiseta','previa','equipos','capitanes','sociedades','classics','fecha']},
 {id:'rendimiento',label:'Rendimiento',ids:['ranking','semanal','estadisticas','evolucion','logros','mianio','perfil','misiones']},
 {id:'gestion',label:'Herramientas',ids:['share','reglas','cierre','admin']}
];
export function groupedMenuEntries(nav,group,query='',isAdmin=false){
 const text=query.trim().toLocaleLowerCase('es'),ids=NAVIGATION_GROUPS.find(g=>g.id===group)?.ids||[],known=new Set(NAVIGATION_GROUPS.flatMap(g=>g.ids));
 return nav.filter(([id,label])=>id!=='inicio'&&(isAdmin||!['admin','cierre'].includes(id))&&(text?`${label} ${id}`.toLocaleLowerCase('es').includes(text):ids.includes(id)||group==='gestion'&&!known.has(id)));
}

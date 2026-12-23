// Sponsors and labels supplied by the club. No invented contact details.
export const SPONSORS=['Pizzería Los nueve de oro','Cris Prat Mecánico de confianza','SebasmanuDJ','Mash Up Stream','Mates Mari','Manza Burger','Neko Impresiones','SM Producciones'];
export function sponsorsForPage(page='inicio',slot='inline'){
 // Neko has a single secondary placement; the other sponsors retain the main spaces.
 const regular=SPONSORS.filter(name=>name!=='Neko Impresiones'&&name!=='SM Producciones');
 const pages=['inicio','album','temporada','mianio','resultados','estadisticas','diario','camiseta','ranking','evolucion','logros','perfil','equipos','previa','fecha','premios','capitanes','sociedades','records','classics','honors','phrases','share','misiones','reglas','cierre','admin','miclub'];
 const index=pages.indexOf(page),start=(index<0?0:index)%regular.length,offset=slot==='banner'?0:slot==='footer'?3:1,count=slot==='banner'?1:2;
 const selected=Array.from({length:count},(_,i)=>regular[(start+offset+i)%regular.length]);
 if(page==='reglas'&&slot==='footer')selected[selected.length-1]='Neko Impresiones';
 return selected.flatMap(name=>name==='SebasmanuDJ'?[name,'SM Producciones']:[name]);
}

export function consolidatedSponsorsForPage(page='inicio'){return [...new Set(['banner','inline','footer'].flatMap(slot=>sponsorsForPage(page,slot)))];}

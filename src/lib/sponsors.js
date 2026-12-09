// Sponsors and labels supplied by the club. No invented contact details.
export const SPONSORS=['Pizzería Los nueve de oro','Cris Prat Mecánico de confianza','SebasmanuDJ','Mash Up Stream','Mates Mari','Manza Burger','Neko Impresiones'];
export function sponsorsForPage(page='inicio',slot='inline'){
 const pages=['inicio','album','temporada','mianio','resultados','estadisticas','diario','camiseta','ranking','evolucion','logros','perfil','equipos','previa','fecha','premios','capitanes','sociedades','records','classics','honors','phrases','share','misiones','reglas','cierre','admin','miclub'];
 // Keep the latest sponsor visible immediately on the home page.
 if(page==='inicio'&&slot==='banner')return ['Neko Impresiones'];
 const index=pages.indexOf(page),start=(index<0?0:index)%SPONSORS.length,offset=slot==='banner'?0:slot==='footer'?3:1,count=slot==='banner'?1:2;
 return Array.from({length:count},(_,i)=>SPONSORS[(start+offset+i)%SPONSORS.length]);
}

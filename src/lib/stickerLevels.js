// Collection values are independent of match averages and the legacy market value.
export function stickerLevel(value,officialMatches=0){
 if(!Number.isFinite(value))return {key:'pending',label:'Sin valoración'};
 if(value>=90&&officialMatches>=10)return {key:'legendary',label:'Legendario'};
 if(value>=75)return {key:'gold',label:'Oro'};
 if(value>=71)return {key:'silver',label:'Plata'};
 return {key:'bronze',label:'Bronce'};
}
export function validateStickerValue(value){if(!Number.isInteger(value)||value<0||value>99)throw new Error('La valoración debe ser un número entero entre 0 y 99.');return value;}

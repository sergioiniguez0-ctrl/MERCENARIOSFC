// Fit the complete rendered scene, including late-loading photos, within the stage.
export function presenterSceneScale(width,height,sceneWidth,sceneHeight){
 if(![width,height,sceneWidth,sceneHeight].every(n=>Number.isFinite(n)&&n>0))return 0;
 return Math.max(0,Math.min((width-8)/sceneWidth,(height-8)/sceneHeight,2));
}
export function presenterSummaryPages(rows,size=6){const count=Number.isInteger(size)&&size>0?size:6;return Array.from({length:Math.ceil(rows.length/count)},(_,i)=>rows.slice(i*count,(i+1)*count));}

// Presentation only: retain row order and roles, spread crowded rows uniformly.
export function presenterLineup(layout){
 const rows=[];
 for(const item of [...layout].sort((a,b)=>a.y-b.y||a.x-b.x)){
  let row=rows.find(r=>Math.abs(r.y-item.y)<10);
  if(!row){row={y:item.y,items:[]};rows.push(row);}row.items.push(item);
 }
 return layout.map(item=>{const row=rows.find(r=>r.items.includes(item)),ordered=[...row.items].sort((a,b)=>a.x-b.x),i=ordered.indexOf(item),r=rows.indexOf(row);return {...item,x:ordered.length===1?50:14+i*72/(ordered.length-1),y:rows.length===1?50:12+r*74/(rows.length-1)};});
}

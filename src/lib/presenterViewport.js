// Fit the complete rendered scene, including late-loading photos, within the stage.
export function presenterSceneScale(width,height,sceneWidth,sceneHeight){
 if(![width,height,sceneWidth,sceneHeight].every(n=>Number.isFinite(n)&&n>0))return 0;
 return Math.max(0,Math.min((width-8)/sceneWidth,(height-8)/sceneHeight,2));
}
export function presenterSummaryPages(rows,size=6){const count=Number.isInteger(size)&&size>0?size:6;return Array.from({length:Math.ceil(rows.length/count)},(_,i)=>rows.slice(i*count,(i+1)*count));}

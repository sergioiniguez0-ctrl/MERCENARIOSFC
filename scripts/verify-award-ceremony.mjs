import test from 'node:test';
import assert from 'node:assert/strict';
import {ceremonyAward} from '../src/lib/awardCeremony.js';
const tied={key:'gold',title:'Balón de Oro',kind:'gold',ids:['p1','p2'],names:['Uno','Dos'],count:3,tied:true};
const data={awardsOpen:false,awardsResultsPublished:false,awardsResultsHidden:false,awardsResultsPreview:false,resolvedAwardsByYear:{2026:[tied]}};
test('ceremony never reveals reserved results even if a result object is supplied',()=>{
 assert.equal(ceremonyAward(data,'gold'),null);
 assert.equal(ceremonyAward({...data,awardsResultsPublished:true,awardsResultsHidden:true},'gold'),null);
 assert.equal(ceremonyAward({...data,awardsOpen:true,awardsResultsPreview:true},'gold'),null);
});
test('private admin and published ceremonies preserve tied winners and year isolation',()=>{
 assert.deepEqual(ceremonyAward({...data,awardsResultsPreview:true},'gold'),tied);
 assert.deepEqual(ceremonyAward({...data,awardsResultsPublished:true},'gold'),tied);
 assert.equal(ceremonyAward({...data,awardsResultsPublished:true},'gold',2025),null);
 assert.equal(ceremonyAward({...data,awardsResultsPreview:true},'F5'),null);
 assert.equal(ceremonyAward(null,'gold'),null);
});
test('team ceremony keeps elected slots and shared places instead of inventing players',()=>{
 const team={key:'F5',team:true,ids:['p1','p2'],names:['Uno / Dos','Tres','Cuatro','Cinco','Seis'],count:2};
 assert.deepEqual(ceremonyAward({...data,awardsResultsPreview:true,resolvedAwardsByYear:{2026:[team]}},'F5'),team);
});


test('every annual prize, team format and specialist has its own presentation identity',async()=>{
 const {AWARD_PRESENTATIONS}=await import('../src/lib/awardPresentations.js');
 const {ROLES,FORMATIONS}=await import('../src/lib/seasonPreview.js');
 const expected=['gold','young','coach','keeper','goals','assists','pj','goal','play',...Object.keys(FORMATIONS),...ROLES.map(([key])=>key)];
 assert.deepEqual(AWARD_PRESENTATIONS.map(a=>a.key).sort(),expected.sort());
 assert.equal(new Set(AWARD_PRESENTATIONS.map(a=>`${a.icon}:${a.light}:${a.deep}`)).size,expected.length);
});

test('presenter is admin-only, ends with gold and never publishes or mutates results',async()=>{
 const {presenterQueue,GALA_DELIVERY_ORDER,galaSummaryRows}=await import('../src/lib/galaPresenter.js');
 const award=key=>({key,title:key,ids:['p1'],names:['Uno'],count:1});
 const snapshot={...data,awardsResultsPreview:true,resolvedAwardsByYear:{2026:['gold','coach','F5','goals','young','marca','assists'].map(award)}};
 const before=JSON.stringify(snapshot);
 assert.deepEqual(presenterQueue(snapshot,null),[]);
 assert.deepEqual(presenterQueue(snapshot,{role:'player'}),[]);
 assert.deepEqual(presenterQueue(snapshot,{role:'admin'}).map(a=>a.key),['F5','marca','coach','assists','goals','young','gold']);
 assert.deepEqual(presenterQueue({...snapshot,awardsResultsHidden:true},{role:'admin'}),[]);
 assert.deepEqual(presenterQueue({...snapshot,awardsOpen:true},{role:'admin'}),[]);
 assert.deepEqual(presenterQueue(snapshot,{role:'admin'},2025),[]);
 assert.equal(GALA_DELIVERY_ORDER.length,new Set(GALA_DELIVERY_ORDER).size);
 assert.equal(JSON.stringify(snapshot),before);
 assert.equal(snapshot.awardsResultsPublished,false);
 const team={...award('F8'),team:true,benchNames:['Dos','Tres']};
 assert.deepEqual(galaSummaryRows([team,{...tied}])[0].names,['Uno','Dos','Tres']);
 assert.deepEqual(galaSummaryRows([tied])[0].names,['Uno','Dos']);
 assert.deepEqual(galaSummaryRows([{key:'goal',ids:['post'],names:['Golazo']}],{players:[{id:'p1',name:'Jugador',nickname:'Uno'}],posts:[{id:'post',protagonistIds:['p1']} ]})[0].names,['Jugador','Golazo']);
});

test('presenter fits the whole rendered scene at desktop, small-window and phone sizes',async()=>{
 const {presenterSceneScale}=await import('../src/lib/presenterViewport.js');
 for(const [width,height] of [[1900,820],[1320,540],[990,520],[720,280],[370,540],[3800,1800]])for(const [sceneWidth,sceneHeight] of [[1100,670],[1100,820],[720,1020],[1100,500]]){const scale=presenterSceneScale(width,height,sceneWidth,sceneHeight);assert.ok(scale>0&&scale<=2);assert.ok(sceneWidth*scale<=width-8+.001);assert.ok(sceneHeight*scale<=height-8+.001);}
 assert.equal(presenterSceneScale(0,500,1100,700),0);assert.equal(presenterSceneScale(1000,500,0,700),0);assert.equal(presenterSceneScale(NaN,500,1100,700),0);
});
test('final presenter pages keep all winners without requiring a long scrolling summary',async()=>{
 const {presenterSummaryPages}=await import('../src/lib/presenterViewport.js');
 const rows=Array.from({length:25},(_,i)=>({key:String(i),names:['Uno','Dos']})),pages=presenterSummaryPages(rows);
 assert.equal(pages.length,5);assert.ok(pages.every(page=>page.length<=6));assert.deepEqual(pages.flat(),rows);assert.deepEqual(presenterSummaryPages([]),[]);assert.equal(presenterSummaryPages(rows,0).length,5);
});

test('presenter separates crowded formation rows without changing winners or saved positions',async()=>{
 const {presenterLineup}=await import('../src/lib/presenterViewport.js');
 const layout=[{playerId:'k',x:50,y:90,position:'ARQ'},...Array.from({length:4},(_,i)=>({playerId:`p${i}`,x:49+i,y:50,position:'DFC'})),{playerId:'f',x:50,y:10,position:'DC'}];
 const before=JSON.stringify(layout),fitted=presenterLineup(layout);
 assert.equal(JSON.stringify(layout),before);assert.deepEqual(fitted.map(p=>[p.playerId,p.position]),layout.map(p=>[p.playerId,p.position]));
 const row=fitted.filter(p=>p.position==='DFC').sort((a,b)=>a.x-b.x);for(let i=1;i<row.length;i++)assert.ok(row[i].x-row[i-1].x>=24);
 assert.ok(fitted.every(p=>p.x>=14&&p.x<=86&&p.y>=12&&p.y<=86));assert.deepEqual(presenterLineup([]),[]);
});

test('presentation formations leave room for portrait and one-line name in each standard format',async()=>{
 const {presenterLineup}=await import('../src/lib/presenterViewport.js');const {FORMATIONS}=await import('../src/lib/seasonPreview.js');
 for(const [mode,rows] of Object.entries(FORMATIONS)){
  const source=rows.flatMap((count,r)=>Array.from({length:count},(_,i)=>({playerId:`${r}-${i}`,position:r?'DC':'ARQ',x:(i+1)*100/(count+1),y:86-r*72/(rows.length-1)}))),layout=presenterLineup(source);
  for(const portrait of [true,false]){
   const width=portrait?696:mode==='F11'||mode==='F8'?856:1076,height=portrait?width*4.2/3:width*12/16,photo=mode==='F11'?(portrait?96:81):(portrait?128:104),cardHeight=photo+(portrait?46:40);
   for(let i=0;i<layout.length;i++)for(let j=i+1;j<layout.length;j++){
    const dx=Math.abs(layout[i].x-layout[j].x)*width/100,dy=Math.abs(layout[i].y-layout[j].y)*height/100;
    assert.ok(dx>=154||dy>=cardHeight,`${mode} ${portrait?'portrait':'landscape'} ${i}/${j} overlap`);
   }
  }
 }
});

test('gala uses official roster names in formations, tied prizes and summary without changing nicknames',async()=>{
 const {awardPlayerName,awardDisplayNames}=await import('../src/lib/awardPlayerNames.js');
 const players=[{id:'g',name:'Gabi',nickname:'Pie de ángel'},{id:'b',name:'Benja',nickname:'Colombiano'},{id:'c',name:'Cristian Romero',nickname:'Cris Romero'},{id:'f',name:'Fabri',nickname:'El mago'}];
 assert.deepEqual(players.map(awardPlayerName),['Gabi','Benja','Cris r.','Fabri']);assert.equal(awardPlayerName({name:'Pie de Angel'}),'Gabi');assert.equal(awardPlayerName({name:'Colombiano'}),'Benja');
 const source={key:'F5',team:true,ids:['g','b','c'],lineup:[{playerId:'g'},{playerId:'b'}],benchIds:['c'],names:['Pie de ángel','Colombiano'],benchNames:['Cris Romero']},before=JSON.stringify(source);
 const result=awardDisplayNames(source,{players});assert.deepEqual(result.names,['Gabi','Benja']);assert.deepEqual(result.benchNames,['Cris r.']);assert.equal(JSON.stringify(source),before);assert.equal(players[0].nickname,'Pie de ángel');
 assert.deepEqual(awardDisplayNames({key:'gold',ids:['g','f'],names:['Pie de ángel','El mago']},{players}).names,['Gabi','Fabri']);
});

test('recording delegates can present only server-projected awards for their own account and year',async()=>{
 const {presenterQueue}=await import('../src/lib/galaPresenter.js');
 const snapshot={...data,awardsResultsHidden:false,galaPresenterAccess:{playerId:'p4',year:2026,awardKeys:['gold']},resolvedAwardsByYear:{2026:[tied,{key:'marca',ids:['p1'],names:['Uno']} ]}};
 assert.deepEqual(presenterQueue(snapshot,{role:'player',id:'p4'}).map(a=>a.key),['gold']);assert.deepEqual(presenterQueue(snapshot,{role:'player',id:'p1'}),[]);assert.deepEqual(presenterQueue(snapshot,{role:'player',id:'p4'},2025),[]);assert.deepEqual(presenterQueue({...snapshot,galaPresenterAccess:undefined},{role:'player',id:'p4'}),[]);
});

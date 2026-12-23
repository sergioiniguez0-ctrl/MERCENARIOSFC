import test from 'node:test';
import assert from 'node:assert/strict';
import {galaOpen,annualWinners,yearSummary,personalYear} from '../src/lib/yearEnd.js';
const players=Array.from({length:11},(_,i)=>({id:`p${i}`,name:`Player ${i}`,position:'DC',ageRange:i===0?'18–21':'+30'}));
const match={id:'m1',date:'2026-12-01',mode:'Fútbol 8',teamAName:'A',teamBName:'B',participants:players.map((p,i)=>({playerId:p.id,team:i<6?'A':'B',position:p.position,goals:i<2?2:0,assists:0,ownGoals:0})),awards:[]};
const data=()=>({players,matches:[match,{...match,id:'old',date:'2025-12-01'},{...match,id:'f5',mode:'Fútbol 5'}],votes:{},ballots:{'2026:gold':{p0:'p1',p1:'p0'},'2026:young':{p0:'p1',p1:'p0'}},specialists:{'2026:penales':{p0:'p2'}},teams:{'2026:F5':{p0:['p0','p1','p2','p3','p4'],p1:['p1','p0','p2','p3','p4'],p2:['p1','p1','p2','p3','p4']}},external:[{date:'2026-12-01',status:'played',participantIds:['p0']},{date:'2026-12-03',status:'scheduled',participantIds:[]}],editions:[],posts:[],awardsOpen:true});
test('deadline and manual close prevent voting, including exact deadline',()=>{assert.equal(galaOpen(data()),true);assert.equal(galaOpen({...data(),awardsOpen:false}),false);const d={...data(),galaDeadline:'2026-12-31T21:00:00Z'};assert.equal(galaOpen(d,Date.parse(d.galaDeadline)-1),true);assert.equal(galaOpen(d,Date.parse(d.galaDeadline)),false);});
test('no winner, specialist or automatic award is revealed before close',()=>assert.deepEqual(annualWinners(data()),[]));
test('annual public summary excludes other seasons and informal goals',()=>{const s=yearSummary(data());assert.equal(s.goals,4);assert.equal(s.external.length,1);assert.equal(s.stats[0].pj,1);assert.equal('average' in s.stats[0],false);});
test('closed results retain ties, validate youth, and use current season totals',()=>{const a=annualWinners({...data(),awardsOpen:false});assert.deepEqual(a.find(x=>x.key==='gold').ids,['p1','p0']);assert.equal(a.find(x=>x.key==='gold').tied,true);assert.deepEqual(a.find(x=>x.key==='young').ids,['p0']);assert.equal(a.find(x=>x.key==='goals').count,2);assert.deepEqual(a.find(x=>x.key==='penales').ids,['p2']);});
test('team awards reject invalid ballots and assign every elected player only once',()=>{const a=annualWinners({...data(),awardsOpen:false}).find(x=>x.key==='F5');assert.equal(a.count,2);assert.equal(a.names.length,5);assert.equal(new Set(a.ids).size,5);assert.equal(new Set(a.names).size,5);assert.equal(a.benchIds.length,0);});
test('personal best excludes other years and counts external appearances separately',()=>{const p=personalYear(data(),'p0');assert.equal(p.pj,1);assert.equal(p.best.id,'m1');assert.equal(p.external,1);});

test('undated goals appear only in their edition and can win without invented match dates',async()=>{
 const {inYear,annualWinners}=await import('../src/lib/yearEnd.js');
 const post={id:'undated',title:'Volea invitado',type:'Gol',date:'',year:2026};
 assert.equal(inYear([post],2026).length,1);assert.equal(inYear([post],2025).length,0);
 const d={players:[],matches:[],external:[],editions:[],posts:[post],awardsOpen:false,ballots:{'2026:goal':{v:'undated'}},specialists:{},teams:{}};
 assert.deepEqual(annualWinners(d,2026).find(a=>a.key==='goal').names,['Volea invitado']);
});

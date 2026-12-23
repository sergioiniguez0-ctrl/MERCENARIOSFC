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
 assert.deepEqual(galaSummaryRows([{key:'goal',ids:['post'],names:['Golazo']}],{players:[{id:'p1',name:'Jugador',nickname:'Uno'}],posts:[{id:'post',protagonistIds:['p1']} ]})[0].names,['Uno','Golazo']);
});

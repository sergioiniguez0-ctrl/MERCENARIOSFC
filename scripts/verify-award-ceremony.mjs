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

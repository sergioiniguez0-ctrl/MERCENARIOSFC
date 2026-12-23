import test from 'node:test';
import assert from 'node:assert/strict';
import {awardTeam,validateAwardTeamLayout,AWARD_BENCH} from '../src/lib/awardTeams.js';
const players=Array.from({length:20},(_,i)=>({id:`p${i}`,name:`Jugador ${i}`,number:i+1,position:i===0?'ARQ':'MC'}));
const ids=players.map(p=>p.id);
function data(mode,size){return {players,teams:{[`2026:${mode}`]:{a:ids.slice(0,size),b:ids.slice(0,size).reverse(),c:ids.slice(5,5+size)}},awardTeamLayouts:{}};}
test('each format selects unique starters and only the configured reserves',()=>{
 for(const [mode,size] of [['F5',5],['F6',6],['F8',8],['F11',11]]){
  const team=awardTeam(data(mode,size),mode);
  assert.equal(team.lineup.length,size);assert.equal(team.names.length,size);assert.equal(team.benchIds.length,AWARD_BENCH[mode]);assert.equal(team.ids.length,size+AWARD_BENCH[mode]);assert.equal(new Set(team.ids).size,team.ids.length);assert.equal(team.lineup.filter(p=>p.position==='ARQ').length,1);
 }
});
test('the same player winning several ballot slots is assigned only once',()=>{
 const d={players,teams:{'2026:F6':{a:ids.slice(0,6),b:[ids[1],ids[0],...ids.slice(2,6)],c:[ids[1],ids[0],...ids.slice(2,6)]}}};
 const team=awardTeam(d,'F6');assert.equal(team.count,3);assert.equal(new Set(team.lineup.map(p=>p.playerId)).size,6);assert.equal(team.benchIds.length,0);
});
test('substitutes come only from voted candidates, never invented to fill the bench',()=>{
 const team=awardTeam({players,teams:{'2026:F8':{a:ids.slice(0,8)}}},'F8');assert.equal(team.benchIds.length,0);assert.equal(team.missingBench,3);assert.equal(team.ids.length,8);
});
test('invalid ballots are excluded and ties use a visible deterministic rule',()=>{
 const d={players,teams:{'2026:F5':{a:ids.slice(0,5),b:ids.slice(5,10),bad:Array(5).fill('p0')}}};const a=awardTeam(d,'F5');assert.equal(a.count,2);assert.ok(a.tieBreakNote);assert.deepEqual(a,awardTeam(d,'F5'));
});
test('manual positioning keeps exactly the elected roster and one keeper',()=>{
 const d=data('F8',8),team=awardTeam(d,'F8'),layout=team.lineup.map(p=>({...p}));layout[1]={...layout[1],position:'EXT',x:24,y:30};
 const saved={'2026:F8':layout};assert.equal(validateAwardTeamLayout(saved,d,players),saved);const updated=awardTeam({...d,awardTeamLayouts:saved},'F8');assert.equal(updated.lineup.find(p=>p.playerId===layout[1].playerId).position,'EXT');assert.deepEqual(updated.ids,team.ids);
 for(const change of [list=>list.slice(1),list=>list.map((p,i)=>i===1?{...p,playerId:list[0].playerId}:p),list=>list.map((p,i)=>i===1?{...p,playerId:'p19'}:p),list=>list.map(p=>({...p,position:'MC'})),list=>list.map((p,i)=>i===1?{...p,x:NaN}:p)])assert.throws(()=>validateAwardTeamLayout({'2026:F8':change(layout)},d,players));
});

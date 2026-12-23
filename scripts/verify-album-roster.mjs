import test from 'node:test';
import assert from 'node:assert/strict';
import {albumCards,albumOrder} from '../src/lib/albumRoster.js';
const players=[{id:'a',name:'Uno',number:1,photoUrl:'/a.webp'},{id:'b',name:'Dos',number:2,photoUrl:'/b.webp'},{id:'c',name:'Tres',number:3,photoUrl:'/c.webp'},{id:'d',name:'Sin imagen',number:4}];
test('album sorts by descending rating while keeping jersey numbers as identity',()=>{
 const ratings={a:{value:72},b:{value:90},c:{value:81}};const cards=albumCards(players,ratings);assert.deepEqual(cards.map(p=>p.id),['b','c','a']);assert.deepEqual(cards.map(p=>p.number),[2,3,1]);assert.equal(players.length,4);
});
test('ties are stable by shirt number and missing or failed photos stay out of the album',()=>{
 const cards=albumCards(players,{a:{value:80},b:{value:80},c:{value:80}},[],['b']);assert.deepEqual(cards.map(p=>p.id),['a','c']);assert.equal(albumCards(players).some(p=>p.id==='d'),false);
});
test('public album uses server order without receiving rating values, including valid zero ratings',()=>{
 const order=albumOrder(players,{a:0,b:90,c:90});assert.deepEqual(order,['b','c','a','d']);assert.deepEqual(albumCards(players,{},order).map(p=>p.id),['b','c','a']);assert.ok(albumCards(players,{},order).every(p=>!('value' in p)));
});

import {prioritizedAwards} from '../src/lib/awardPriority.js';
test('album highlights the highest award while retaining every distinction',()=>{
 for(const [awards,winner] of [[['F6','libres','gold','goals'],'gold'],[['F8','marca','assists'],'assists'],[['libres','F6','goals'],'goals'],[['F11','young'],'young']]){const source=awards.map(key=>({key,year:2026})),ordered=prioritizedAwards(source);assert.equal(ordered[0].key,winner);assert.equal(ordered.length,source.length);assert.deepEqual(source.map(a=>a.key),awards);}
 assert.deepEqual(prioritizedAwards(),[]);
});

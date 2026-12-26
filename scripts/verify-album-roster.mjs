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

test('new season views start at zero and keep every original record available by year',async()=>{
 const {seasonView,seasonArchive,activeSeason,seasonYears}=await import('../src/lib/seasons.js');const {publicStats}=await import('../src/lib/seasonPreview.js');
 const data={players:[{id:'p1',name:'Uno',publicTotals:{pj:99,goals:99}}],matches:[{id:'m26',date:'2026-12-20',mode:'Fútbol 8',participants:[{playerId:'p1',team:'A',goals:2,assists:1}]}],external:[],posts:[{id:'post26',date:'',year:2026}],editions:[],votes:{m26:{p1:'p1'}},ballots:{'2026:gold':{p1:'p1'}},specialists:{marca:{p1:'p1'}},teams:{},honors:[]};
 const before=JSON.stringify(data),future=seasonView(data,2027),old=seasonView(data,2026);
 assert.equal(activeSeason(data),2026);assert.deepEqual(seasonYears(data),[2027,2026]);assert.equal(future.matches.length,0);assert.deepEqual(future.votes,{});const row=publicStats(future.players,future.matches,future.external)[0];assert.equal(row.pj,0);assert.equal(row.goals,0);assert.equal(row.assists,0);assert.equal(publicStats(old.players,old.matches,old.external)[0].goals,2);
 const copy=seasonArchive(data,2026,1000);assert.deepEqual(copy.posts,data.posts);assert.deepEqual(copy.specialists,data.specialists);copy.matches[0].participants[0].goals=8;assert.equal(JSON.stringify(data),before);
 const updated={...data,matches:[...data.matches,{id:'m27',date:'2027-01-05',mode:'Fútbol 8',participants:[{playerId:'p1',team:'B',goals:3,assists:0}]}]};assert.equal(publicStats(seasonView(updated,2027).players,seasonView(updated,2027).matches)[0].goals,3);assert.equal(publicStats(seasonView(updated,2026).players,seasonView(updated,2026).matches)[0].goals,2);
});


test('sticker totals remain separate while confidence and achievements accumulate across years',async()=>{
 const {seasonView,playerSeasonTotals}=await import('../src/lib/seasons.js');const {rankingSnapshot}=await import('../src/lib/weeklyJournal.js');const {achievementJourney}=await import('../src/lib/seasonAchievements.js');
 const player={id:'p',name:'Uno',position:'DC'},game=(id,date,goals)=>({id,date,mode:'Fútbol 8',participants:[{playerId:'p',team:'A',position:'DC',goals,assists:1},{playerId:'q',team:'B',position:'DC',goals:0,assists:0}]}),data={players:[player],matches:[game('old','2026-12-01',2),game('new','2027-01-01',3)],votes:{},external:[]};
 assert.deepEqual(playerSeasonTotals(data,'p'),[{year:2026,pj:1,goals:2,assists:1},{year:2027,pj:1,goals:3,assists:1}]);assert.equal(rankingSnapshot(data.players,data.matches,{})[0].confidence,40);assert.equal(rankingSnapshot(data.players,seasonView(data,2027).matches,{})[0].confidence,20);assert.equal(achievementJourney(player,data.matches,{}).count,2);assert.equal(seasonView(data,2027).matches.length,1);
});
test('legacy football descriptions display about half their words without altering the source',async()=>{
 const {conciseDescription}=await import('../src/lib/playerDescriptionSummary.js');const original=Array(80).fill('jugador').join(' ');assert.equal(conciseDescription(original).split(/\s+/).length,40);assert.equal(original.split(/\s+/).length,80);const short='Un jugador rápido y solidario.';assert.equal(conciseDescription(short),short);
});

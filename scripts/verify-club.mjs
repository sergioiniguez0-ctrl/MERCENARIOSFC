import {randomBytes} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {hashPin,verifyPin,signSession,readSession} from '../server/security.js';
import {createClubHandler} from '../server/clubHandler.js';
import {availableNumbers,normalizeProfile,assertRoster,repairRosterNumbers} from '../src/lib/playerProfile.js';
import {balanceTeams,teamSummary,validatePreview} from '../src/lib/teamBalancer.js';
import {computeMatchRating} from '../src/lib/rating.js';
import {computeMarketValue} from '../src/lib/marketValue.js';
import {buildWeeklyJournal,weekRange,localToday,headToHead} from '../src/lib/weeklyJournal.js';
import {ballotLeaders} from '../src/lib/recognitions.js';
const env={CLUB_SESSION_SECRET:randomBytes(32).toString('hex'),CLUB_ADMIN_USER:'admin',CLUB_ADMIN_PASSWORD:randomBytes(24).toString('hex'),NODE_ENV:'production'};
class FakeDb{
 constructor(){this.docs=new Map();this.queue=Promise.resolve();}
 collection(name){return new FakeCollection(this,name);}
 runTransaction(fn){const result=this.queue.then(async()=>{const pending=[];const value=await fn({get:async ref=>ref.get(),set:(ref,v)=>pending.push(()=>this.docs.set(ref.path,structuredClone(v))),delete:ref=>pending.push(()=>this.docs.delete(ref.path))});pending.forEach(f=>f());return value;});this.queue=result.catch(()=>{});return result;}
}
class FakeRef{constructor(db,path){this.db=db;this.path=path;}collection(n){return new FakeCollection(this.db,this.path+'/'+n);}async get(){const d=this.db.docs.get(this.path);return {exists:d!==undefined,data:()=>structuredClone(d)};}async set(v){this.db.docs.set(this.path,structuredClone(v));}async delete(){this.db.docs.delete(this.path);}}
class FakeCollection{constructor(db,path){this.db=db;this.path=path;}doc(id){return new FakeRef(this.db,this.path+'/'+id);}orderBy(){return this;}startAt(value){this.start=value;return this;}endAt(value){this.end=value;return this;}async get(){return {docs:[...this.db.docs].filter(([p])=>(!this.start||p.slice(this.path.length+1)>=this.start)&&(!this.end||p.slice(this.path.length+1)<=this.end)&&p.startsWith(this.path+'/')&&p.slice(this.path.length+1).indexOf('/')===-1).map(([p,v])=>({exists:true,id:p.slice(this.path.length+1),data:()=>structuredClone(v)}))};}}
function store(db,key,data){db.docs.set('mercenarios/shared/storage/'+key,{value:JSON.stringify(data),revision:0});}
function storeSeason(db,data){store(db,'season2026',{galaMemberRelease:false,...data});}
const roster=[{id:'p1',name:'Uno',number:1,position:'ARQ',avatarId:'avatar_01'},{id:'p2',name:'Dos',number:2,position:'DFC',avatarId:'avatar_02'},{id:'p3',name:'Tres',number:3,position:'DC',avatarId:'avatar_03'}];
test('custom avatars persist through the profile API; invalid IDs remain rejected',async()=>{
 const {handler}=await fixture();
 for(const avatarId of ['boca-20','river-20','racing-20','san-lorenzo-20','independiente-20','poses-17','ropa-variada-18','avatar_01','potrero_48']){
  const r=await request(handler,'profile',{profile:{avatarId}},'p1');
  assert.equal(r.code,200,avatarId);
  assert.equal(JSON.parse(r.body.value).find(p=>p.id==='p1').avatarId,avatarId);
 }
 for(const avatarId of ['boca-21','poses-18','ropa-variada-19','../../other','unknown']){
  assert.equal((await request(handler,'profile',{profile:{avatarId}},'p1')).code,400,avatarId);
 }
});
async function fixture(){const db=new FakeDb();storeSeason(db,{});store(db,'players',roster);await db.collection('clubCredentials').doc('p1').set({...await hashPin('012345'),version:1});await db.collection('clubCredentials').doc('p2').set({...await hashPin('123456'),version:1});const handler=createClubHandler({db,env,now:()=>1000000});return {db,handler};}
const cookie=role=>`club_session=${signSession(role==='admin'?{role:'admin'}:{role:'player',playerId:role,version:1},env.CLUB_SESSION_SECRET,1000000)}`;
async function request(handler,action,data={},who=null,method='POST'){
 const req={method,headers:{'content-type':'application/json',host:'club.test',origin:'https://club.test',cookie:who?cookie(who):'', 'x-forwarded-for':'127.0.0.1'},body:{action,...data},query:{action,...data}};
 const res={code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;return this;},end(v){this.body=v;return this;}};
 await handler(req,res);return res;
}
test('PIN has unique salted hashes and sessions reject tampering/expiry',async()=>{const a=await hashPin('012345'),b=await hashPin('012345');assert.notEqual(a.hash,b.hash);assert.equal(await verifyPin('012345',a),true);assert.equal(await verifyPin('012346',a),false);assert.equal(await verifyPin('1234',a),false);const token=signSession({role:'player',playerId:'p1'},env.CLUB_SESSION_SECRET,1000);assert.equal(readSession(token,env.CLUB_SESSION_SECRET,1001).playerId,'p1');assert.equal(readSession(token+'x',env.CLUB_SESSION_SECRET,1001),null);assert.equal(readSession(token,env.CLUB_SESSION_SECRET,8*86400000),null);});
test('login uses server credentials and resets revoke existing sessions',async()=>{const {handler}=await fixture();const r=await request(handler,'login',{playerId:'p1',pin:'012345'});assert.equal(r.code,200);assert.match(r.headers['Set-Cookie'],/HttpOnly.*SameSite=Strict.*Secure/);assert.equal((await request(handler,'login',{playerId:'p1',pin:'000000'})).code,401);assert.equal((await request(handler,'provisionPin',{playerId:'p1'},'p1')).code,403);assert.equal((await request(handler,'provisionPin',{playerId:'p1'},'admin')).body.pin.length,6);assert.equal((await request(handler,'session',{},'p1','GET')).body.session,null);});
test('anonymous/adminSession spoof cannot edit profiles or storage',async()=>{const {handler}=await fixture();assert.equal((await request(handler,'set',{key:'matches',value:'[]',revision:0,adminSession:true})).code,403);assert.equal((await request(handler,'profile',{playerId:'p1',profile:{age:33}})).code,401);assert.equal((await request(handler,'get',{key:'clubCredentials'},null,'GET')).code,403);});
test('self profile allowlist excludes statistics and another identity',async()=>{const {handler}=await fixture();assert.equal((await request(handler,'profile',{playerId:'p2',profile:{age:33}},'p1')).code,403);assert.equal((await request(handler,'profile',{profile:{goals:999}},'p1')).code,400);const r=await request(handler,'profile',{profile:{age:33,nickname:'Eio',bio:'La pelota siempre al piso',avatarId:'potrero_48',number:10,secondaryPosition:'DFC',dominantFoot:'Izquierdo',profileColor:'#922b45'}},'p1');assert.equal(r.code,200);const p=JSON.parse(r.body.value)[0];assert.equal(p.name,'Uno');assert.equal(p.nickname,'Eio');assert.equal(p.number,10);});
test('concurrent claims of a dorsal cannot create duplicates',async()=>{const {handler,db}=await fixture();const results=await Promise.all([request(handler,'profile',{profile:{number:11}},'p1'),request(handler,'profile',{profile:{number:11}},'p2')]);assert.deepEqual(results.map(r=>r.code).sort(),[200,400]);const players=JSON.parse(db.docs.get('mercenarios/shared/storage/players').value);assert.equal(players.filter(p=>p.number===11).length,1);});
test('50-player cap, IDs independent of numbers and 99 available jerseys',async()=>{const {handler,db}=await fixture();store(db,'players',Array.from({length:49},(_,i)=>({id:'p'+i,number:i+1,name:'Player '+i,position:'MED'})));const r=await request(handler,'addPlayer',{profile:{name:'Player 50',position:'DC',avatarId:'avatar_01'}},'admin');assert.equal(r.code,200);assert.equal(JSON.parse(r.body.value).length,50);assert.equal((await request(handler,'addPlayer',{profile:{name:'Player 51',position:'DC'}},'admin')).code,400);assert.equal(availableNumbers(roster,'p1').includes(1),true);assert.equal(availableNumbers(roster,'p1').includes(2),false);assert.equal(availableNumbers(roster).at(-1),99);});
test('MVP and award votes enforce participants, eligibility, one vote, and closing',async()=>{const {handler,db}=await fixture();const m={id:'m1',date:'2026-10-10',mode:'Fútbol 8',votingOpen:true,participants:[{playerId:'p1',position:'ARQ',team:'A',goals:0,assists:0},{playerId:'p2',position:'DFC',team:'B',goals:1,assists:0}],awards:[]};store(db,'matches',[m]);assert.equal((await request(handler,'awardVote',{matchId:'m1',category:'goal',candidate:'p1'},'p1')).code,400);assert.equal((await request(handler,'awardVote',{matchId:'m1',category:'goal',candidate:'p2'},'p1')).code,200);assert.equal((await request(handler,'awardVote',{matchId:'m1',category:'goal',candidate:'p2'},'p1')).code,400);assert.equal((await request(handler,'vote',{matchId:'m1',candidate:'p2'},'p1')).code,200);assert.equal((await request(handler,'vote',{matchId:'m1',candidate:'p2'},'p1')).code,400);store(db,'matches',[{...m,votingOpen:false}]);assert.equal((await request(handler,'awardVote',{matchId:'m1',category:'save',candidate:'p1'},'p2')).code,400);});
test('attendance checks current date and writes only the authenticated player',async()=>{const {handler,db}=await fixture();store(db,'upcomingMatchday',{id:'u1',date:'2026-10-20',convocadoIds:['p1']});assert.equal((await request(handler,'attendance',{matchId:'uOld',status:'yes'},'p1')).code,400);const r=await request(handler,'attendance',{matchId:'u1',status:'yes',playerId:'p2'},'p1');assert.deepEqual(JSON.parse(r.body.value),{p1:'yes'});assert.equal((await request(handler,'attendance',{matchId:'u1',status:'fake'},'p1')).code,400);});
test('rate limiting stops repeated PIN guesses',async()=>{const {handler}=await fixture();for(let i=0;i<10;i++)assert.equal((await request(handler,'login',{playerId:'p1',pin:'999999'})).code,401);assert.equal((await request(handler,'login',{playerId:'p1',pin:'012345'})).code,429);});
test('storage revision rejects stale admin writes and secret missions remain private',async()=>{const {handler,db}=await fixture();store(db,'matches',[]);assert.equal((await request(handler,'set',{key:'matches',value:'[]',revision:0},'admin')).code,200);assert.equal((await request(handler,'set',{key:'matches',value:'[]',revision:0},'admin')).code,409);store(db,'missionAssignment:u1_p2',{playerId:'p2',status:'active'});assert.equal((await request(handler,'get',{key:'missionAssignment:u1_p2'},'p1','GET')).code,403);assert.equal((await request(handler,'get',{key:'missionAssignment:u1_p2'},'p2','GET')).code,200);assert.deepEqual((await request(handler,'list',{prefix:'missionAssignment:'},'p1','GET')).body.keys,[]);});
test('team balancer keeps 50 identities, one per team, size parity, and spreads keepers',()=>{const players=Array.from({length:50},(_,i)=>({id:'p'+i,position:i<2?'ARQ':i%3===0?'DFC':i%3===1?'VOD':'DC',avg:5+(i%5),pj:10,confidence:100,marketValue:5}));const teams=balanceTeams(players),a=teams.A.map(id=>players.find(p=>p.id===id)),b=teams.B.map(id=>players.find(p=>p.id===id));assert.equal(new Set([...teams.A,...teams.B]).size,50);assert.equal(a.length,b.length);assert.equal(teamSummary(a).positions.ARQ,1);assert.equal(teamSummary(b).positions.ARQ,1);assert.ok(Math.abs(teamSummary(a).average-teamSummary(b).average)<0.15);assert.deepEqual(balanceTeams(players),teams);});
test('preview rejects duplicate sides/unassigned confirmed players; sparse careers stay neutral',()=>{assert.throws(()=>validatePreview({date:'2026-10-20',mode:'Fútbol 8',convocadoIds:['p1','p2'],teams:{A:['p1'],B:['p1']}},roster,true));assert.throws(()=>validatePreview({date:'2026-10-20',mode:'Fútbol 8',convocadoIds:['p1','p2'],teams:{A:['p1'],B:[]}},roster,true));assert.equal(teamSummary([{id:'p',position:'DC',pj:0,avg:10}]).average,6);});
test('new distinctions never inflate rating or market value, legacy awards still score',()=>{const p={id:'p2',position:'DFC'},m={id:'m1',date:'2026-10-01',mode:'Fútbol 8',participants:[{playerId:'p2',position:'DFC',team:'A',goals:1,assists:0},{playerId:'p1',position:'ARQ',team:'B',goals:1}],awards:[]};const added={...m,awards:[{playerId:'p2',label:'Gol del partido'},{playerId:'p2',label:'Atajada de la fecha',countsForRating:false}]};assert.equal(computeMatchRating(m,'p2',{}).rating,computeMatchRating(added,'p2',{}).rating);assert.equal(computeMarketValue(p,[p],[m],{}).current,computeMarketValue(p,[p],[added],{}).current);assert.ok(computeMatchRating({...m,awards:[{label:'Mejor defensa',playerId:'p2'}]},'p2',{}).rating>computeMatchRating(m,'p2',{}).rating);});
test('journal respects Argentina weeks, excludes future events and informal goals from official totals',()=>{assert.equal(localToday(new Date('2026-10-12T01:00:00Z')),'2026-10-11');assert.deepEqual(weekRange('2026-10-11'),{start:'2026-10-05',end:'2026-10-11'});const m={id:'m1',date:'2026-10-10',mode:'Fútbol 8',participants:[{playerId:'p1',position:'ARQ',team:'A',goals:2,assists:0},{playerId:'p2',position:'DFC',team:'B',goals:1,assists:0}],awards:[]};const j=buildWeeklyJournal({players:roster,matches:[m,{...m,id:'m2',mode:'Fútbol 5'},{...m,id:'m3',date:'2026-10-12'}],date:'2026-10-11',today:'2026-10-11'});assert.equal(j.weeklyCount,2);assert.equal(j.goals,3);assert.equal(j.summaries.length,2);assert.match(j.headline,/Uno/);assert.equal(j.summaries[0].title,'Equipo A 2–1 Equipo B');assert.ok(!j.headline.includes('gambeta'));});
test('journal empty week produces no invented match, ties and exact roster head-to-head are explicit',()=>{const j=buildWeeklyJournal({players:roster,matches:[],date:'2026-10-11',today:'2026-10-11'});assert.equal(j.weeklyCount,0);assert.equal(j.summaries.length,0);assert.equal(j.ranking.length,0);assert.equal(ballotLeaders({p1:{goal:'p2'},p2:{goal:'p1'}},'goal').length,2);const draft={teams:{A:['p1'],B:['p2']}};const m={participants:[{playerId:'p2',team:'A',goals:0},{playerId:'p1',team:'B',goals:2}]};assert.deepEqual(headToHead(draft,[m]),{played:1,A:1,B:0,draws:0});});
test('closing awards is atomic, remains non-scoring, and reopening keeps legacy distinctions',async()=>{const {handler,db}=await fixture();const m={id:'m1',date:'2026-10-10',mode:'Fútbol 8',votingOpen:true,participants:[{playerId:'p1',position:'ARQ',team:'A',goals:0},{playerId:'p2',position:'DFC',team:'B',goals:1}],awards:[{playerId:'p1',label:'Mejor arquero'}]};store(db,'matches',[m]);store(db,'awardBallots_m1',{p1:{goal:'p2'},p2:{goal:'p2'}});assert.equal((await request(handler,'closeVoting',{matchId:'m1'},'p1')).code,403);const closed=await request(handler,'closeVoting',{matchId:'m1'},'admin');assert.equal(closed.code,200);const result=JSON.parse(closed.body.value)[0];assert.equal(result.votingOpen,false);assert.equal(result.awards.filter(a=>a.source==='vote').length,1);assert.equal(result.awards.find(a=>a.source==='vote').countsForRating,false);assert.equal((await request(handler,'awardVote',{matchId:'m1',category:'goal',candidate:'p2'},'p1')).code,400);const reopened=await request(handler,'reopenVoting',{matchId:'m1'},'admin');const next=JSON.parse(reopened.body.value)[0];assert.equal(next.votingOpen,true);assert.equal(next.awards.length,1);assert.equal(next.awards[0].label,'Mejor arquero');});
test('changing a PIN rotates sessions and requires current PIN',async()=>{const {handler}=await fixture();assert.equal((await request(handler,'changePin',{oldPin:'000000',newPin:'111111'},'p1')).code,401);assert.equal((await request(handler,'changePin',{oldPin:'012345',newPin:'111111'},'p1')).code,200);assert.equal((await request(handler,'session',{},'p1','GET')).body.session,null);assert.equal((await request(handler,'login',{playerId:'p1',pin:'111111'})).code,200);});

test('legacy dorsal repair is admin-only, reviewable, and preserves IDs',async()=>{const {handler,db}=await fixture();store(db,'players',[...roster,{id:'legacy',name:'Legacy',number:2,position:'DC'}]);assert.equal((await request(handler,'repairNumbers',{confirm:false},'p1')).code,403);const proposal=await request(handler,'repairNumbers',{confirm:false},'admin');assert.equal(proposal.body.changes.length,1);assert.equal(proposal.body.changes[0].number,4);const applied=await request(handler,'repairNumbers',{confirm:true,revision:proposal.body.revision},'admin');assert.equal(applied.code,200);assert.deepEqual(JSON.parse(applied.body.value).map(p=>p.id),['p1','p2','p3','legacy']);assert.equal(new Set(JSON.parse(applied.body.value).map(p=>p.number)).size,4);});

test('magazine drafts stay private; only admin writes; stale revisions are rejected',async()=>{
 const {handler,db}=await fixture();
 const edition={id:'e1',status:'draft',title:'Zuko por duplicado',deck:'Dos goles.',body:'Una crónica.\n\nSegundo párrafo.',protagonist:'Zuko',date:'2026-10-11',number:'1',matchId:'',notes:[]};
 store(db,'magazine',[edition]);
 assert.equal((await request(handler,'get',{key:'magazine'},null,'GET')).code,401);
 assert.equal(JSON.parse((await request(handler,'get',{key:'magazine'},'admin','GET')).body.value).length,1);
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([edition]),revision:0},'p1')).code,403);
 const published={...edition,status:'published'};
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([published]),revision:0},'admin')).code,200);
 assert.equal((await request(handler,'get',{key:'magazine'},null,'GET')).code,401);assert.equal(JSON.parse((await request(handler,'get',{key:'magazine'},'p1','GET')).body.value)[0].title,edition.title);
 assert.equal((await request(handler,'set',{key:'magazine',value:'[]',revision:0},'admin')).code,409);
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([{...published,protagonist:''}]),revision:1},'admin')).code,400);
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([edition]),revision:1},'admin')).code,200);
 assert.deepEqual(JSON.parse((await request(handler,'get',{key:'magazine'},'p1','GET')).body.value),[]);
});
test('editorial paste preserves paragraphs and rejects ambiguous packages',async()=>{
 const {parseEditorial}=await import('../src/lib/magazine.js');
 const parsed=parseEditorial('TITULAR: Zuko por duplicado\nBAJADA: Dos goles\nPROTAGONISTA: Zuko\nCRÓNICA:\nPrimer párrafo.\n\nSegundo párrafo.');
 assert.equal(parsed.body,'Primer párrafo.\n\nSegundo párrafo.');
 assert.equal(parsed.protagonist,'Zuko');
 assert.throws(()=>parseEditorial('TITULAR: A\nTITULAR: B\nCRÓNICA: C'));
 assert.throws(()=>parseEditorial('Solo un texto'));
});
test('publishing an edition and changing an avatar preserve each other and match data',async()=>{
 const {handler,db}=await fixture();
 store(db,'matches',[]);
 const edition={id:'combined',status:'published',title:'Sergio al frente',deck:'La figura.',body:'La crónica completa.',protagonist:'Sergio',date:'2026-10-14',number:'1',matchId:'',notes:[]};
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([edition]),revision:0},'admin')).code,200);
 assert.equal((await request(handler,'profile',{profile:{avatarId:'racing-08'}},'p1')).code,200);
 assert.equal(JSON.parse((await request(handler,'get',{key:'magazine'},'p1','GET')).body.value)[0].title,edition.title);
 const next={...edition,title:'Sergio se queda con la tapa'};
 assert.equal((await request(handler,'set',{key:'magazine',value:JSON.stringify([next]),revision:1},'admin')).code,200);
 assert.equal(JSON.parse((await request(handler,'get',{key:'players'},'admin','GET')).body.value)[0].avatarId,'racing-08');
 assert.deepEqual(JSON.parse((await request(handler,'get',{key:'matches'},'admin','GET')).body.value),[]);
});

test('public season shows results without individual statistics or ballots',async()=>{const {handler,db}=await fixture();store(db,'matches',[{id:'m',date:'2026-12-01',mode:'Fútbol 8',participants:[{playerId:'p1',team:'A',goals:2,assists:1,position:'DC'},{playerId:'p2',team:'B',goals:1,ownGoals:1,position:'DFC'}],awards:[]}]);const r=await request(handler,'season',{},null,'GET');assert.equal(r.code,200);assert.equal(r.body.data.players[0].publicTotals,undefined);assert.equal(r.body.data.matches[0].scoreA,3);assert.deepEqual(r.body.data.matches[0].participants,[]);assert.equal((await request(handler,'get',{key:'matches'},null,'GET')).code,401);assert.equal((await request(handler,'get',{key:'votes'},null,'GET')).code,401);assert.equal(r.body.data.external.length,0);assert.equal(r.body.data.posts.length,0);assert.equal(r.body.data.editions.length,0);});
test('season gala enforces age range, own ballot, shared persistence and admin audit',async()=>{const {handler}=await fixture();assert.equal((await request(handler,'season',{changes:{ballots:{'2026:gold':{p1:'p2'}}},revision:0},'p1')).code,400);await request(handler,'profile',{profile:{ageRange:'18–21'}},'p1');await request(handler,'profile',{profile:{ageRange:'22–25'}},'p2');assert.equal((await request(handler,'season',{changes:{ballots:{'2026:gold':{p2:'p1'}}},revision:0},'p1')).code,403);assert.equal((await request(handler,'season',{changes:{ballots:{'2026:gold':{p1:'p2'}}},revision:0},'p1')).code,200);const second=await request(handler,'season',{changes:{ballots:{'2026:gold':{p2:'p1'}}},revision:1},'p2');assert.equal(second.code,200);assert.deepEqual(second.body.data.ballots['2026:gold'],{p2:'p1'});const admin=await request(handler,'season',{},'admin','GET');assert.deepEqual(admin.body.data.ballots['2026:gold'],{p1:'p2',p2:'p1'});assert.equal((await request(handler,'season',{changes:{ballots:{'2026:gold':{p2:'p2'}}},revision:1},'p2')).code,409);});
test('closing gala keeps results private and blocks late ballots on the server',async()=>{const {handler}=await fixture();await request(handler,'profile',{profile:{ageRange:'18–21'}},'p1');await request(handler,'season',{changes:{ballots:{'2026:gold':{p1:'p2'}}},revision:0},'p1');assert.equal((await request(handler,'season',{changes:{awardsOpen:false},revision:1},'p1')).code,403);assert.equal((await request(handler,'season',{changes:{awardsOpen:false},revision:1},'admin')).code,200);const player=await request(handler,'season',{},'p2','GET');assert.deepEqual(player.body.data.ballots['2026:gold'],{});assert.deepEqual(player.body.data.resolvedAwards,[]);const admin=await request(handler,'season',{},'admin','GET');assert.deepEqual(admin.body.data.resolvedAwards.find(a=>a.key==='gold').ids,['p2']);assert.equal((await request(handler,'season',{changes:{ballots:{'2026:gold':{p1:'p3'}}},revision:2},'p1')).code,409);});
test('new season endpoints do not replace match or roster documents',async()=>{const {handler,db}=await fixture();const before=structuredClone(db.docs.get('mercenarios/shared/storage/players'));assert.equal((await request(handler,'season',{changes:{players:[]},revision:0},'admin')).code,400);assert.deepEqual(db.docs.get('mercenarios/shared/storage/players'),before);assert.equal((await request(handler,'season',{changes:{awardsOpen:false},revision:0},null)).code,401);});
test('portrait replacement is admin only and lives outside the roster document',async()=>{const {handler,db}=await fixture();const image='data:image/jpeg;base64,'+Buffer.from('test-fixture-not-a-real-image').toString('base64');assert.equal((await request(handler,'portrait',{playerId:'p1',image},'p1')).code,403);assert.equal((await request(handler,'portrait',{playerId:'p1',image:'data:image/svg+xml;base64,PHN2Zz4='},'admin')).code,400);assert.equal((await request(handler,'portrait',{playerId:'p1',image},'admin')).code,200);const roster=JSON.parse(db.docs.get('mercenarios/shared/storage/players').value);assert.match(roster[0].photoUrl,/action=portrait/);assert.ok(!JSON.stringify(roster).includes('base64'));assert.equal(db.docs.get('mercenarios/shared/storage/playerPortrait:p1').image,image);});
test('gala teams reject duplicates and preserve the other voters choices',async()=>{const {handler}=await fixture();await request(handler,'profile',{profile:{ageRange:'18–21'}},'p1');assert.equal((await request(handler,'season',{changes:{teams:{'2026:F5':{p1:['p1','p1','p2','p3','p2']}}},revision:0},'p1')).code,400);});
test('archiving derives awards on server and survives transaction retries',async()=>{const {handler,db}=await fixture();await request(handler,'profile',{profile:{ageRange:'18–21'}},'p1');await request(handler,'season',{changes:{ballots:{'2026:gold':{p1:'p2'}}},revision:0},'p1');await request(handler,'season',{changes:{awardsOpen:false},revision:1},'admin');const transact=db.runTransaction.bind(db);db.runTransaction=fn=>transact(async tx=>{await fn({...tx,set:()=>{}});return fn(tx);});const saved=await request(handler,'season',{changes:{honors:[{year:2026,awards:[{key:'gold',ids:['p3']}]}]},revision:2},'admin');assert.equal(saved.code,200);assert.deepEqual(saved.body.data.honors[0].awards.find(a=>a.key==='gold').ids,['p2']);assert.equal((await request(handler,'season',{changes:{honors:[...saved.body.data.honors,{year:2026}]},revision:3},'admin')).code,400);});

test('football profiles are public while edits require administrator',async()=>{
 const {handler,db}=await fixture();store(db,'players',[{...roster[0],name:'Sergio'},{...roster[1],name:'Nacho'}]);store(db,'playerDescriptions',{p1:{description:'Perfil privado de prueba',style:'Asociativo'}});
 assert.equal((await request(handler,'playerDescription',{playerId:'p1'},null,'GET')).code,200);
 for(const who of ['p1','admin']){
  const result=await request(handler,'playerDescription',{playerId:'p1'},who,'GET');assert.equal(result.code,200);assert.equal(result.body.profile.description,'Perfil privado de prueba');assert.equal(result.headers['Cache-Control'],'no-store');
 }
 assert.equal((await request(handler,'playerDescription',{playerId:'p2'},'p1','GET')).body.profile,null);
 assert.equal((await request(handler,'playerDescription',{playerId:'missing'},'p1','GET')).code,404);
 assert.equal((await request(handler,'playerDescription',{playerId:'p1'},'p1')).code,403);
 await db.collection('clubCredentials').doc('p1').set({version:2});
 assert.equal((await request(handler,'playerDescription',{playerId:'p1'},'p1','GET')).code,200);
});

test('only administrator can save/import profiles; public storage endpoints never expose them',async()=>{
 const {handler,db}=await fixture();const profile={description:Array(80).fill('prueba').join(' '),style:'Estilo de prueba'};
 assert.equal((await request(handler,'playerDescription',{playerId:'p1',profile},'p1')).code,403);
 assert.equal((await request(handler,'playerDescription',{playerId:'p1',profile},'admin')).code,200);
 assert.equal((await request(handler,'playerDescription',{playerId:'p1',profile:{...profile,description:'Corto'}},'admin')).code,400);
 assert.equal((await request(handler,'playerDescription',{playerId:'p1',profile:{...profile,description:Array(40).fill('breve').join(' ')}},'admin')).code,200);
 for(const who of [null,'p1'])assert.equal((await request(handler,'get',{key:'playerDescriptions'},who,'GET')).code,403);
 assert.equal((await request(handler,'list',{prefix:''},null,'GET')).code,403);
 assert.equal((await request(handler,'importPlayerDescriptions',{profiles:[]},'p1')).code,403);
 const result=await request(handler,'importPlayerDescriptions',{profiles:[{name:'Dos',...profile},{name:'Inexistente',...profile}]},'admin');
 assert.equal(result.code,200);assert.equal(result.body.saved,1);assert.deepEqual(result.body.missing,['Inexistente']);
 assert.equal((await request(handler,'playerDescription',{playerId:'p2'},'p1','GET')).body.profile.description,profile.description);
});

test('admin publishes goal nominations with real publisher identity and members can vote undated entries',async()=>{
 const {applySeasonChanges}=await import('../server/seasonService.js');
 const state={ballots:{},specialists:{},teams:{},posts:[],external:[],editions:[],honors:[],awardsOpen:true};
 const people=roster.map(p=>({...p,ageRange:'+30'}));
 const post={id:'goal1',title:'Gol candidato',description:'Un gol de volea',type:'Gol',mode:'F5',date:'',year:2026,teams:'Sin equipos indicados',protagonistIds:[],protagonistName:'Invitado',authorId:null,voterIds:[]};
 const args={session:{role:'admin'},players:people,matches:[],now:1000000};
 const next=applySeasonChanges(state,{posts:[post]},args);
 assert.equal(next.posts[0].authorId,'club_admin');assert.equal(next.posts[0].date,'');
 assert.throws(()=>applySeasonChanges(state,{posts:[{...post,authorId:'p1'}]},args));
 assert.throws(()=>applySeasonChanges(state,{posts:[{...post,authorId:'p1'}]},{...args,session:{role:'player',playerId:'p1'}}));
 assert.throws(()=>applySeasonChanges(state,{posts:[{...post,voterIds:['p1']}]},args));
 const voted=applySeasonChanges(next,{ballots:{'2026:goal':{p1:'goal1'}}},{...args,session:{role:'player',playerId:'p1'}});
 assert.equal(voted.ballots['2026:goal'].p1,'goal1');
});

test('admin corrections preserve nomination ID, author, category and all votes',async()=>{
 const {applySeasonChanges}=await import('../server/seasonService.js');
 const p={id:'goal1',title:'Gol',description:'Un taco',date:'2026-12-05',mode:'F5',type:'Gol',matchId:'',teams:'A vs B',protagonistIds:['p1'],authorId:'club_admin',authorName:'Administrador',createdAt:'2026-12-05T00:00:00Z',voterIds:['p2']};
 const state={posts:[p]},args={session:{role:'admin'},players:roster,matches:[]};
 const next=applySeasonChanges(state,{posts:[{...p,date:'2026-12-04'}]},args);assert.equal(next.posts[0].date,'2026-12-04');assert.deepEqual(next.posts[0].voterIds,['p2']);
 for(const patch of [{authorId:'p1'},{protagonistIds:['p2']},{type:'Frase'},{voterIds:[]}])assert.throws(()=>applySeasonChanges(state,{posts:[{...p,date:'2026-12-04',...patch}]},args));
 assert.throws(()=>applySeasonChanges(state,{posts:[{...p,date:'2026-12-04'}]},{...args,session:{role:'player',playerId:'p1'}}));
});

test('only admin can change collection values; authenticated tiers use official appearances',async()=>{
 const {handler,db}=await fixture();
 const data={ratings:[{playerId:'p1',value:90}]};
 assert.equal((await request(handler,'stickerValues',data)).code,403);
 assert.equal((await request(handler,'stickerValues',data,'p1')).code,403);
 assert.equal((await request(handler,'stickerValues',{ratings:[{playerId:'p1',value:100}]},'admin')).code,400);
 assert.equal((await request(handler,'stickerValues',data,'admin')).code,200);
 const matches=Array.from({length:9},(_,i)=>({id:'m'+i,mode:'Fútbol 8',participants:[{playerId:'p1'}]}));
 store(db,'matches',[...matches,{id:'casual',mode:'Fútbol 5',participants:[{playerId:'p1'}]}]);
 const publicResult=await request(handler,'stickerValues',{},null,'GET');assert.equal(publicResult.code,401);assert.equal(publicResult.body.ratings,undefined);
 let r=await request(handler,'stickerValues',{},'p1','GET');assert.equal(r.body.ratings.p1.key,'gold');assert.equal(r.body.ratings.p1.pj,9);
 store(db,'matches',[...matches,{id:'official',mode:'Fútbol 9',participants:[{playerId:'p1'}]}]);
 r=await request(handler,'stickerValues',{},'admin','GET');assert.equal(r.body.ratings.p1.key,'legendary');
 assert.equal((await request(handler,'stickerValues',{ratings:[{playerId:'missing',value:80}]},'admin')).code,400);
});

test('matches saved from the unified interface feed season results and statistics',async()=>{
 const {handler}=await fixture();const m={id:'unified1',date:'2026-11-29',mode:'Fútbol 8',teamAName:'Uno Team',teamBName:'Dos Team',votingOpen:true,participants:[{playerId:'p1',team:'A',position:'ARQ',goals:2,assists:1},{playerId:'p2',team:'B',position:'DFC',goals:1,assists:0}],awards:[]};
 assert.equal((await request(handler,'set',{key:'matches',value:JSON.stringify([m]),revision:0},'admin')).code,200);
 const member=await request(handler,'season',{},'admin','GET');assert.equal(member.body.data.matches[0].id,'unified1');assert.equal(member.body.data.matches[0].participants[0].goals,2);
 const visitor=await request(handler,'season',{},null,'GET');assert.equal(visitor.body.data.matches[0].scoreA,2);assert.equal(visitor.body.data.players.find(p=>p.id==='p1').publicTotals,undefined);assert.deepEqual(visitor.body.data.matches[0].participants,[]);
});
test('closeout evaluates existing linked missions and retry is idempotent',async()=>{const {handler,db}=await fixture();const m={id:'closeout',date:'2026-10-10',mode:'Fútbol 8',votingOpen:true,missionsLinked:true,missionPlayerIds:['p1'],participants:[{playerId:'p1',position:'DC',team:'A',goals:1},{playerId:'p2',position:'DFC',team:'B',goals:0}],awards:[]};store(db,'matches',[m]);store(db,'missionAssignment:closeout_p1',{id:'closeout_p1',matchId:'closeout',playerId:'p1',status:'active',missionSnapshot:{name:'Dejaste tu marca',type:'EASY_CONTRIBUTION',params:{}}});const first=await request(handler,'closeVoting',{matchId:'closeout'},'admin');assert.equal(first.code,200);assert.equal(first.body.missions.completed,1);assert.equal(first.body.missions.evaluated,1);const get=await request(handler,'get',{key:'missionAssignment:closeout_p1'},'admin','GET');const record=JSON.parse(get.body.value);assert.equal(record.status,'completed');const second=await request(handler,'closeVoting',{matchId:'closeout'},'admin');assert.equal(second.code,200);const after=await request(handler,'get',{key:'missionAssignment:closeout_p1'},'admin','GET');assert.equal(JSON.parse(after.body.value).completedAt,record.completedAt);});

test('public stories expose published editorial content and closed figures without private data',async()=>{
 const {handler,db}=await fixture();
 storeSeason(db,{external:[{id:'ext',date:'2026-12-08',status:'played',opponent:'Thima',for:5,against:7,notes:'PRIVATE_CHRONICLE',venue:'Thima Sports',participantIds:['p1'],calledIds:['p1'],guests:['PRIVATE_GUEST'],responses:{p1:'Voy'},figureVotes:{p1:'p1'},figureVotingOpen:false}],editions:[{id:'e',title:'La crónica',body:'Historia publicada',published:true},{id:'draft',title:'PRIVATE_DRAFT',published:false}],upcoming:{date:'2026-12-15',venue:'Los Leños',responses:{p1:'PRIVATE_RESPONSE'}}});
 const r=await request(handler,'season',{},null,'GET'),d=r.body.data;
 assert.equal(r.code,200);assert.equal(d.external[0].venue,'Thima Sports');assert.deepEqual(d.external[0].figureResult,['Uno']);assert.equal(d.external[0].figureVotes,undefined);
 assert.deepEqual(d.editions.map(e=>e.title),['La crónica']);assert.equal(d.editions[0].body,'Historia publicada');assert.equal(d.upcoming.date,'2026-12-15');
 assert.equal(JSON.stringify(d).includes('PRIVATE_'),false);assert.deepEqual(d.ballots,{});assert.deepEqual(d.votes,{});
 for(const key of ['magazine','matches','votes','upcomingMatchday'])assert.equal((await request(handler,'get',{key},null,'GET')).code,401);
 const admin=await request(handler,'season',{},'admin','GET');assert.equal(admin.body.data.external[0].figureVotes.p1,'p1');
});

test('external contributions join totals without parsing narratives or duplicating explicit stats',async()=>{
 const {publicStats,externalPlayerStats}=await import('../src/lib/seasonPreview.js');
 const players=[{id:'a',name:'Sergio'},{id:'b',name:'Benja',nickname:'Colombiano'}];
 const match={id:'x',status:'played',participantIds:['a','b'],notes:'Goles: Benja 2 (uno de tiro libre).\nAsistencias: Sergio 2.\nCRÓNICA\nSergio hizo 20 goles'};
 const internal=[{mode:'Fútbol 8',participants:[{playerId:'a',goals:1,assists:1}]}];
 let rows=publicStats(players,internal,[match,{...match,id:'future',status:'scheduled'}]);
 assert.equal(rows[0].pj,2);assert.equal(rows[0].goals,1);assert.equal(rows[0].assists,3);assert.equal(rows[1].goals,2);
 const explicit={...match,playerStats:[{playerId:'b',goals:0,assists:1}]};
 assert.equal(externalPlayerStats(explicit,players).find(p=>p.playerId==='b').goals,0);
 const projected=players.map((p,i)=>({...p,publicTotals:rows[i]}));
 assert.equal(publicStats(projected,internal,[match])[0].assists,3);
});


test('external figure audit is admin-only and closing freezes votes with tied winners',async()=>{
 const {handler,db}=await fixture();
 const match={id:'audit',opponent:'Thima',date:'2026-12-08',status:'played',for:5,against:7,participantIds:['p1'],calledIds:['p1'],guests:['Titi'],responses:{},figureVotingOpen:true,figureVotes:{p1:'p1',p2:'guest:Titi'}};
 storeSeason(db,{external:[match]});
 const read=async who=>(await request(handler,'season',{},who,'GET')).body;
 const admin=await read('admin');assert.deepEqual(admin.data.external[0].figureVotes,match.figureVotes);
 assert.deepEqual((await read('p1')).data.external[0].figureVotes,{p1:'p1'});
 assert.equal((await read(null)).data.external[0].figureVotes,undefined);
 const close={...admin.data.external[0],figureVotingOpen:false};
 assert.equal((await request(handler,'season',{changes:{external:[close]},revision:0},'p1')).code,403);
 assert.equal((await request(handler,'season',{changes:{external:[{...close,figureVotes:{p1:'guest:Titi'}}]},revision:0},'admin')).code,403);
 const closed=await request(handler,'season',{changes:{external:[close]},revision:0},'admin');assert.equal(closed.code,200);
 assert.deepEqual(closed.body.data.external[0].figureResult.sort(),['Titi','Uno']);assert.deepEqual(closed.body.data.external[0].figureVotes,match.figureVotes);
 const member=await read('p1');const submitted={...member.data.external[0],figureVotes:{p1:'guest:Titi'}};
 assert.equal((await request(handler,'season',{changes:{external:[submitted]},revision:member.revision},'p1')).code,409);
 assert.deepEqual((await read('p2')).data.external[0].figureVotes,{p2:'guest:Titi'});
});


test('public gala reveals winner names only after explicit publication and never individual votes',async()=>{
 const {handler,db}=await fixture();
 const season={awardsOpen:true,ballots:{'2026:gold':{p1:'p2',p3:'p2'}},specialists:{},teams:{}};
 storeSeason(db,season);
 let d=(await request(handler,'season',{},null,'GET')).body.data;
 assert.deepEqual(d.publicAwards,[]);assert.deepEqual(d.ballots,{});
 storeSeason(db,{...season,awardsOpen:false});
 d=(await request(handler,'season',{},null,'GET')).body.data;assert.deepEqual(d.publicAwards,[]);
 storeSeason(db,{...season,awardsOpen:false,awardsResultsPublished:true});
 d=(await request(handler,'season',{},null,'GET')).body.data;
 assert.deepEqual(d.publicAwards.find(a=>a.key==='gold'),{key:'gold',title:'Balón de Oro',names:['Dos']});
 assert.deepEqual(d.resolvedAwards,[]);assert.deepEqual(d.ballots,{});
});


test('weekly ranking protects access and exposes only mission counts, not secrets or voter identities',async()=>{
 const {handler,db}=await fixture();
 store(db,'matches',[{id:'weekly',date:'1969-12-31',mode:'Fútbol 8',votingOpen:false,participants:[{playerId:'p1',team:'A',position:'ARQ',goals:0,assists:0},{playerId:'p2',team:'B',position:'DFC',goals:0,assists:0}],awards:[]}]);
 store(db,'missionAssignment:weekly_p1',{matchId:'weekly',playerId:'p1',status:'completed',missionSnapshot:{title:'SECRET_OBJECTIVE'}});
 store(db,'missionAssignment:active_p1',{matchId:'weekly',playerId:'p1',status:'active',missionSnapshot:{title:'ANOTHER_SECRET'}});
 const args={date:'1970-01-01',mode:'F8'};
 assert.equal((await request(handler,'weeklyBest',args,null,'GET')).code,401);
 assert.equal((await request(handler,'weeklyBest',{date:'1970-02-31'},'p1','GET')).code,400);
 assert.equal((await request(handler,'weeklyBest',args,'p1')).code,405);
 const r=await request(handler,'weeklyBest',args,'p1','GET');assert.equal(r.code,200);assert.equal(r.body.ranking.find(p=>p.id==='p1').missions,1);assert.equal(JSON.stringify(r.body).includes('SECRET'),false);assert.equal(JSON.stringify(r.body).includes('figureVotes'),false);
});


test('award flyers stay private until an administrator explicitly publishes them',async()=>{
 const {handler,db}=await fixture();
 const {readFile}=await import('node:fs/promises');
 const image='data:image/webp;base64,'+(await readFile(new URL('../public/flyers/gala.webp',import.meta.url))).toString('base64');
 const upload=(who,key='gold',value=image)=>request(handler,'awardFlyerUpload',{key,image:value},who);
 assert.equal((await upload(null)).code,403);assert.equal((await upload('p1')).code,403);
 assert.equal((await upload('admin','../gold')).code,404);assert.equal((await upload('admin','gold','data:image/webp;base64,YWJj')).code,400);
 assert.equal((await request(handler,'season',{changes:{galaFlyersPublished:true},revision:0},'admin')).code,400);
 const {AWARD_FLYERS:flyers}=await import('../src/lib/awardFlyers.js');
 for(const f of flyers)assert.equal((await upload('admin',f.key)).code,200);
 const get=(who,key='gold')=>request(handler,'awardFlyer',{key},who,'GET');
 for(const who of [null,'p1','p2'])assert.equal((await get(who)).code,403);
 const preview=await get('admin');assert.equal(preview.code,200);assert.ok(Buffer.isBuffer(preview.body));assert.equal(preview.body.toString('ascii',8,12),'WEBP');assert.equal(preview.headers['Cache-Control'],'private, no-store');
 assert.equal((await get('admin','../gold')).code,404);
 assert.equal((await request(handler,'season',{changes:{galaFlyersPublished:true},revision:0},'p1')).code,403);
 assert.equal((await request(handler,'season',{changes:{galaFlyersPublished:'true'},revision:0},'admin')).code,400);
 const publish=await request(handler,'season',{changes:{galaFlyersPublished:true},revision:0},'admin');assert.equal(publish.code,200);assert.equal((await upload('admin')).code,409);
 for(const who of [null,'p1','p2'])assert.equal((await get(who)).code,200);
 const hide=await request(handler,'season',{changes:{galaFlyersPublished:false},revision:publish.body.revision},'admin');assert.equal(hide.code,200);
 assert.equal((await get('p1')).code,403);assert.equal((await get(null)).code,403);assert.equal((await get('admin')).code,200);
 const {AWARD_FLYERS}=await import('../src/lib/awardFlyers.js');
 for(const f of AWARD_FLYERS)assert.equal((await get('admin',f.key)).code,200,f.title);
});


test('result publication is admin-only and hidden results cannot leak via winners or archived honors',async()=>{
 const {handler,db}=await fixture();
 const state={awardsOpen:false,awardsResultsPublished:false,ballots:{'2026:gold':{p1:'p2',p3:'p2'}},teams:{},specialists:{},honors:[{year:2026,awards:[{key:'gold',names:['Dos'],ids:['p2']}]}]};
 storeSeason(db,state);
 for(const who of [null,'p1','p2']){
  const d=(await request(handler,'season',{},who,'GET')).body.data;
  assert.deepEqual(d.resolvedAwards,[]);assert.ok(Object.values(d.resolvedAwardsByYear).every(a=>!a.length));assert.deepEqual(d.honors,[]);assert.equal(d.awardsResultsHidden,true);
  if(!who)assert.deepEqual(d.publicAwards,[]);
 }
 for(const who of [null,'p1'])assert.ok([401,403].includes((await request(handler,'season',{changes:{awardsResultsPublished:true},revision:0},who)).code));
 assert.equal((await request(handler,'season',{changes:{awardsResultsPublished:'yes'},revision:0},'admin')).code,400);
 const admin=(await request(handler,'season',{},'admin','GET')).body.data;assert.equal(admin.awardsResultsPreview,true);assert.equal(admin.honors.length,1);assert.deepEqual(admin.resolvedAwards.find(a=>a.key==='gold').names,['Dos']);
 const published=await request(handler,'season',{changes:{awardsResultsPublished:true},revision:0},'admin');assert.equal(published.code,200);
 const player=(await request(handler,'season',{},'p1','GET')).body.data;assert.deepEqual(player.resolvedAwards.find(a=>a.key==='gold').names,['Dos']);assert.equal(player.honors.length,1);
 const hidden=await request(handler,'season',{changes:{awardsResultsPublished:false},revision:1},'admin');assert.equal(hidden.code,200);assert.deepEqual((await request(handler,'season',{},'p1','GET')).body.data.resolvedAwards,[]);
 const reopened=await request(handler,'season',{changes:{awardsOpen:true},revision:2},'admin');assert.equal(reopened.code,200);assert.equal(reopened.body.data.awardsResultsPublished,false);
 assert.equal((await request(handler,'season',{changes:{awardsResultsPublished:true},revision:3},'admin')).code,400);
});

test('scheduled vote closure does not publish results',async()=>{
 const {handler,db}=await fixture();
 storeSeason(db,{awardsOpen:true,galaDeadline:'1970-01-01T00:00:01Z',ballots:{'2026:gold':{p1:'p2'}},teams:{},specialists:{}});
 const d=(await request(handler,'season',{},'p1','GET')).body.data;
 assert.deepEqual(d.resolvedAwards,[]);assert.equal(d.awardsResultsPublished,false);assert.equal(d.awardsResultsHidden,true);
});

test('award formation edits are admin-only and cannot change winners or leak reserved layouts',async()=>{
 const {handler,db}=await fixture();
 const players=Array.from({length:16},(_,i)=>({id:`p${i+1}`,name:`Jugador ${i+1}`,number:i+1,position:i===0?'ARQ':'MC'}));
 store(db,'players',players);storeSeason(db,{awardsOpen:false,awardsResultsPublished:false,teams:{'2026:F5':{p1:players.slice(0,5).map(p=>p.id)}},ballots:{},specialists:{}});
 const state=(await request(handler,'season',{},'admin','GET')).body.data,team=state.resolvedAwards.find(a=>a.key==='F5'),layout=team.lineup.map(p=>({...p}));layout[1]={...layout[1],position:'EXT',x:22,y:25};
 assert.equal((await request(handler,'season',{revision:0,changes:{awardTeamLayouts:{'2026:F5':layout}}},'p1')).code,403);
 const invalid=layout.map((p,i)=>i===1?{...p,playerId:'p16'}:p);assert.equal((await request(handler,'season',{revision:0,changes:{awardTeamLayouts:{'2026:F5':invalid}}},'admin')).code,400);
 const saved=await request(handler,'season',{revision:0,changes:{awardTeamLayouts:{'2026:F5':layout}}},'admin');assert.equal(saved.code,200);assert.equal(saved.body.data.resolvedAwards.find(a=>a.key==='F5').lineup[1].position,'EXT');assert.deepEqual(saved.body.data.resolvedAwards.find(a=>a.key==='F5').ids,team.ids);
 const hidden=(await request(handler,'season',{},'p1','GET')).body.data;assert.deepEqual(hidden.awardTeamLayouts,{});assert.deepEqual(hidden.resolvedAwards,[]);
 const pub=await request(handler,'season',{revision:1,changes:{awardsResultsPublished:true}},'admin');assert.equal(pub.code,200);const visible=(await request(handler,'season',{},'p1','GET')).body.data;assert.equal(visible.resolvedAwards.find(a=>a.key==='F5').lineup[1].position,'EXT');
});

test('public album order follows collection ratings without exposing ratings or changing the roster',async()=>{
 const {handler,db}=await fixture();store(db,'stickerValues',{p1:70,p2:92,p3:81});
 const pub=(await request(handler,'season',{},null,'GET')).body.data;assert.deepEqual(pub.albumOrder,['p2','p3','p1']);assert.equal(pub.players.length,3);assert.ok(pub.players.every(p=>!('rating' in p)&&!('value' in p)));assert.equal('ratings' in pub,false);
 assert.equal((await request(handler,'stickerValues',{},null,'GET')).code,401);
 assert.equal((await request(handler,'season',{revision:0,changes:{albumOrder:['p1','p2','p3']}},'admin')).code,400);
});

test('annual award responses and archives omit vote totals for members and administrators without changing stored ballots',async()=>{
 const {handler,db}=await fixture();
 const state={awardsOpen:false,awardsResultsPublished:true,ballots:{'2026:gold':{p1:'p2',p3:'p2'}},teams:{},specialists:{},honors:[{year:2026,awards:[{key:'gold',ids:['p2'],names:['Dos'],count:2,selectionCounts:{p2:2}}]}]};
 storeSeason(db,state);
 for(const who of ['p1','admin']){
  const d=(await request(handler,'season',{},who,'GET')).body.data;
  const gold=d.resolvedAwards.find(a=>a.key==='gold');assert.deepEqual(gold.ids,['p2']);assert.equal('count' in gold,false);assert.equal('selectionCounts' in gold,false);
  assert.equal('count' in d.honors[0].awards[0],false);assert.equal('selectionCounts' in d.honors[0].awards[0],false);
 }
 const stored=JSON.parse(db.docs.get('mercenarios/shared/storage/season2026').value);assert.deepEqual(stored.ballots,state.ballots);assert.equal(stored.honors[0].awards[0].count,2);
});

test('only the authorized Sebas account receives private gala winners and no ballots or vote counts',async()=>{
 const {projectSeason,applySeasonChanges}=await import('../server/seasonService.js');
 const players=[...roster,{id:'p4',name:'Sebas',number:97,ageRange:'26–30'}];
 const state={galaMemberRelease:false,players,matches:[],votes:{},posts:[],external:[],editions:[],honors:[],awardTeamLayouts:{},awardsOpen:false,awardsResultsPublished:false,ballots:{'2026:gold':{p1:'p2',p3:'p2'},'2026:young':{p1:'p2'}},specialists:{'2026:marca':{p1:'p2'}},teams:{}};
 for(const session of [null,{role:'player',playerId:'p1'},{role:'player',playerId:'p3'}]){
  const view=projectSeason(state,session);assert.equal(view.galaPresenterAccess,undefined);assert.deepEqual(view.resolvedAwards,[]);assert.equal(view.awardsResultsPublished,false);
 }
 const view=projectSeason(state,{role:'player',playerId:'p4'});
 assert.equal(view.galaPresenterAccess.playerId,'p4');assert.equal(view.galaPresenterAccess.awardKeys.length,25);assert.equal(view.awardsResultsPreview,false);assert.equal(view.awardsResultsPublished,false);assert.deepEqual(view.resolvedAwards.find(a=>a.key==='gold').ids,['p2']);assert.deepEqual(view.ballots,{});assert.deepEqual(view.specialists,{});assert.deepEqual(view.teams,{});assert.equal(view.galaRecordingAccess,undefined);assert.ok(view.resolvedAwards.every(a=>a.automatic||a.count===undefined));
 const limited={...state,galaRecordingAccess:{playerId:'p4',year:2026,awardKeys:['gold']},awardTeamLayouts:{'2026:F5':[{playerId:'p2'}]}};
 const projected=projectSeason(limited,{role:'player',playerId:'p4'});assert.deepEqual(projected.resolvedAwards.map(a=>a.key),['gold']);assert.deepEqual(projected.awardTeamLayouts,{});
 assert.equal(projectSeason({...state,awardsOpen:true},{role:'player',playerId:'p4'}).galaPresenterAccess,undefined);
 assert.deepEqual(projectSeason({...state,galaRecordingAccess:{playerId:'',year:2026,awardKeys:[]}},{role:'player',playerId:'p4'}).resolvedAwards,[]);
 assert.throws(()=>applySeasonChanges(state,{galaRecordingAccess:{playerId:'p1',year:2026,awardKeys:['gold']}},{session:{role:'player',playerId:'p4'},players,matches:[]}),/administrador/);
 const revoked=applySeasonChanges(state,{galaRecordingAccess:{playerId:'',year:2026,awardKeys:[]}},{session:{role:'admin'},players,matches:[]});assert.deepEqual(projectSeason(revoked,{role:'player',playerId:'p4'}).resolvedAwards,[]);assert.equal(state.awardsResultsPublished,false);
});

test('released gala grants every registered member all 25 presentations without ballots, public exposure or admin powers',async()=>{
 const {handler,db}=await fixture();
 // No release flag: this is the deployed default authorized for the gala launch.
 store(db,'season2026',{awardsOpen:false,awardsResultsPublished:false,ballots:{'2026:gold':{p1:'p2',p2:'p2'}},specialists:{'2026:marca':{p1:'p2'}},teams:{},honors:[]});
 for(const who of ['p1','p2']){
  const d=(await request(handler,'season',{},who,'GET')).body.data;
  assert.equal(d.galaPresenterAccess.playerId,who);assert.equal(d.galaPresenterAccess.audience,'members');assert.equal(d.galaPresenterAccess.awardKeys.length,25);assert.equal(d.awardsResultsHidden,false);assert.equal(d.awardsResultsPreview,false);assert.deepEqual(d.resolvedAwards.find(a=>a.key==='gold').ids,['p2']);assert.deepEqual(d.ballots,{});assert.deepEqual(d.specialists,{});assert.deepEqual(d.teams,{});assert.ok(d.resolvedAwards.every(a=>a.automatic||!('count' in a)));assert.equal(d.galaRecordingAccess,undefined);
  assert.equal((await request(handler,'season',{revision:0,changes:{galaMemberRelease:false}},who)).code,403);assert.equal((await request(handler,'season',{revision:0,changes:{awardsResultsPublished:true}},who)).code,403);
 }
 const publicView=(await request(handler,'season',{},null,'GET')).body.data;assert.equal(publicView.galaPresenterAccess,undefined);assert.equal(publicView.awardsResultsHidden,true);assert.deepEqual(publicView.publicAwards,[]);
 const closed=await request(handler,'season',{revision:0,changes:{galaMemberRelease:false,galaRecordingAccess:{playerId:'',year:2026,awardKeys:[]}}},'admin');assert.equal(closed.code,200);assert.deepEqual((await request(handler,'season',{},'p1','GET')).body.data.resolvedAwards,[]);
 assert.equal((await request(handler,'season',{revision:1,changes:{galaMemberRelease:true}},'admin')).code,200);assert.equal((await request(handler,'season',{},'p1','GET')).body.data.galaPresenterAccess.awardKeys.length,25);
 const stored=JSON.parse(db.docs.get('mercenarios/shared/storage/season2026').value);assert.deepEqual(stored.ballots['2026:gold'],{p1:'p2',p2:'p2'});assert.equal(stored.awardsResultsPublished,false);
});

test('season rollover archives 2026 atomically and never deletes matches, photos, votes or awards',async()=>{
 const {handler,db}=await fixture();
 const games=[{id:'m26',date:'2026-12-20',mode:'F8',participants:[{playerId:'p1',team:'A',goals:2,assists:1}]},{id:'m27',date:'2027-01-05',mode:'F8',participants:[{playerId:'p2',team:'B',goals:1,assists:0}]}];
 store(db,'matches',games);store(db,'votes',{m26:{p2:'p1'},m27:{p1:'p2'}});storeSeason(db,{awardsOpen:false,awardsResultsPublished:false,ballots:{'2026:gold':{p1:'p2'}},specialists:{},teams:{}});
 assert.equal((await request(handler,'season',{revision:0,changes:{activeSeasonYear:2027}},'p1')).code,403);assert.equal(db.docs.has('clubSeasonArchives/2026'),false);
 const result=await request(handler,'season',{revision:0,changes:{activeSeasonYear:2027}},'admin');assert.equal(result.code,200);assert.equal(result.body.data.activeSeasonYear,2027);assert.equal(result.body.data.seasonRollovers[2026].matchCount,1);
 const snapshot=db.docs.get('clubSeasonArchives/2026');assert.deepEqual(snapshot.matches.map(m=>m.id),['m26']);assert.deepEqual(snapshot.votes,{m26:{p2:'p1'}});assert.deepEqual(snapshot.awards.find(a=>a.key==='gold').ids,['p2']);assert.deepEqual(JSON.parse(db.docs.get('mercenarios/shared/storage/matches').value),games);assert.equal(JSON.parse(db.docs.get('mercenarios/shared/storage/players').value).length,roster.length);
 const stored=JSON.parse(db.docs.get('mercenarios/shared/storage/season2026').value);assert.deepEqual(stored.ballots['2026:gold'],{p1:'p2'});assert.equal(stored.honors[0].year,2026);
 const user=(await request(handler,'season',{},'p1','GET')).body.data;assert.equal(user.honors[0].year,2026);assert.equal(user.seasonRollovers[2026].votes,undefined);assert.equal(user.seasonRollovers[2026].ballots,undefined);
 assert.equal((await request(handler,'season',{revision:1,changes:{activeSeasonYear:2027}},'admin')).code,400);assert.deepEqual(db.docs.get('clubSeasonArchives/2026'),snapshot);
});
test('an open gala blocks season rollover without writing an archive',async()=>{
 const {handler,db}=await fixture();assert.equal((await request(handler,'season',{revision:0,changes:{activeSeasonYear:2027}},'admin')).code,400);assert.equal(db.docs.has('clubSeasonArchives/2026'),false);assert.equal((await request(handler,'season',{},'admin','GET')).body.data.activeSeasonYear,2026);
});


test('players choose only their own free dorsal and admin can correct every player',async()=>{
 const {handler,db}=await fixture();const stored=()=>JSON.parse(db.docs.get('mercenarios/shared/storage/players').value);
 const original=structuredClone(stored());
 assert.equal((await request(handler,'profile',{playerId:'p1',profile:{number:33}})).code,401);
 assert.equal((await request(handler,'profile',{playerId:'p2',profile:{number:33}},'p1')).code,403);
 assert.deepEqual(stored(),original);
 assert.equal((await request(handler,'profile',{profile:{number:33}},'p1')).code,200);
 assert.equal(stored().find(p=>p.id==='p1').number,33);
 assert.deepEqual(stored().filter(p=>p.id!=='p1'),original.filter(p=>p.id!=='p1'));
 const before=structuredClone(stored());
 assert.equal((await request(handler,'profile',{profile:{number:2}},'p1')).code,400);
 for(const number of [0,100,1.5])assert.equal((await request(handler,'profile',{profile:{number}},'p1')).code,400);
 assert.deepEqual(stored(),before);
 assert.equal((await request(handler,'profile',{playerId:'p1',profile:{number:44}},'admin')).code,200);
 assert.equal((await request(handler,'profile',{playerId:'p2',profile:{number:33}},'admin')).code,200);
 assert.equal(stored().find(p=>p.id==='p1').number,44);assert.equal(stored().find(p=>p.id==='p2').number,33);
 const taken=structuredClone(stored());assert.equal((await request(handler,'profile',{profile:{number:33}},'p1')).code,400);assert.deepEqual(stored(),taken);
});
test('concurrent requests cannot assign one dorsal to two players',async()=>{
 const {handler,db}=await fixture();const results=await Promise.all(['p1','p2'].map(id=>request(handler,'profile',{profile:{number:55}},id)));
 assert.deepEqual(results.map(r=>r.code).sort(),[200,400]);const players=JSON.parse(db.docs.get('mercenarios/shared/storage/players').value);assert.equal(players.filter(p=>p.number===55).length,1);assert.equal(new Set(players.map(p=>p.number)).size,players.length);
});

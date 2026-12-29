import test from 'node:test';
import assert from 'node:assert/strict';
import {recordSeason,inSeason} from '../src/lib/seasonIdentity.js';
import {seasonView,playerSeasonTotals,seasonArchive} from '../src/lib/seasons.js';
import {yearSummary} from '../src/lib/yearEnd.js';
import {projectSeason} from '../server/seasonService.js';
const player={id:'p',name:'Jugador',position:'DC'};
const match={id:'opening-2027',date:'2026-12-28',seasonYear:2027,mode:'Fútbol 8',teamAName:'Gabi Team',teamBName:'Benja Team',participants:[{playerId:'p',team:'A',position:'DC',goals:5,assists:0}],awards:[]};
const data={players:[player],matches:[match],external:[],posts:[],editions:[],votes:{},ballots:{},teams:{},specialists:{},honors:[]};
test('a December opening match belongs exclusively to its assigned season and keeps its date',()=>{
 assert.equal(inSeason(match,2027),true);assert.equal(inSeason(match,2026),false);
 assert.equal(seasonView(data,2027).matches[0].date,'2026-12-28');
 assert.equal(seasonView(data,2026).matches.length,0);
 assert.equal(yearSummary(data,2027).goals,5);assert.equal(yearSummary(data,2026).goals,0);
 assert.deepEqual(playerSeasonTotals(data,'p'),[{year:2026,pj:0,goals:0,assists:0},{year:2027,pj:1,goals:5,assists:0}]);
 assert.equal(seasonArchive(data,2026).matches.length,0);
});
test('existing records without a season retain their calendar year',()=>{
 assert.equal(recordSeason({date:'2026-12-21'}),2026);
 assert.equal(recordSeason({date:'',year:2026}),2026);
 assert.equal(recordSeason({...match,seasonYear:'invalid'}),2026);
});
test('public responses preserve assigned seasons and published diary links',()=>{
 const edition={id:'edition',date:match.date,seasonYear:2027,title:'Crónica',body:'Partidazo',published:true,matchId:match.id};
 const publicData=projectSeason({...data,editions:[edition]},null);
 assert.equal(publicData.matches[0].seasonYear,2027);
 assert.equal(seasonView(publicData,2027).matches.length,1);
 assert.equal(seasonView(publicData,2027).editions[0].matchId,match.id);
 assert.equal(seasonView(publicData,2026).editions.length,0);
});

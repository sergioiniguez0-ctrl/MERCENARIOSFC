import test from 'node:test';
import assert from 'node:assert/strict';
import {createClubHandler} from '../server/clubHandler.js';
import {signSession} from '../server/security.js';
import {videoBucketResolver} from '../server/videoBucket.js';
const env={CLUB_SESSION_SECRET:'test-video-secret-which-is-more-than-32-characters',NODE_ENV:'production'};
class Db{
 constructor(){this.rows=new Map();}
 collection(path){const db=this;return {doc(id){return {path:path+'/'+id,collection(n){return db.collection(path+'/'+id+'/'+n);},async get(){const d=db.rows.get(path+'/'+id);return {exists:!!d,data:()=>structuredClone(d)};},async set(d){db.rows.set(path+'/'+id,structuredClone(d));},async delete(){db.rows.delete(path+'/'+id);}};},where(k,op,v){return {limit(){return {async get(){return {docs:[...db.rows].filter(([p,d])=>p.startsWith(path+'/')&&d[k]===v).map(([,d])=>({data:()=>structuredClone(d)}))};}};}};}};}
}
function fixture({configured=true}={}){
 const db=new Db(),files=new Map(),calls=[];
 const bucket={name:'test.firebasestorage.app',file(path,options={}){return {async createResumableUpload(config){calls.push({path,options,config});return ['https://storage.googleapis.com/upload/test-session'];},async getMetadata(){if(!files.has(path))throw Object.assign(new Error('Missing file'),{code:404});return [files.get(path).meta];},async download(){return [files.get(path).bytes];},async delete(){files.delete(path);},async getSignedUrl(){calls.push({signed:path,options});return ['https://storage.googleapis.com/test.mp4?signature=temporary'];}};}};
 const handler=createClubHandler({db,env,now:()=>1000000,...(configured?{getVideoBucket:async()=>bucket}:{})});
 const request=async(action,data={},who='admin',method='POST')=>{
  const token=who?signSession(who==='admin'?{role:'admin'}:{role:'player',playerId:who,version:1},env.CLUB_SESSION_SECRET,1000000):'';
  const req={method,headers:{host:'club.test',origin:'https://club.test','content-type':'application/json',cookie:token?'club_session='+token:''},body:{action,...data},query:{action,...data}};
  const res={code:200,setHeader(){},status(n){this.code=n;return this;},json(data){this.body=data;return this;}};await handler(req,res);return res;
 };
 const uploaded=(id,{size=100,contentType='video/mp4',header='ftypisom'}={})=>{const d=db.rows.get('clubVideos/'+id),bytes=Buffer.alloc(64);bytes.write(header,4,'ascii');files.set(d.path,{meta:{size:String(size),contentType,generation:'42'},bytes});};
 db.rows.set('clubCredentials/p1',{version:1});
 return {db,files,calls,request,uploaded};
}
const details={title:'Gol de taco',size:100,type:'video/mp4'};
test('video APIs require a current PIN session; only admin can create/delete/finalize',async()=>{
 const f=fixture();
 for(const action of ['videoList','videoPlay','videoStatus'])assert.equal((await f.request(action,{},null,'GET')).code,401);
 for(const action of ['videoStart','videoFinish','videoDelete'])assert.equal((await f.request(action,details,'p1')).code,403);
 assert.equal((await f.request('videoStatus',{},'p1','GET')).code,403);
 f.db.rows.set('clubCredentials/p1',{version:2});assert.equal((await f.request('videoList',{},'p1','GET')).code,401);
});
test('start enforces 100 MB, MP4, title, method, origin and existing match before creating a session',async()=>{
 const f=fixture();
 for(const d of [{...details,size:100000001},{...details,size:-2},{...details,size:2.5},{...details,type:'text/html'},{...details,title:''},{...details,matchId:'external:missing'}])assert.equal((await f.request('videoStart',d)).code,400);
 assert.equal(f.calls.length,0);
 assert.equal((await f.request('videoStart',details,'admin','GET')).code,405);
 const r=await f.request('videoStart',details);assert.equal(r.code,200);assert.match(r.body.uploadUrl,/storage.googleapis.com/);
 assert.equal(f.calls[0].options.generation,0);assert.equal(f.calls[0].config.metadata.contentLength,100);assert.equal(f.calls[0].config.origin,'https://club.test');
 assert.equal((await f.request('videoList',{},'p1','GET')).body.videos.length,0);
 assert.equal((await f.request('videoPlay',{id:r.body.id},'p1','GET')).code,404);
});
test('only validated uploads publish; playback pins generation and does not expose session or object paths in list',async()=>{
 const f=fixture(),start=await f.request('videoStart',details);f.uploaded(start.body.id);
 assert.equal((await f.request('videoFinish',{id:start.body.id})).code,200);
 assert.equal((await f.request('videoFinish',{id:start.body.id})).code,200);
 const list=(await f.request('videoList',{},'p1','GET')).body.videos;assert.equal(list[0].title,details.title);assert.equal(list[0].path,undefined);assert.equal(list[0].uploadUrl,undefined);
 const play=await f.request('videoPlay',{id:start.body.id},'p1','GET');assert.equal(play.code,200);assert.equal(f.calls.at(-1).options.generation,'42');
 assert.equal((await f.request('videoDelete',{id:start.body.id})).code,200);assert.equal(f.files.size,0);assert.equal((await f.request('videoList',{},'p1','GET')).body.videos.length,0);
});
test('finalization rejects size mismatch, spoofed MIME and non-MP4 bytes and removes invalid uploads',async()=>{
 for(const options of [{size:101},{size:100000001},{contentType:'text/html'},{header:'ftypavif'},{header:'notmp4xx'}]){
  const f=fixture(),start=await f.request('videoStart',details);f.uploaded(start.body.id,options);
  assert.equal((await f.request('videoFinish',{id:start.body.id})).code,400);
  assert.equal(f.files.size,0);assert.equal((await f.request('videoList',{},'p1','GET')).body.videos.length,0);
 }
});
test('missing storage is a clear admin setup state, never an upload success',async()=>{
 const f=fixture({configured:false});const r=await f.request('videoStatus',{},'admin','GET');assert.equal(r.body.ready,false);assert.equal(r.body.maxBytes,100000000);assert.equal((await f.request('videoStart',details)).code,503);
});
test('bucket resolver uses only existing buckets and supports both Firebase default names',async()=>{
 const tried=[];const storage={bucket(name){tried.push(name);return {name,async getMetadata(){if(name.endsWith('firebasestorage.app'))throw {code:404};return [{}];}};}};
 const resolve=videoBucketResolver(storage,'club');assert.equal((await resolve()).name,'club.appspot.com');await resolve();assert.deepEqual(tried,['club.firebasestorage.app','club.appspot.com']);
});

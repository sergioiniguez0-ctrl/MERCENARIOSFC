import test from 'node:test';
import assert from 'node:assert/strict';
import {createVideoHandler,validateClip} from '../server/videoService.js';
import {signSession} from '../server/security.js';
const env={CLUB_SESSION_SECRET:'x'.repeat(40),CLUB_ORIGIN:'https://club.example'};
const valid={title:'Golazo',description:'De tiro libre',type:'video/mp4',size:100,duration:30};
function setup(role='admin',bucket=null){
 const rows=new Map();const doc=id=>({get:async()=>({exists:rows.has(id),data:()=>rows.get(id)}),set:async v=>rows.set(id,v),update:async v=>rows.set(id,{...rows.get(id),...v})});
 const db={collection:()=>({doc,where:()=>({limit:()=>({get:async()=>({docs:[]})})})}),runTransaction:async fn=>fn({get:r=>r.get(),set:(r,v)=>r.set(v)})};
 const handle=createVideoHandler({db,bucket,env});
 return {rows,call:async(action,body,method='POST',origin=env.CLUB_ORIGIN)=>{let result;const headers={};const res={setHeader:(k,v)=>headers[k]=v,status(n){this.statusCode=n;return this;},json(v){result=v;},end(){}};await handle({method,query:{action,...(typeof body==='string'?{id:body}:{})},body:typeof body==='string'?undefined:body,headers:{origin,cookie:role?'club_session='+signSession({role,playerId:'p',version:1},env.CLUB_SESSION_SECRET):''}},res);return {status:res.statusCode,result,headers};}};
}
test('clip metadata rejects incompatible, oversize and long files',()=>{assert.doesNotThrow(()=>validateClip(valid));for(const patch of [{type:'text/html'},{size:26*1024*1024},{duration:61},{duration:Infinity},{title:''}])assert.throws(()=>validateClip({...valid,...patch}));});
test('anonymous cannot list clips',async()=>assert.equal((await setup(null).call('list',null,'GET')).status,401));
test('disabled storage remains explicit',async()=>{const s=setup();assert.equal((await s.call('list',null,'GET')).result.enabled,false);assert.equal((await s.call('prepare',valid)).status,503);});
test('player cannot prepare and revoked sessions cannot read',async()=>{const s=setup('player',{});assert.equal((await s.call('prepare',valid)).status,401);s.rows.set('p',{version:1});assert.equal((await s.call('prepare',valid)).status,403);});
test('cross origin cannot obtain an upload policy',async()=>assert.equal((await setup('admin',{}).call('prepare',valid,'POST','https://evil.example')).status,403));
test('prepare, container validation, publication and generation pinned playback',async()=>{
 let header=Buffer.from('0000000066747970','hex'),options;const bucket={file:(path,o)=>({generateSignedPostPolicyV4:async()=>[{url:'https://storage.example',fields:{key:path}}],getMetadata:async()=>[{size:100,contentType:'video/mp4',generation:'7'}],download:async()=>[header],getSignedUrl:async()=>{options=o;return ['https://storage.example/signed'];}})};
 const s=setup('admin',bucket),prepared=await s.call('prepare',valid);assert.equal(prepared.status,200);const id=prepared.result.id;
 assert.equal((await s.call('play',id,'GET')).status,404);
 header=Buffer.alloc(8);assert.equal((await s.call('finish',{id})).status,400);
 header=Buffer.from('0000000066747970','hex');assert.equal((await s.call('finish',{id})).status,200);
 assert.equal((await s.call('play',id,'GET')).status,302);assert.equal(options.generation,'7');
});

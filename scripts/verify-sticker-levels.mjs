import test from 'node:test';
import assert from 'node:assert/strict';
import {stickerLevel,validateStickerValue} from '../src/lib/stickerLevels.js';
test('collection thresholds and ten official matches for legendary',()=>{
 for(const [value,pj,key] of [[70,30,'bronze'],[71,1,'silver'],[74,15,'silver'],[75,0,'gold'],[89,20,'gold'],[90,9,'gold'],[90,10,'legendary'],[99,10,'legendary']])assert.equal(stickerLevel(value,pj).key,key);
 assert.equal(stickerLevel(undefined).key,'pending');
 for(const invalid of [-1,100,80.1,'81',null,NaN])assert.throws(()=>validateStickerValue(invalid));
 assert.equal(validateStickerValue(81),81);
});

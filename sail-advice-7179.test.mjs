import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boats} from './core-7165.js';
import {loadReference,referenceSpeed} from './reference-714.js';
import {sailAdvice,sailAdviceText} from './sail-advice-7179.js';
assert.equal(sailAdvice({tws:10,twa:90},boats.class40).status,'unavailable');
await loadReference(fs.readFileSync(process.argv[2]));let n=0,zeros=0;
assert.equal(sailAdvice({},null).status,'unavailable');
for(const boat of Object.values(boats))for(const tws of [0,4,8,15,25,35,50])for(const twa of [0,10,25,35,60,90,120,160,180,-90]){
 const b={...boat,sail:'auto',simulationSpeed:1.2,speedFactor:1.1};
 const r=sailAdvice({tws,twa},b);const expected=b.sails.map(name=>({name,v:referenceSpeed(tws,Math.abs(twa),{...b,sail:name})*1.1*1.2})).sort((a,b)=>b.v-a.v);
 assert.deepEqual(r.rows,expected);assert.equal(r.status,expected[0].v>0?'sailing':'stopped');if(r.status==='stopped'){zeros++;assert.match(sailAdviceText({tws,twa},b),/^0 kn/);}else assert.deepEqual(r.best,expected[0]);n++;
}
console.log('PASS',n,'polar advice cases, valid zero cases:',zeros);

import assert from 'node:assert/strict';
import {zigzagWindows,challengeZigzags} from './zigzag-rejoin-71728.js';
import {boats} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),opts={boat,targets:[{}],steeringMode:'auto'};
function fixture(commands){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [h,mins,leg=0,mode='HDG',signed] of commands){
  t+=mins*M;path.push({time:t,lat:0,lon:0,total:0,mode,hdg:h,actualHdg:h,signed,leg});
 }
 return {path,commandAudit:{checked:true},partial:false};
}
const base=fixture([[268,153],[188,48],[324,31],[199,45],[312,24],[200,49],[312,24],[204,189],[194,179]]);
const w=zigzagWindows(base,opts);assert.equal(w.length,1);assert.equal(w[0].reversals,5);assert.equal(w[0].first,1);assert.equal(w[0].last,6);assert.equal(w[0].tasks[0].w.index,1);assert.equal(w[0].tasks[0].w.end,7);
assert.equal(zigzagWindows(fixture([[180,20],[300,20],[180,20]]),opts).length,0);
assert.equal(zigzagWindows(fixture([[180,130],[300,130],[180,130],[300,130]]),opts).length,0);
assert.equal(zigzagWindows(fixture([[180,20],[300,20],[180,20,1],[300,20,1]]),opts).length,0);
assert.equal(zigzagWindows(fixture([[180,20,0,'TWA',40],[300,20,0,'TWA',40],[180,20,0,'TWA',40],[300,20,0,'TWA',40]]),opts).length,0);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.strictEqual(await challengeZigzags(base,{...opts,boat:b}),base);assert.equal(zigzagWindows(base,{...opts,boat:b}).length,0);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{routeStrategy:'adaptive'}]]) assert.strictEqual(await challengeZigzags(r,{...opts,...o}),r);
console.log('PASS: correct full reversing window; no false detection for a normal tack pair, long tacks, distinct legs or TWA curvature. All skip guards passed.');

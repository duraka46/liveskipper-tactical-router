import assert from 'node:assert/strict';
import {splitWindows,challengeSplitHolds} from './split-holds-71744.js';
import {boats} from './core-71714.js';
const H=3600000,departure=1800000000000;
const start={lat:0,lon:0},target={type:'gate',a:{lat:-.1,lon:3},b:{lat:.1,lon:3}};
const o={start,departure,boat:{name:'VOR65'},targets:[target],routeStrategy:'endurance',steeringMode:'auto',maxTime:departure+100*H};
const base={path:[{...start,time:departure,total:0},{lat:0,lon:3,time:departure+8*H,total:180,leg:0,finished:true,mode:'HDG',hdg:90}],commandAudit:{checked:true},partial:false};
for(const boat of Object.values(boats))assert.equal(splitWindows(base,{...o,boat}).length,1,boat.name);
for(const options of [{...o,steeringMode:'twa'},{...o,tacticalOptimizer:false},{...o,targets:[{...start,type:'point'}]},{...o,routeStrategy:'adaptive'}]){
 assert.equal(await challengeSplitHolds(base,options,{solver:()=>{throw Error('must not run');}}),base);
}
const short={...base,path:[base.path[0],{...base.path[1],time:departure+3*H}]};
assert.equal(await challengeSplitHolds(short,o),short);
assert.equal(await challengeSplitHolds({...base,partial:true},o).then(r=>r.path),base.path);
const failed=await challengeSplitHolds(base,o,{solver:async()=>{throw Error('supplementary failure');}});
assert.equal(failed.path,base.path);assert.equal(failed.splitHolds.status,'retained');
const slow={...base,path:[base.path[0],{...base.path[1],time:departure+9*H}]};
const invalid={...base,path:[{...base.path[0],lat:1},base.path[1]]};
const r=await challengeSplitHolds(base,o,{solver:async()=>[slow,invalid]});
assert.equal(r.path,base.path);assert.equal(r.splitHolds.tested,2);assert.equal(r.splitHolds.status,'retained');assert.equal(r.splitHolds.savedMs,0);
let cancel=false;const stopped=await challengeSplitHolds(base,{...o,cancel:()=>cancel},{solver:async()=>{cancel=true;return [slow];}});
assert.equal(stopped,base);
console.log('PASS all-class eligibility, short/locked/partial/adaptive exclusion, failure, slow/invalid fallback and cancellation');

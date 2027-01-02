import assert from 'node:assert/strict';
import {corridorWindows,challengeCorridors} from './strategic-corridors-71743.js';
const H=3600000,departure=1800000000000;
const start={lat:0,lon:0},target={type:'gate',a:{lat:-.1,lon:3},b:{lat:.1,lon:3}};
const o={start,departure,boat:{name:'VOR65'},targets:[target],routeStrategy:'endurance',steeringMode:'auto',maxTime:departure+100*H};
const base={path:[{...start,time:departure,total:0},{lat:0,lon:3,time:departure+30*H,total:180,leg:0,finished:true,mode:'HDG',hdg:90}],commandAudit:{checked:true},partial:false};
assert.equal(corridorWindows(base,o).length,1);
for(const options of [{...o,boat:{name:'MOD70'}},{...o,boat:{name:'Naish Windsurf'}},{...o,steeringMode:'twa'},{...o,tacticalOptimizer:false}]){
 assert.equal(await challengeCorridors(base,options,{solver:()=>{throw Error('must not run');}}),base);
}
assert.equal(await challengeCorridors(base,{...o,routeStrategy:'adaptive'},{solver:()=>{throw Error('must not run');}}),base);
const short={...base,path:[base.path[0],{...base.path[1],time:departure+12*H}]};
assert.equal(await challengeCorridors(short,o),short);
const failed=await challengeCorridors(base,o,{solver:async()=>{throw Error('supplementary failure');}});
assert.equal(failed.path,base.path);assert.equal(failed.strategicCorridors.status,'retained');
const slow={...base,path:[base.path[0],{...base.path[1],time:departure+31*H}]};
const invalid={...base,path:[{...base.path[0],lat:1},base.path[1]]};
const r=await challengeCorridors(base,o,{solver:async()=>[slow,invalid]});
assert.equal(r.path,base.path);assert.equal(r.strategicCorridors.tested,2);assert.equal(r.strategicCorridors.status,'retained');assert.equal(r.strategicCorridors.savedMs,0);
let cancel=false;const stopped=await challengeCorridors(base,{...o,cancel:()=>cancel},{solver:async()=>{cancel=true;return [slow];}});
assert.equal(stopped,base);
console.log('PASS strategic corridor eligibility, failure, slow/invalid fallback, cancellation and Adaptive guard');

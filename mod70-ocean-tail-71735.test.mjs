import assert from 'node:assert/strict';
import {boats} from './core-71714.js';
import {oceanTailWindow,challengeOceanTail} from './mod70-ocean-tail-71735.js';
const H=3600000,departure=Date.UTC(2026,11,18,18),boat=Object.values(boats).find(b=>b.name==='MOD70');
const path=[{lat:47,lon:-5,time:departure,total:0,leg:0},{lat:43,lon:-10,time:departure+24*H,total:350,leg:0,finished:true},{lat:17,lon:-24,time:departure+100*H,total:2300,leg:1,finished:true}];
const base={path,partial:false,completedLegs:2,commandAudit:{checked:true}};
const opts={boat,departure,targets:[{type:'waypoint',lat:43,lon:-10},{type:'waypoint',lat:17,lon:-24}],maxTime:departure+168*H,steeringMode:'auto',wind:()=>{throw Error('must not sample wind in guard');}};
assert.deepEqual(oceanTailWindow(base,opts),{index:1,leg:1,end:2,virtual:false});
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){
 assert.equal(oceanTailWindow(base,{...opts,boat:b}),null);
 assert.strictEqual(await challengeOceanTail(base,{...opts,boat:b}),base);
}
for(const [b,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[{...base,completedLegs:1},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{targets:[opts.targets[1]]}],[{...base,path:[...path.slice(0,2),{...path[2],time:departure+25*H}]},{}],[{...base,path:[...path.slice(0,2),{...path[2],lat:40,lon:-10}]},{}]]){
 assert.equal(oceanTailWindow(b,{...opts,...o}),null);
 assert.strictEqual(await challengeOceanTail(b,{...opts,...o}),b);
}
assert.strictEqual(await challengeOceanTail(base,{...opts,routeStrategy:'adaptive'}),base);
const failed=await challengeOceanTail(base,{...opts,wind:()=>null});
assert.strictEqual(failed.path,base.path);assert.equal(failed.oceanTail.status,'retained');
console.log('PASS: independently re-open long multi-leg MOD70, other boats unchanged, guards, failed alternative retains incumbent');

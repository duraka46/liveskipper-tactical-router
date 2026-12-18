import assert from 'node:assert/strict';
import {continuityRecord,continuitySeeds,retainRecord,selectContinuity} from './mod70-continuity-71731.js';
import {stormWindows,challengeStorm} from './mod70-storm-71731.js';
import {boats} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),goal={type:'waypoint',lat:-5,lon:0},opts={boat,targets:[goal],start:{lat:-.02,lon:0},departure:day+2*M,wind:()=>null,steeringMode:'auto'};
function fixture({reverse=0,reverseMinutes=15,second=181,finished=false}={}){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [h,m,lat,leg,done] of [[180,60,-.1,0,false],[reverse,reverseMinutes,0,0,finished],[second,180,-1,0,false],[190,360,-3,0,false],[180,120,-5,0,true]]){
  t+=m*M;path.push({time:t,lat,lon:0,total:path.at(-1).total+Math.max(1,m/4),mode:'HDG',hdg:h,actualHdg:h,twa:54,bsp:10,leg,finished:done});
 }
 return {path,commandAudit:{checked:true},partial:false,completedLegs:1};
}
const base=fixture(),x=stormWindows(base,opts);assert.equal(x.length,1);assert.equal(x[0].kind,'backward-reversal');assert.equal(x[0].heading,180);assert.equal(x[0].w.end,5);assert.equal(x[0].w.virtual,false);
for(const c of [{reverse:100},{reverseMinutes:60},{second:260},{finished:true}]){const r=fixture(c);assert.equal(stormWindows(r,opts).length,0);assert.strictEqual(await challengeStorm(r,opts),r);}
const record=continuityRecord(base,[goal],boat);assert.ok(record);
const seeds=continuitySeeds(record,opts);assert.ok(seeds.length>0);for(const q of seeds){assert.equal(q.path[0].time,opts.departure);assert.equal(q.path[0].lat,opts.start.lat);assert.equal(q.path.at(-1).finished,true);}
assert.equal(continuitySeeds(record,{...opts,targets:[{...goal,lat:-6}]}).length,0);
assert.equal(continuitySeeds(record,{...opts,start:{lat:50,lon:0}}).length,0);
assert.equal(continuitySeeds(record,{...opts,departure:day+7*24*60*M}).length,0);
assert.equal(continuityRecord({...base,commandAudit:{checked:false}},[goal],boat),null);
assert.equal(retainRecord([record],record).length,1);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.strictEqual(await challengeStorm(base,{...opts,boat:b}),base);assert.strictEqual(await selectContinuity(base,{...opts,boat:b},{history:[record]}),base);assert.equal(continuityRecord(base,[goal],b),null);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{routeStrategy:'adaptive'}]]) assert.strictEqual(await challengeStorm(r,{...opts,...o}),r);
assert.strictEqual(await selectContinuity(base,{...opts,routeStrategy:'adaptive'},{history:[record]}),base);
console.log('PASS: reversal detected; nearby prior route rebase seeded; incompatible marks, distance, time, class, audit, strategy and cancellation guards pass.');

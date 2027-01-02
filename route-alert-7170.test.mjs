import assert from 'node:assert/strict';
import {boats,integrateCommand,distance,route} from './core-7165.js';
import {makeRouteReference} from './route-compare-7168.js';
import {estimatedContinuation,shouldCheck,shouldAlert,evaluateOpportunity,CHECK_INTERVAL,MIN_GAIN} from './route-alert-7170.js';
const departure=Date.UTC(2026,0,1),start={lat:40,lon:-10},maxTime=departure+12*3600000,boat={...boats.foilmax,sail:'auto'};
const wind=()=>({tws:25,twd:240}),targets=[{type:'gate',a:{lat:39,lon:-9.5},b:{lat:42,lon:-9.5}},{type:'gate',a:{lat:39,lon:-9},b:{lat:42,lon:-9}}];
const opts={start,departure,maxTime,boat,wind,targets,step:5,steeringMode:'auto',tacticalOptimizer:true};
let p={...start,time:departure,total:0},path=[p];
for(let leg=0;leg<targets.length;leg++){
 for(const [h,minutes] of (leg===0?[[25,30],[95,180]]:[[95,180]])){
  const z=integrateCommand(p,{mode:'HDG',h},minutes,wind,boat,null,targets[leg],true);
  assert.ok(z?.samples?.length);
  path.push(...z.samples.map((s,i)=>({...s,leg,finished:z.finish&&i===z.samples.length-1,gateCrossed:z.finish&&i===z.samples.length-1})));
  p=path.at(-1);if(z.finish)break;
 }
 assert.ok(p.finished);
}
const plan=makeRouteReference({path},targets,departure),frozen=JSON.stringify(plan);
const before=estimatedContinuation(plan,departure-1000,targets);assert.equal(before.departure,departure);assert.equal(before.estimated,false);
const midway=estimatedContinuation(plan,departure+15*60000,targets);assert.ok(midway.estimated);assert.ok(distance(midway.start,start)>0);assert.equal(midway.targets.length,2);
assert.equal(estimatedContinuation(plan,departure,targets.slice(1)),null);
const gate=path.find(x=>x.finished),after=estimatedContinuation(plan,gate.time+1000,targets);
assert.equal(after.targets.length,1);assert.equal(after.passed,1);assert.deepEqual(after,estimatedContinuation(plan,gate.time+1000,targets.slice(1)));
assert.equal(estimatedContinuation(plan,path.at(-1).time,targets),null);
assert.equal(estimatedContinuation(plan,departure,[{lat:41,lon:-9}]),null);
const last={forecast:'A',planId:1,time:departure};
assert.equal(shouldCheck(last,departure+1000,'A',1),false);
assert.equal(shouldCheck(last,departure+CHECK_INTERVAL,'A',1),true);
assert.equal(shouldCheck(last,departure+1000,'B',1),true);
assert.equal(shouldCheck(last,departure+1000,'A',2),true);
assert.equal(shouldAlert(MIN_GAIN-1,null,'A',1,departure),false);
assert.equal(shouldAlert(MIN_GAIN,null,'A',1,departure),true);
const alert={...last,delta:MIN_GAIN};
assert.equal(shouldAlert(MIN_GAIN,alert,'A',1,departure+CHECK_INTERVAL),false);
assert.equal(shouldAlert(MIN_GAIN*3,alert,'A',1,departure+CHECK_INTERVAL),true);
assert.equal(shouldAlert(MIN_GAIN,alert,'B',1,departure+1000),true);
const result=await evaluateOpportunity(plan,{...opts,...before},{quality:'adaptive',race:true});
console.log(result);assert.ok(result.ok&&result.deltaMs>MIN_GAIN);
assert.equal(JSON.stringify(plan),frozen);
const later=await evaluateOpportunity(plan,{...opts,...after},{quality:'adaptive',race:true});
assert.ok(later.ok,later.reason);
const blocked=await evaluateOpportunity(plan,{...opts,land:{segment:()=>true}},{quality:'adaptive',race:true});
assert.equal(blocked.ok,false);
console.log('PASS: plan projection, remaining gates, schedule, no duplicate notifications, threshold, real two-variant optimization, immutability, land rejection');

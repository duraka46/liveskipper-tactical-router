import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {boats,integrateCommand,routeAcrossGates} from './core-71750.js';
import {verifyFinal} from './fastest-eta-71750.js';
import {collectRoutes} from './route-candidates-71750.js';
await loadReference(fs.readFileSync(process.argv[2]));
const departure=1800000000000,start={lat:0,lon:0},boat={...boats.class40,sail:'auto'},wind=()=>({tws:16,twd:0}),H=3600000;
const gate=x=>({type:'gate',a:{lat:-.03,lon:x},b:{lat:.03,lon:x}});
const targets=[gate(.05),gate(.01)],opts={start,departure,targets,boat,wind,maxTime:departure+24*H};
const path=[{...start,time:departure,total:0}];
for(let leg=0;leg<2;leg++){
 const h=leg?270:90,a=path.at(-1),z=integrateCommand(a,{mode:'HDG',h},120,wind,boat,null,targets[leg],true);
 assert(z?.finish);
 path.push(...z.samples.map((p,i)=>({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg,total:a.total+p.nm,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1})));
}
const bad=await verifyFinal({path,partial:false,completedLegs:2},opts);
assert(!bad.checked&&bad.reason.includes('dodir'));
const o={...opts,targets:[gate(.05),gate(.09)],quality:'adaptive',step:5,smart:true,steeringMode:'twa'};
const r=await routeAcrossGates(o);
assert(!r.partial);
const all=collectRoutes(r);assert(all.length>1);
assert(all.every(x=>x.path.filter(p=>p.finished).length===2));
console.log('PASS gate touch-and-reverse rejected, locked TWA alternatives preserved:',all.length);
// Independent terminal-branch ordering: score is deliberately at odds with
// finish time. Unlike a beam-stage heuristic, neither score nor spatial
// similarity is allowed to discard a completed path.
const options={...o,steeringMode:'auto',solveGateBranches:async(tasks)=>tasks.map((task,i)=>{
 const start=task.state.path.at(-1),p={...start,time:start.time+(i===0?10000:20000),lon:.09,leg:1,finished:true};
 return {candidates:[{path:[...task.state.path,p],score:i===0?1e20:0,iso:[]}],partials:[]}
})};
const fake=await routeAcrossGates(options),candidates=collectRoutes(fake);
assert(candidates.length>1);assert(candidates.every(c=>c.path.at(-1).time>=fake.path.at(-1).time));
console.log('PASS terminal branches all retained and ordered by actual ETA despite score');

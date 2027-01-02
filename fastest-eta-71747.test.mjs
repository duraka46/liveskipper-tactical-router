import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadReference} from './reference-714.js';
import {boats,integrateCommand} from './core-71745.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {maneuverAssessment,betterManeuver,setETAFirst} from './maneuver-policy-71722.js';
import {fastestVerified} from './fastest-eta-71747.js';
import {corridorWindows,challengeCorridors} from './gate-corridors-71747.js';
await loadReference(fs.readFileSync(process.argv[2]));
const H=3600000,departure=1800000000000,start={lat:0,lon:0},target={type:'gate',a:{lat:-.3,lon:.05},b:{lat:.3,lon:.05}},wind=()=>({tws:16,twd:0});
function seed(boat,h){
 const path=[{...start,time:departure,total:0}],z=integrateCommand(path[0],{mode:'HDG',h},120,wind,boat,null,target,true);
 assert(z?.finish);
 path.push(...z.samples.map((p,i)=>({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg:0,total:p.nm,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1})));
 return {path,partial:false,completedLegs:1,remaining:0};
}
for(const b of Object.values(boats)){
 const boat={...b,sail:'auto'},o={boat,start,departure,targets:[target],maxTime:departure+24*H,wind,steeringMode:'auto',routeStrategy:'adaptive',tacticalOptimizer:true};
 const all=[70,80,90,100,110].map(h=>seed(boat,h)).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time);
 const base={...all.at(-1),commandAudit:await auditPrintedSchedule(all.at(-1),o)};
 assert.equal(base.commandAudit.checked,true);
 const fast=await fastestVerified(base,o,{alternatives:[...all,all[0]]});
 assert.equal(fast.path,all[0].path,boat.name);
 assert(fast.commandAudit.checked);assert(fast.fastestETA.verified>=4);
 assert(corridorWindows(base,o).length===1);
 let n=0;const same=await challengeCorridors(base,o,{solver:async()=>{n++;return []}});
 assert.equal(n,1,'no uniform wind or missing prior forecast veto');
 assert.equal(same.path,base.path);
 const point={...o,targets:[{lat:0,lon:.05}]};assert.equal(corridorWindows(base,point).length,1,'point targets considered');
 const impossible={...o,land:{segment:()=>true},avoid:true};
 const v=await fastestVerified(base,impossible,{alternatives:all.slice(0,1)});assert.equal(v.path,base.path);
}
const p=(h,t,lat=0,lon=0)=>({lat,lon,time:departure+t,hdg:h,actualHdg:h,twd:0,mode:'HDG',leg:0});
const base={path:[p(90,0),{...p(90,10000000,.01,.1),finished:true}]};
const zig={path:[p(90,0),...Array.from({length:18},(_,i)=>p(i%2?70:110,(i+1)*500000,.01+i*.001,.01+i*.001)),{...p(90,9999000,.01,.1),finished:true}]};
assert(!betterManeuver(zig,base).accept);const prior=setETAFirst(true);try{assert(betterManeuver(zig,base).accept);assert(!betterManeuver(base,zig).accept);assert(!betterManeuver(base,base).accept);}finally{setETAFirst(prior);}
assert(!betterManeuver(zig,base).accept);
console.log('PASS all seven classes: fastest independently audited candidate, no uniform-wind or old forecast veto, point targets, land rejection, strict ETA and default policy fallback');

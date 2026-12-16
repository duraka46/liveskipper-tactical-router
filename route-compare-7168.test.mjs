import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boats,integrateCommand,distance,route,makeLand} from './core-7165.js';
import {makeRouteReference,readRouteReference,replayPreviousRoute,comparePreviousRoute} from './route-compare-7168.js';
import {diagnosticWind} from './debug-7164.js';
import {correctedWind} from './performance-716.js';
const departure=Date.UTC(2026,0,1),start={lat:40,lon:-10},maxTime=departure+12*3600000,boat={...boats.foilmax,sail:'auto'};
const wind=()=>({tws:25,twd:240}),targets=[{type:'gate',a:{lat:39,lon:-9.5},b:{lat:42,lon:-9.5}},{type:'gate',a:{lat:39,lon:-9},b:{lat:42,lon:-9}}];
const opts={start,departure,maxTime,boat,wind,targets};
function base(detour=false){
 let p={...start,time:departure,total:0},path=[p];
 for(let leg=0;leg<targets.length;leg++){
  for(const [h,minutes] of (detour&&leg===0?[[25,30],[95,180]]:[[95,180]])){
   const z=integrateCommand(p,{mode:'HDG',h},minutes,wind,boat,null,targets[leg],true);
   assert.ok(z?.samples?.length);
   path.push(...z.samples.map((s,i)=>({...s,leg,finished:z.finish&&i===z.samples.length-1,gateCrossed:z.finish&&i===z.samples.length-1})));
   p=path.at(-1);if(z.finish)break;
  }
  assert.ok(p.finished);
 }
 return {path,partial:false};
}
const old=base(true),newR=base(),ref=makeRouteReference(old,targets);
assert.ok(ref);assert.deepEqual(readRouteReference(JSON.parse(JSON.stringify(ref))),ref);
const frozen=JSON.stringify(ref),newFrozen=JSON.stringify(newR);
const result=await comparePreviousRoute(ref,newR,opts);
console.log('same start: ',result.ok,result.reason,Math.round((result.deltaMs||0)/1000));
assert.ok(result.ok&&result.deltaMs>0);
assert.equal(result.gateTimes.length,2);
assert.equal(result.track[0].time,departure);assert.equal(distance(result.track[0],start),0);
assert.equal(JSON.stringify(ref),frozen);assert.equal(JSON.stringify(newR),newFrozen);
const onLeg=old.path.find(p=>p.leg===1&&!p.finished),suffix=await replayPreviousRoute(ref,{...opts,start:onLeg,departure:onLeg.time,targets:targets.slice(1)});
assert.ok(suffix.ok,suffix.reason);assert.equal(suffix.gateTimes.length,1);
assert.ok(!(await replayPreviousRoute(ref,{...opts,start:{lat:42,lon:-12}})).ok);
assert.ok(!(await replayPreviousRoute(ref,{...opts,targets:[{...targets[0],b:{lat:43,lon:-9.5}},targets[1]]})).ok);
assert.ok(!(await replayPreviousRoute(ref,{...opts,land:{segment:()=>true}})).ok);
assert.ok(!(await replayPreviousRoute(ref,{...opts,maxTime:departure+60*1000})).ok);
assert.ok(!(await comparePreviousRoute(ref,{...newR,partial:true},opts)).ok);
assert.ok(!(await comparePreviousRoute(ref,newR,{...opts,departure:departure+2000})).ok);
assert.ok(!(await replayPreviousRoute(ref,{...opts,cancel:()=>true})).ok);
const fresh=await replayPreviousRoute(ref,{...opts,departure:departure+60000,wind:()=>({tws:17,twd:240})});
assert.ok(fresh.ok&&fresh.eta>result.eta);
console.log('PASS: replay, actual gate crossings, suffix, changed wind, invalid marks/land/horizon/partial/cancel, immutability');
const fixture=process.argv[2];
if(fixture){
 const d=JSON.parse(fs.readFileSync(fixture));
 const raw=diagnosticWind(d),wind=(lat,lon,t)=>correctedWind(raw(lat,lon,t),d.calibration),land=makeLand(JSON.parse(fs.readFileSync('land10.json')));
 const r=makeRouteReference(d.result,d.options.targets);
 console.log('saved race',!!r,d.result.path.length,d.options.targets.length);
 assert.ok(r);
 const p=d.result.path.find(p=>p.finished);
 const start=p??d.result.path[0],remaining=p?d.options.targets.slice(1):d.options.targets;
 const t=performance.now();
 const rp=await replayPreviousRoute(r,{...d.options,start,departure:start.time,targets:remaining,wind,land});
 console.log('saved race replay',rp.ok,rp.reason,Math.round(performance.now()-t),'ms',rp.ok?new Date(rp.eta).toISOString():'');
 assert.ok(rp.ok,rp.reason);
}

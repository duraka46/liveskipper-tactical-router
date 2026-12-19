import assert from 'node:assert/strict';
import {corridorWindows,windContrast,challengeCorridors} from './gate-corridors-71746.js';
import {boats} from './core-71745.js';
const H=3600000,departure=1800000000000,start={lat:0,lon:0},target={type:'gate',a:{lat:-.1,lon:.05},b:{lat:.1,lon:.05}};
const o={start,departure,boat:boats.class40,targets:[target],routeStrategy:'race',steeringMode:'auto',maxTime:departure+24*H,wind:(lat,lon,t)=>({tws:12+Math.abs(lat)*100,twd:180})};
const base={path:[{...start,time:departure,total:0},{lat:0,lon:.05,time:departure+H,total:3,leg:0,finished:true,mode:'HDG',hdg:90}],commandAudit:{checked:true},partial:false};
for(const boat of Object.values(boats)){
 const opts={...o,boat};
 const windows=corridorWindows(base,opts);assert.equal(windows.length,1,boat.name);
 assert(windContrast(base,opts,windows[0]).search,boat.name);
 let calls=0;const same=await challengeCorridors(base,opts,{solver:async()=>{calls++;return []}});
 assert.equal(calls,1);assert.equal(same.path,base.path);assert.equal(same.gateCorridors.status,'retained');
}
let called=0;const solver=async()=>{called++;return []};
for(const opts of [{...o,steeringMode:'twa'},{...o,tacticalOptimizer:false},{...o,routeStrategy:'adaptive'},{...o,cancel:()=>true}])assert.equal(await challengeCorridors(base,opts,{solver}),base);
assert.equal(called,0);
const uniform=await challengeCorridors(base,{...o,wind:()=>({tws:12,twd:180})},{solver});
assert.equal(called,0);assert.equal(uniform.gateCorridors.windows[0].status,'uniform-wind');
const slow={...base,path:[base.path[0],{...base.path[1],time:departure+2*H}]};
const invalid={...base,path:[{...base.path[0],lat:1},base.path[1]]};
const fail=await challengeCorridors(base,o,{solver:async()=>[slow,invalid]});
assert.equal(fail.path,base.path);assert.equal(fail.gateCorridors.tested,2);
assert.equal(fail.gateCorridors.status,'retained');
let cancelled=false;assert.equal(await challengeCorridors(base,{...o,cancel:()=>cancelled},{solver:async()=>{cancelled=true;return [slow]}}),base);
console.log('PASS all seven classes, sub-65-NM and sub-10-hour windows, uniform wind, failure fallback, cancellation and Adaptive guard');

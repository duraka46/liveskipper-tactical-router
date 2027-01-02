import fs from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import * as old from './core-71740.js';
import * as now from './core-71745.js';
import {makeCalibratedWind as oldWind} from './weather-71714.js';
import {makeCalibratedWind as newWind} from './weather-71745.js';
import {loadReference} from './reference-714.js';
await loadReference(fs.readFileSync(process.argv[2]));
const departure=Date.UTC(2026,0,1),H=3600000,grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={scale:.3,offset:128};
const manifest={grid,encoding,steps:[0,3,6,9,12,24,48].map(hour=>({hour,valid_time:new Date(departure+hour*H).toISOString()}))};
const frames=manifest.steps.map((s,k)=>Uint8Array.from({length:720*361*2},(_,i)=>i%2===0?110+((Math.floor(i/720)+k)%11):83+((Math.floor(i/1440)+k)%7)));
const gates=[{type:'gate',a:{lat:33.92,lon:-24.85},b:{lat:34.08,lon:-24.85}},{type:'gate',a:{lat:33.96,lon:-24.68},b:{lat:34.14,lon:-24.68}}],start={lat:34,lon:-25};
const calib={windFactor:1,windOffset:0};
let seed=123456;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<100000;i++){const p={lat:random()*177-88.5,lon:random()*360-180},h=i%3===0?random()*360:Math.floor(random()*360),d=random()*50;assert.deepEqual(now.sailingMove(p,h,d),old.sailingMove(p,h,d));}
console.log('PASS 100,000 identical movement checks (integer and fractional headings)');
let totalOld=0,totalNew=0;
for(const boat of Object.values(old.boats)){
 const opts={start,targets:gates,departure,maxTime:departure+24*H,step:5,quality:'fast',boat:{...boat,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',race:true,smart:true};
 const run=async(core,make)=>{const t=performance.now(),r=await core.routeAcrossGates({...opts,wind:make(manifest,frames,calib)});return {r,ms:performance.now()-t};};
 // Warm both versions on the same setup; pair measurements in opposite order.
 const a=await run(old,oldWind),b=await run(now,newWind);assert.deepEqual(a.r,b.r,boat.name);
 const c=await run(now,newWind),d=await run(old,oldWind);assert.deepEqual(c.r,d.r,boat.name);
 totalOld+=a.ms+d.ms;totalNew+=b.ms+c.ms;
 console.log(boat.name,'identical full result; old ms',Math.round((a.ms+d.ms)/2),'new ms',Math.round((b.ms+c.ms)/2),'points',a.r.path.length);
}
console.log('TOTAL ms',totalOld,totalNew,'ratio',totalNew/totalOld);

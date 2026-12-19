import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {boats,integrateCommand} from './core-71750.js';
import {verifyFinal} from './fastest-eta-71750.js';
import {challengeStrategicRejoins} from './strategic-rejoin-71752.js';
await loadReference(fs.readFileSync(process.argv[2]));
const departure=Date.UTC(2026,0,1),start={lat:0,lon:0},wind=()=>({tws:16,twd:0}),target={type:'gate',a:{lat:-.1,lon:.04},b:{lat:.1,lon:.04}},eta=r=>r.path.at(-1).time;
for(const b of Object.values(boats)){
 const boat={...b,sail:'auto'},o={boat,start,departure,targets:[target],maxTime:departure+24*3600000,wind,steeringMode:'auto',routeStrategy:'race',etaFirst:true,quality:'adaptive',step:5,tacticalOptimizer:true};
 const path=[{...start,time:departure,total:0}];
 function run(h,mins,finish){const a=path.at(-1),z=integrateCommand(a,{mode:'HDG',h},mins,wind,boat,null,target,true);assert(z?.samples?.length);assert.equal(z.finish,finish);path.push(...z.samples.map((p,i)=>({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg:0,total:a.total+p.nm,finished:finish&&i===z.samples.length-1,gateCrossed:finish&&i===z.samples.length-1}))); }
 run(180,12,false);run(90,120,true);
 const base={path,partial:false,completedLegs:1,remaining:0,iso:[]};base.commandAudit=await verifyFinal(base,o);assert(base.commandAudit.checked,boat.name);
 const result=await challengeStrategicRejoins(base,o),a=await verifyFinal(result,o);assert(a.checked,boat.name+JSON.stringify(a));assert(eta(result)<eta(base)-60000,boat.name+' no improvement');
 assert.equal(await challengeStrategicRejoins(base,{...o,steeringMode:'twa'}),base);
 assert.equal(await challengeStrategicRejoins(base,{...o,tacticalOptimizer:false}),base);
 assert.equal(await challengeStrategicRejoins(base,{...o,cancel:()=>true}),base);
 // A false speed gain must not pass land validation. This is intentionally
 // not a real coastline, simply an independent obstacle-rejection test.
 const invalid=await verifyFinal(result,{...o,avoid:true,land:{segment:()=>true}});assert.equal(invalid.checked,false);
 console.log('PASS',boat.name,'gain seconds',Math.round((eta(base)-eta(result))/1000),'verified',a.checked);
}

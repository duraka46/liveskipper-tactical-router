import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {boats,integrateCommand,distance} from './core-71750.js';
import {verifyFinal} from './fastest-eta-71750.js';
import {resolveGateCorridors as legacyResolve} from './gate-corridor-window-71748.js';
import {resolveGateCorridors} from './gate-corridor-window-71751.js';
import {challengeCorridors as legacy} from './gate-corridors-71748.js';
import {challengeCorridors} from './gate-corridors-71751.js';
await loadReference(fs.readFileSync(process.argv[2]));
const departure=Date.UTC(2026,0,1),start={lat:0,lon:0},wind=()=>({tws:16,twd:0}),target={type:'gate',a:{lat:-.03,lon:.005},b:{lat:.03,lon:.005}},eta=r=>r.path.at(-1).time;
function seed(boat,h){
 const path=[{...start,time:departure,total:0}],z=integrateCommand(path[0],{mode:'HDG',h},30,wind,boat,null,target,true);
 assert(z?.finish);
 path.push(...z.samples.map((p,i)=>({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg:0,total:p.nm,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1})));
 return {path,partial:false,completedLegs:1,remaining:0,iso:[]};
}
for(const b of Object.values(boats)){
 const boat={...b,sail:'auto'},o={boat,start,departure,targets:[target],maxTime:departure+24*3600000,wind,steeringMode:'auto',routeStrategy:'race',quality:'adaptive',step:5,tacticalOptimizer:true};
 const all=Array.from({length:31},(_,i)=>seed(boat,65+i)).sort((a,b)=>eta(a)-eta(b));
 const fast=all[0],near=all.find(p=>eta(p)>eta(fast)+1&&eta(p)-eta(fast)<60000&&distance(p.path.at(-1),fast.path.at(-1))<.015);
 assert(near,boat.name+' no near candidate');
 const base={...all.at(-1),commandAudit:await verifyFinal(all.at(-1),o)};
 assert(base.commandAudit.checked);
 const w={leg:0,index:0,end:base.path.length-1};
 // Simulate an already computed zone with geometrically close but
 // distinct crossings. No new expensive search necessary to retain them.
 const zones=async qs=>qs.map(()=>({...near,candidates:[fast.path,fast.path]}));
 const old=await legacyResolve(base,o,w,zones),newRows=await resolveGateCorridors(base,o,w,zones);
 assert.deepEqual(newRows.legacyRows,old,boat.name+' legacy candidates not preserved');
 assert.equal(newRows.length,old.length+1,boat.name+' distinct near arrival omitted');
 const a=await legacy(base,o,{solveCorridorZones:zones}),c=await challengeCorridors(base,o,{solveCorridorZones:zones});
 assert((await verifyFinal(c,o)).checked);
 assert(eta(c)<=eta(a)+1);
 assert(eta(c)<=eta(base)+1);
 console.log('PASS',boat.name,'legacy',old.length,'new',newRows.length,'gain seconds',(eta(a)-eta(c))/1000);
}
// The old chain is retained, but a separately validated complete faster route
// from that window must still compete. A controlled wait represents a later
// arrival at precisely the same geographic point; no fabricated timestamps.
{
 const boat={...boats.class40,sail:'auto'},o={boat,start,departure,targets:[target],maxTime:departure+24*3600000,wind,steeringMode:'auto',routeStrategy:'race',quality:'adaptive',step:5,tacticalOptimizer:true};
 const delay=(r,s)=>{const a=r.path[0],z=integrateCommand(a,{mode:'HDG',h:0},s/60,wind,boat,null,null,true);assert(z?.samples?.length&&z.nm===0);const hold=z.samples.map(p=>({...p,mode:'HDG',hdg:0,actualHdg:0,leg:0,total:0,finished:false}));return {...r,path:[a,...hold,...r.path.slice(1).map(p=>({...p,time:p.time+s*1000}))]};};
 const fast=seed(boat,90),near=delay(fast,45),base=delay(fast,90);
 base.commandAudit=await verifyFinal(base,o);assert(base.commandAudit.checked);
 const rows=[near,fast];Object.defineProperty(rows,'legacyRows',{value:[near]});
 const a=await legacy(base,o,{solver:async()=>rows.legacyRows}),b=await challengeCorridors(base,o,{solver:async()=>rows});
 assert((await verifyFinal(b,o)).checked);
 assert(Math.abs(eta(a)-eta(b)-45000)<1,'45-second complete route falsely rejected');
 console.log('PASS 45-second faster independently verified full route retained in controlled scenario');
}

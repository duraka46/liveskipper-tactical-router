import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {integrateCommand,distance} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {challengeWhaleFinalApproach} from './whale-final-approach-71806.js';
await loadReference(fs.readFileSync(process.argv[2]));
const departure=1800000000000,M=60000, start={lat:0,lon:0},boat={name:'Xmas Whale',referenceOnly:true,sail:'auto',sails:['Xmas Star','Xmas Tree'],simulationSpeed:1};
const g={type:'gate',a:{lat:-.1,lon:.5},b:{lat:.1,lon:.5},touchAllowed:true};
const wind=()=>({tws:20,twd:200}),land={segment:()=>false};
const o={whaleNextGate:true,boat,steeringMode:'heading',start,departure,targets:[g],maxTime:departure+24*60*M,wind,land,avoid:true};
const path=[{...start,time:departure,total:0}];
function sail(h,minutes){
 const p=path.at(-1),z=integrateCommand(p,{mode:'HDG',h},minutes,wind,boat,land,g,true);
 assert.ok(z?.samples?.length);let total=p.total;
 for(const [i,x] of z.samples.entries()){total+=x.nm;const done=z.finish&&i===z.samples.length-1;path.push({...x,mode:'HDG',hdg:h,actualHdg:x.hdg,leg:0,total,finished:done,gateCrossed:done,buoy:false});}
}
sail(90,5);sail(82,10);sail(90,120);
const seed={path,iso:[],partial:false,completedLegs:1,remaining:0};
assert.ok(path.at(-1).finished);
assert.ok((await verifyFinal(seed,o)).checked);
const r=await challengeWhaleFinalApproach(seed,o);
assert.ok((await verifyFinal(r,o)).checked);
assert.ok(r.path.at(-1).time<=path.at(-1).time);
assert.ok(r.whaleFinalApproach.tested>0);
assert.ok(r.whaleFinalApproach.savedMs>0);
assert.ok(r.whaleFinalApproach.marginNM>=.3);
for(const opts of [{...o,boat:{...boat,name:'Class40'}},{...o,whaleNextGate:false},{...o,cancel:()=>true},{...o,land:null}]){
 assert.equal(await challengeWhaleFinalApproach(seed,opts),seed);
}
const r2=await challengeWhaleFinalApproach(seed,o);assert.deepEqual(r.path,r2.path);
console.log('PASS verified faster gate approach, land check, heading-only, margin, class/mode/cancel guards, repeatability',Math.round(r.whaleFinalApproach.savedMs/1000),'s');

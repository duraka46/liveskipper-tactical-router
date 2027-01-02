import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {integrateCommand} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {searchLeg} from './whale-gate-71792.js';
import {searchBatch} from './whale-search-batch-71808.js';
import {makeReplayCache} from './whale-replay-cache-71808.js';
import {polishWhaleGate as oldPolish} from './whale-turn-polish-71794.js';
import {polishWhaleGate as newPolish} from './whale-turn-polish-71808.js';
import {challengeWhaleDense as oldDense} from './whale-dense-71807.js';
import {challengeWhaleDense as newDense} from './whale-dense-71808.js';
await loadReference(fs.readFileSync(process.argv[2]));
const M=60000, departure=1800000000000,start={lat:0,lon:0},boat={name:'Xmas Whale',referenceOnly:true,sail:'auto',sails:['Xmas Star','Xmas Tree'],simulationSpeed:1};
const gate={type:'gate',a:{lat:-.3,lon:2.1},b:{lat:.3,lon:2.1},touchAllowed:true};
const wind=()=>({tws:4,twd:270}),land={segment:()=>false};
const o={whaleNextGate:true,boat,steeringMode:'heading',start,departure,targets:[gate],maxTime:departure+36*60*M,wind,land,avoid:true};
const p={...start,time:departure,total:0},path=[p];let pos=p,total=0;
for(const [h,m] of [[92,20],[88,20],[90,36*60]]){
 const z=integrateCommand(pos,{mode:'HDG',h},m,wind,boat,land,gate,true);assert.ok(z?.samples?.length);
 for(const [i,x] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1;path.push({...x,mode:'HDG',hdg:h,actualHdg:x.hdg,leg:0,total:total+x.nm,finished:done,gateCrossed:done,buoy:false});}
 total+=z.nm;pos=path.at(-1);
}
const seed={path,iso:[],partial:false,completedLegs:1,remaining:0};
assert.ok((await verifyFinal(seed,o)).checked);
const cache=makeReplayCache(p,2),c1={mode:'HDG',s:90,m:5},c2={mode:'HDG',s:91,m:5},c3={mode:'HDG',s:92,m:5};
let s=cache.resume([c1,c2]);assert.equal(s.i,0);let n=cache.remember(s.node,c1,{...p,lat:1},2);
s=cache.resume([c1,c2]);assert.equal(s.i,1);assert.equal(s.total,2);assert.equal(cache.resume([c1]).i,0);
cache.remember(n,c2,{...p,lat:2},3);assert.equal(cache.resume([c1,c2,c3]).i,0); // bounded eviction
const old=await oldPolish(seed,o),fast=await newPolish(seed,o);assert.deepEqual(old.path,fast.path);assert.equal(old.whaleTurnPolish.tested,fast.whaleTurnPolish.tested);assert.ok(fast.whaleTurnPolish.replayCache.prefixHits>0);
const config={solveWhaleSearches:async(tasks,opts)=>{const a=[];for(let i=tasks.length-1;i>=0;i--)a[i]=await searchLeg(tasks[i].start,tasks[i].goal,opts,tasks[i].leg,tasks[i].profile,()=>{});return a;}};
const a=await oldDense(seed,o),b=await newDense(seed,o,config);
assert.deepEqual(a.path,b.path);assert.deepEqual(a.whaleDense.trials,b.whaleDense.trials);assert.ok((await verifyFinal(b,o)).checked);
for(const opts of [{...o,boat:{...boat,name:'Class40'}},{...o,whaleNextGate:false},{...o,cancel:()=>true},{...o,land:null}])assert.equal(await newDense(seed,opts,config),seed);
const task={start:p,goal:gate,leg:0,profile:{id:'test',step:30,bin:.18,keep:4,cap:320,vmg:true,rotated:true}};
const expected=await searchBatch([task],o);
assert.deepEqual(expected,await searchBatch([task],o,{solveWhaleSearches:async()=>[undefined]}));
assert.deepEqual([null],await searchBatch([task],o,{solveWhaleSearches:async()=>[null]}));
console.log('PASS exact replay/cache eviction and trial counts; independent ordered candidates; failed-worker local retry; no-route distinction; identical legacy/new route; gate/land/scope guards');

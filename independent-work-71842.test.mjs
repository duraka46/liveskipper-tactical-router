import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {startIndependent} from './independent-work-71842.js';
import {boats,integrateCommand,speed} from './core-71750.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {iterateJointSearch as original} from './joint-rounds-71777.js';
import {iterateJointSearch as parallel,searchBranch} from './joint-rounds-71842.js';
import {challengeStrategicFront} from './strategic-front-71783.js';
import {expandVerifiedStrategy as oldExpand} from './final-tactics-71783.js';
import {expandVerifiedStrategy as newExpand} from './final-strategic-71842.js';
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
function create(hours=12){
 const boat={...boats.vor65,sail:'auto'},departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 const start={lat:0,lon:0},x=hours*speed(18,90,boat)/60,goal={type:'gate',a:{lat:-.8,lon:x},b:{lat:.8,lon:x},role:'finish'};
 const o={start,departure,targets:[goal],boat,wind,land,avoid:true,step:5,steeringMode:'auto',routeStrategy:'race',maxTime:departure+24*3600000};
 async function route(commands){
  const path=[{...start,time:departure,total:0}];for(const [h,m] of commands){
   const a=path.at(-1),z=integrateCommand(a,{mode:'HDG',h},m,wind,boat,land,goal,true);
   assert(z?.samples?.length);for(const [i,n] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1;path.push({...n,mode:'HDG',hdg:h,actualHdg:n.hdg,leg:0,total:a.total+n.nm,finished:done,gateCrossed:done,buoy:false});}if(z.finish)break;
  }
  const r={path,partial:false,completedLegs:1,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return r;
 }
 return {o,route};
}
test('missing, malformed, failed and canceled worker results return null for exact serial fallback',async()=>{
 const b={path:[{lat:0,lon:0,time:0},{lat:1,lon:1,time:1000}],commandAudit:{checked:true}};
 const q={};
 assert.equal(startIndependent(null,'x',b,q),null);
 assert.equal(await startIndependent(()=>Promise.reject(Error('worker failed')),'x',b,q),null);
 assert.equal(await startIndependent(()=>{throw Error('worker initialization')},'x',b,q),null);
 assert.equal(await startIndependent(()=>({path:[],commandAudit:{checked:true}}),'x',b,q),null);
 assert.equal(await startIndependent(()=>({...b,partial:true}),'x',b,q),null);
 assert.equal(await startIndependent(()=>({...b,path:[{lat:2,lon:0,time:0},b.path[1]]}),'x',b,q),null);
 assert.equal(startIndependent(()=>b,'x',b,{cancel:()=>true}),null);
 assert.equal(await startIndependent(()=>({...b,jointManeuvers:{rounds:[{status:'retained-error'}]}}),'joint-branch',b,q),null);
 assert.equal(await startIndependent(()=>({...b,strategicFront:{legs:[{polishError:'failed'}]}}),'strategic-expanded',b,q),null);
 assert.equal(await startIndependent(()=>b,'x',b,q),b);
});
test('independent joint branch uses original results even when worker completion order differs',{skip:!wasm},async()=>{
 const {o,route}=create(),b=await route([[90,1600]]),alt=await route([[80,60],[100,60],[90,1600]]);
 const c={alternatives:[alt],progress:()=>{}};
 const old=await original(b,o,c);let calls=0;
 const newer=await parallel(b,o,{...c,solveIndependent:async(kind,base,q,config)=>{assert.equal(kind,'joint-branch');calls++;return searchBranch(structuredClone(base),q,{...config,solveIndependent:undefined});}});
 assert.equal(calls,1);assert.deepEqual(old.path,newer.path);assert.equal(old.jointManeuvers.trials,newer.jointManeuvers.trials);assert.equal(newer.jointManeuvers.parallel,true);
 assert((await verifyFinal(newer,o)).checked);
 const recovered=await parallel(b,o,{...c,solveIndependent:()=>Promise.reject(Error('offline worker'))});
 assert.deepEqual(recovered.path,old.path);assert.equal(recovered.jointManeuvers.trials,old.jointManeuvers.trials);
});
test('expanded front with completed independent result preserves original selection and verification',{skip:!wasm},async()=>{
 const {o,route}=create(3),b=await route([[90,1200]]);
 const old=await oldExpand(b,o,{},b);
 const result=await challengeStrategicFront(b,o,{});
 const newer=await newExpand(b,o,{},b,Promise.resolve(result));
 assert.deepEqual(old.path,newer.path);assert.equal(old.strategicExpansion.status,newer.strategicExpansion.status);
 assert.equal(newer.strategicExpansion.parallel,true);
 assert((await verifyFinal(newer,o)).checked);
});
test('only normal ocean worker selector changes; all other class/region and Whale entrypoints stay intact',async()=>{
 const old=await readFile(new URL('app-71841.js',import.meta.url),'utf8'),now=await readFile(new URL('app-71842.js',import.meta.url),'utf8');
 assert.equal(now,old.replace("'./router-worker-coastal-71841.js'","'./router-worker-coastal-71842.js'").replace("data.version='7.18.41'","data.version='7.18.42'"));
 const w=await readFile(new URL('router-worker-coastal-71842.js',import.meta.url),'utf8');
 assert(w.includes("from './final-tactics-71842.js'"));assert(w.includes("if(m.type==='independent-search')"));assert(w.includes('hours<12'));assert(w.includes('hardwareConcurrency??1)<8'));assert(w.includes('finally{child?.terminate();}'));
});

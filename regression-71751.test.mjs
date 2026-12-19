import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {boats,integrateCommand,routeAcrossGates} from './core-71750.js';
import {loadReference} from './reference-714.js';
import {verifyFinal,fastestVerified} from './fastest-eta-71750.js';
import {collectRoutes,pathKey} from './route-candidates-71750.js';
const bytes=fs.readFileSync(process.argv[2]),H=3600000,departure=Date.UTC(2026,0,1,1);
await loadReference(bytes);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast={run_id:'current',init_time:new Date(departure-H).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(departure-H+hour*H).toISOString()}))};
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85}
for(let y=178;y<=182;y++)for(let x=358;x<=362;x++){const i=(y*720+x)*2;f[i]=128;f[i+1]=y<180?40:110;}
const frames=forecast.steps.map(()=>f),calibration={windFactor:1,windOffset:0,speedFactor:1};
function create(version,cores=2){
 const w=new Worker(new URL('./worker-harness-71726.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+version+'.js',import.meta.url).href,parallel:cores>=4,cores}});
 function send(m){return new Promise((resolve,reject)=>{const done=()=>{w.off('message',on);w.off('error',fail)},fail=e=>{done();reject(e)},on=r=>{if(r.type==='progress')return;done();if(r.type==='error')reject(Error(r.message));else resolve(r.result)};w.on('message',on);w.on('error',fail);w.postMessage(m);});}
 return {send,end:()=>w.terminate()};
}
const Hdg=(r,h)=>({...r,path:r.path.map((p,i)=>i===1?{...p,actualHdg:h}:p)});
const simple={path:[{lat:0,lon:0,time:0},{lat:0,lon:1,time:60e3,mode:'TWA',signed:42,hdg:90,actualHdg:90}]};
const diffActual=Hdg(simple,91);
assert.notEqual(pathKey(simple.path),pathKey(diffActual.path));
assert.equal(collectRoutes({...simple,rawRoute:{...simple},searchAlternatives:[diffActual]}).length,2);
const start={lat:0,lon:0},wide={type:'gate',a:{lat:-.3,lon:.05},b:{lat:.3,lon:.05}},wind=()=>({tws:16,twd:0});
function seed(boat,h){
 const path=[{...start,time:departure,total:0}],z=integrateCommand(path[0],{mode:'HDG',h},120,wind,boat,null,wide,true);
 assert(z?.finish);
 path.push(...z.samples.map((p,i)=>({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg:0,total:p.nm,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1})));
 return {path,partial:false,completedLegs:1,remaining:0};
}
for(const b of Object.values(boats)){
 const boat={...b,sail:'auto'},o={boat,start,departure,targets:[wide],maxTime:departure+24*H,wind,steeringMode:'auto',routeStrategy:'adaptive',tacticalOptimizer:true};
 const all=[70,80,90,100,110].map(h=>seed(boat,h)).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time);
 const base={...all.at(-1),commandAudit:await verifyFinal(all.at(-1),o)};
 assert.equal(base.commandAudit.checked,true);
 const fast=await fastestVerified(base,o,{alternatives:[...all,all[0]]});
 assert.equal(fast.path,all[0].path,boat.name);
 assert(fast.commandAudit.checked);assert(fast.fastestETA.verified>=4);
 assert.equal((await verifyFinal(base,{...o,start:{lat:.1,lon:0}})).checked,false);
 assert.equal((await verifyFinal(base,{...o,land:{segment:()=>true},avoid:true})).checked,false);
 assert.equal((await verifyFinal(base,{...o,targets:[{...wide,approachSide:-1}]})).checked,false);
 console.log('PASS independent final audit and fastest ETA',b.name);
}
const workers=[create('71750'),create('71751'),create('71751',4)];
try{
 for(const boat of Object.values(boats)){
  const options={start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.03,lon:.05},b:{lat:.03,lon:.05}},{type:'gate',a:{lat:-.03,lon:.09},b:{lat:.03,lon:.09}}],departure,boat:{...boat,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'adaptive',routeStrategy:'race',tacticalOptimizer:true};
  const context={manifest:forecast,frames,calibration,options,referenceBytes:bytes},config={variant:0,quality:'adaptive',global:true,smart:true,race:true};
  await Promise.all(workers.map(w=>w.send({type:'setup',context,avoid:false})));
  const t=Date.now(),seeds=await Promise.all(workers.map(w=>w.send({type:'run',id:1,config})));
  assert(seeds[1].optimizationCandidates?.length>0,boat.name+' no retained alternatives');
  assert.deepEqual(seeds[0].path,seeds[1].path,boat.name+' unchanged seed');assert.deepEqual(seeds[1].path,seeds[2].path,boat.name+' serial/parallel seed');
  const u=Date.now();
  const rr=await Promise.all(workers.map((w,i)=>w.send({type:'command-audit',id:2,result:seeds[i],alternatives:collectRoutes(seeds[i]).slice(1)})));
  assert.equal(rr[1].commandAudit.checked,true,boat.name+' new audit '+JSON.stringify(rr[1].commandAudit));
  assert.deepEqual(rr[1].path,rr[2].path,boat.name+' parallel/serial result');
  if(rr[0].commandAudit.checked)assert(rr[1].path.at(-1).time<=rr[0].path.at(-1).time+1,boat.name+' regression '+(rr[1].path.at(-1).time-rr[0].path.at(-1).time));
  console.log('PASS',boat.name,'retained',seeds[1].optimizationCandidates.length,'ETA gain(s)',Math.round((rr[0].path.at(-1).time-rr[1].path.at(-1).time)/1000),'seed ms',u-t,'final ms',Date.now()-u);
 }
}finally{await Promise.all(workers.map(w=>w.end()))}

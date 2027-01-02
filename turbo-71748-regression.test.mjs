import {Worker} from 'node:worker_threads';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {boats,route,makeLand} from './core-71745.js';
import {loadReference} from './reference-714.js';
const bytes=fs.readFileSync(process.argv[2]),H=3600000,departure=Date.UTC(2026,0,1,1);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast={run_id:'current',init_time:new Date(departure-H).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(departure-H+hour*H).toISOString()}))};
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85}
for(let y=178;y<=182;y++)for(let x=358;x<=362;x++){const i=(y*720+x)*2;f[i]=128;f[i+1]=y<180?40:110;}
const frames=forecast.steps.map(()=>f),calibration={windFactor:1,windOffset:0,speedFactor:1};
function create(version,cores=2,failChild=false){
 const w=new Worker(new URL('./worker-harness-71726.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+version+'.js',import.meta.url).href,parallel:cores>=4,cores,failChild}});
 function send(m){return new Promise((resolve,reject)=>{const done=()=>{w.off('message',on);w.off('error',fail)},fail=e=>{done();reject(e)},on=r=>{if(r.type==='progress')return;done();if(r.type==='error')reject(Error(r.message));else resolve(r.result)};w.on('message',on);w.on('error',fail);w.postMessage(m);});}
 return {send,end:()=>w.terminate()};
}
await loadReference(bytes);
const workers=[create('71747'),create('71748'),create('71748',4),create('71748',4,true)];
try{
 for(const boat of Object.values(boats)){
  const options={start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.03,lon:.05},b:{lat:.03,lon:.05}},{type:'gate',a:{lat:-.03,lon:.09},b:{lat:.03,lon:.09}}],departure,boat:{...boat,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'adaptive',routeStrategy:'race',tacticalOptimizer:true};
  const context={manifest:forecast,frames,calibration,options,referenceBytes:bytes},config={variant:0,quality:'adaptive',global:true,smart:true,race:true};
  await Promise.all(workers.map(w=>w.send({type:'setup',context,avoid:false})));
  const seed=await workers[0].send({type:'run',id:1,config});
  const t=Date.now();
  const rr=await Promise.all(workers.map(w=>w.send({type:'command-audit',id:2,result:seed})));
  assert(rr[0].gateCorridors.windows.length>0,boat.name+' corridor search not reached');
  for(const r of rr){assert.deepEqual(r.path,rr[0].path,boat.name+' path mismatch');assert.equal(r.gateCorridors.tested,rr[0].gateCorridors.tested);assert.equal(r.commandAudit.checked,true);}
  console.log('PASS',boat.name,'Turbo identical paths, candidates',rr[0].gateCorridors.tested,'wall ms',Date.now()-t);
  const q={...options,targets:options.targets.slice(0,1),wind:()=>({tws:18,twd:0}),collect:3,race:true,smart:true};
  const a=await route(q),b=await route({...q,recordIso:false,sharedVmgCache:new Map()});
  assert.deepEqual(b.path,a.path);assert.deepEqual(b.candidates,a.candidates);assert(b.iso.length===0&&a.iso.length>0);
 }
}finally{await Promise.all(workers.map(w=>w.end()))}

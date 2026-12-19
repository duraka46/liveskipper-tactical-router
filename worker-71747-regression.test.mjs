import {Worker} from 'node:worker_threads';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {boats} from './core-71714.js';
const bytes=fs.readFileSync(process.argv[2]),H=3600000,departure=Date.UTC(2026,0,1,1);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast={run_id:'current',init_time:new Date(departure-H).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(departure-H+hour*H).toISOString()}))};
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85}
const frames=forecast.steps.map(()=>f),calibration={windFactor:1,windOffset:0,speedFactor:1};
function create(version){
 const w=new Worker(new URL('./worker-harness-71726.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+version+'.js',import.meta.url).href,parallel:process.env.PARALLEL==='1',cores:process.env.PARALLEL==='1'?16:2,failChild:process.env.FAIL_CHILD==='1'}});
 function send(m){return new Promise((resolve,reject)=>{const done=()=>{w.off('message',on);w.off('error',fail)},fail=e=>{done();reject(e)},on=r=>{if(r.type==='progress')return;done();if(r.type==='error')reject(Error(r.message));else resolve(r.result)};w.on('message',on);w.on('error',fail);w.postMessage(m);});}
 return {send,end:()=>w.terminate()};
}
const a=create('71745'),b=create('71747'),config={variant:0,quality:'fast',global:true,smart:true,race:true};
try{
 for(const boat of Object.values(boats)){
  const options={start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.03,lon:.05},b:{lat:.03,lon:.05}},{type:'gate',a:{lat:-.03,lon:.09},b:{lat:.03,lon:.09}}],departure,boat:{...boat,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'fast',routeStrategy:'endurance',tacticalOptimizer:true};
  const context={manifest:forecast,frames,calibration,options,referenceBytes:bytes};
  await Promise.all([a.send({type:'setup',context,avoid:false}),b.send({type:'setup',context,avoid:false})]);
  const [x,y]=await Promise.all([a.send({type:'run',id:1,config}),b.send({type:'run',id:1,config})]);
  assert.deepEqual(x.path,y.path,boat.name+' raw path');
  const [u,v]=await Promise.all([a.send({type:'command-audit',id:2,result:x}),b.send({type:'command-audit',id:2,result:y})]);
  assert.equal(u.commandAudit.checked,v.commandAudit.checked);
  assert.ok(v.path.at(-1).time<=u.path.at(-1).time+1,boat.name+' final ETA');
  assert.equal(v.macroOcean,undefined);
  console.log('PASS',boat.name,'raw unchanged and final ETA no slower');
 }
}finally{await a.end();await b.end();}

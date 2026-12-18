import {Worker} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {boats} from './core-7165.js';
const bytes=readFileSync(process.argv[2]);
const H=3600000,departure=Date.UTC(2026,0,1,1);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast={run_id:'current',init_time:new Date(departure-H).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(departure-H+hour*H).toISOString()}))};
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85}
const frames=forecast.steps.map(()=>f),calibration={windFactor:1,windOffset:0,speedFactor:1};
const options={start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.04,lon:.13},b:{lat:.04,lon:.13}},{type:'gate',a:{lat:-.05,lon:.26},b:{lat:.05,lon:.26}}],departure,boat:{...boats.class40,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'adaptive'};
const configs=[{variant:0,quality:'adaptive',global:true,smart:true,race:true},{variant:0,quality:'adaptive',global:false,smart:false,race:false}];
const context={manifest:forecast,frames,calibration,options,referenceBytes:bytes};
function client(file,parallel,failChild=false){
 const w=new Worker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url:new URL(file,import.meta.url).href,parallel,failChild}});
 const send=m=>new Promise((resolve,reject)=>{const handler=r=>{if(r.type==='progress')return;w.off('message',handler);w.off('error',reject);resolve(r);};w.on('message',handler);w.on('error',reject);w.postMessage(m);});
 return {send,end:()=>w.terminate()};
}
const old=client('./router-worker-71713.js',false),fresh=client('./router-worker-71714.js',true),fallback=client('./router-worker-71714.js',true,true);
try{
 for(const w of [old,fresh,fallback])assert.equal((await w.send({type:'setup',context,avoid:false})).type,'ready');
 let t=performance.now(),a=[];for(const config of configs){const x=await old.send({type:'run',id:1,config});assert.equal(x.type,'result',x.message);a.push(x.result.path);}let oldMs=performance.now()-t;
 t=performance.now();const b=await fresh.send({type:'run-pair',id:2,configs});let newMs=performance.now()-t;
 assert.equal(b.type,'run-pair-result',b.message);assert.ok(b.result.every(x=>x.ok));assert.deepEqual(a,b.result.map(x=>x.result.path));
 t=performance.now();const c=await fallback.send({type:'run-pair',id:3,configs});const fallbackMs=performance.now()-t;
 assert.equal(c.type,'run-pair-result',c.message);assert.ok(c.result.every(x=>x.ok));assert.deepEqual(a,c.result.map(x=>x.result.path));
 console.log(JSON.stringify({oldMs,newMs,fallbackMs,parity:true,childFailureFallback:true,improvement:(oldMs-newMs)/oldMs}));
}finally{await Promise.all([old.end(),fresh.end(),fallback.end()]);}

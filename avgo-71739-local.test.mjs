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
 const w=new Worker(new URL('./worker-harness-71726.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+version+'.js',import.meta.url).href,parallel:false,cores:2}});
 function send(m){return new Promise((resolve,reject)=>{const done=()=>{w.off('message',on);w.off('error',fail)},fail=e=>{done();reject(e)},on=r=>{if(r.type==='progress')return;done();if(r.type==='error')reject(Error(r.message));else resolve(r.result)};w.on('message',on);w.on('error',fail);w.postMessage(m);});}
 return {send,end:()=>w.terminate()};
}

import {makeLand} from './core-71726.js';
import {withIslandProtection} from './land-protection-71739.js';
const land=makeLand(withIslandProtection(JSON.parse(fs.readFileSync('land10.json'))));
const a=create('71738'),b=create('71739'),config={variant:0,quality:'max',global:false,smart:true,race:true};
try{
 const boat={...boats.class40,sail:'auto',simulationSpeed:1,speedFactor:1};
 const options={start:{lat:36.095,lon:22.975},targets:[{lat:36.095,lon:23.025}],departure,boat,steeringMode:'auto',avoid:true,step:5,maxTime:departure+24*H,quality:'max',routeStrategy:'race',tacticalOptimizer:true};
 const context={manifest:forecast,frames,calibration,options,referenceBytes:bytes};
 await Promise.all([a.send({type:'setup',context,avoid:true}),b.send({type:'setup',context,avoid:true})]);
 const [x,y]=await Promise.all([a.send({type:'run',id:1,config}),b.send({type:'run',id:1,config})]);
 const crosses=r=>r.path.some((p,i)=>i>0&&land.segment(r.path[i-1],p));
 console.log('Original',x.partial,x.path.length,crosses(x),'corrected',y.partial,y.path.length,crosses(y));
 assert.equal(x.partial,false);assert.equal(crosses(x),true);assert.equal(y.partial,false);assert.equal(crosses(y),false);
 console.log('PASS actual worker reroutes around Avgo');
 const v=await b.send({type:'command-audit',id:2,result:y});
 console.log('Command audit',v.commandAudit?.checked,'crosses',crosses(v));
 assert.equal(v.commandAudit.checked,true);assert.equal(crosses(v),false);
 console.log('PASS final executable route avoids island');
}finally{await a.end();await b.end()}

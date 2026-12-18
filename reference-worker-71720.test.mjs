import {Worker} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {boats,speed} from './core-7165.js';
import {loadReference} from './reference-714.js';
const ref=process.argv[2];if(!ref)throw Error('Provide user-owned local reference input');
const bytes=readFileSync(ref);await loadReference(bytes);
const H=3600000,departure=Date.UTC(2026,0,1,1);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast=(run,init)=>({run_id:run,init_time:new Date(init).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(init+hour*H).toISOString()}))});
const manifest=forecast('current',departure-H),previous=forecast('previous',departure-4*H);
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85}
const frames=manifest.steps.map(()=>f),calibration={windFactor:1,windOffset:0,speedFactor:1};
function worker(file){
 const url=new URL(file,import.meta.url).href;
 const w=new Worker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url,parallel:file.includes('71720')}});
 function send(m){return new Promise((resolve,reject)=>{let timer=setTimeout(()=>{cleanup();reject(Error('worker timeout '+m.type))},90000);const cleanup=()=>{clearTimeout(timer);w.off('message',receive);w.off('error',fail)};const receive=r=>{if(r.type==='progress')return;cleanup();resolve(r)};const fail=e=>{cleanup();reject(e)};w.on('message',receive);w.on('error',fail);w.postMessage(m)})}
 return {send,end:()=>w.terminate()};
}
const makeOpts=(boat)=>({start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.03,lon:.05},b:{lat:.03,lon:.05}},...(process.argv.includes('--gates')?[{type:'gate',a:{lat:-.03,lon:.09},b:{lat:.03,lon:.09}}]:[{lat:0,lon:.09}])],departure,boat:{...boat,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'fast'});
const config={variant:0,quality:'fast',global:true,smart:true,race:true};
let counts={setup:0,race:0,endurance:0,adaptive:0,points:0,enduranceEvaluated:0,adaptiveEvaluated:0,audits:0,confirmed:0};
const w=worker('./router-worker-71720.js'),old=worker('./router-worker-71714.js');
try{
 const options=makeOpts(boats.class40),context={manifest,frames,calibration,options};
 assert.equal((await w.send({type:'setup',context,avoid:false})).type,'error');
 assert.equal((await w.send({type:'run',id:0,config})).type,'error');
 assert.equal((await w.send({type:'setup',context:{...context,referenceBytes:new Uint8Array([0,1,2])},avoid:false})).type,'error');
 for(const boat of Object.values(boats)){
  const options=makeOpts(boat),ctx={manifest,frames,calibration,options,referenceBytes:bytes};
  const ready=await w.send({type:'setup',context:ctx,avoid:false});assert.equal(ready.type,'ready');assert.equal(ready.result.referenceActive,true);counts.setup++;assert.equal((await old.send({type:'setup',context:ctx,avoid:false})).type,'ready');
  const pair=await w.send({type:'run-pair',id:100,configs:[config,{...config,smart:false,race:false,global:false}]});
 assert.equal(pair.type,'run-pair-result',pair.message);assert.ok(pair.result.every(x=>x.ok),JSON.stringify(pair.result.map(x=>x.error)));const race={type:'result',result:pair.result[0].result};
 const classic=await old.send({type:'run',id:1,config:{...config,smart:false,race:false,global:false}});assert.equal(classic.type,'result');assert.deepEqual(pair.result[1].result.path,classic.result.path);assert.equal(race.type,'result',race.message);assert.equal(race.result.partial,false);assert.equal(race.result.path.filter(p=>p.finished).length,2);counts.race++;const audited=await w.send({type:'command-audit',id:10,result:race.result,robust:false});assert.equal(audited.type,'command-audit-result',audited.message);assert.equal(audited.result.commandAudit.checked,true,boat.name+' race '+JSON.stringify(audited.result.commandAudit));counts.audits++;if(audited.result.commandAudit.checked)counts.confirmed++;else if(process.env.AUDIT_DETAILS)console.log(JSON.stringify({boat:boat.name,id:audited.id,audit:audited.result.commandAudit}));if(audited.result.commandAudit.adopted){assert.equal(audited.result.path.filter(p=>p.finished).length,2);assert.ok(audited.result.path.at(-1).time<=race.result.path.at(-1).time+60000);}const challenge=await w.send({type:'stall-rescue',id:12,result:audited.result,previous:{manifest:previous,frames}});assert.equal(challenge.type,'stall-rescue-result',challenge.message);assert.deepEqual(challenge.result,audited.result);const oldRace=await old.send({type:'run',id:1,config});assert.equal(oldRace.type,'result');assert.deepEqual(race.result.path,oldRace.result.path);
  for(const p of race.result.path.slice(1)){if(!Number.isFinite(p.bsp)||!Number.isFinite(p.twa))continue;assert.ok(Math.abs(p.bsp-speed(p.tws,p.twa,options.boat))<1e-6,`speed ${boat.name}`);counts.points++}
  for(const adaptive of [false,true]){
   const r=await w.send({type:'endurance',id:adaptive?3:2,adaptive,result:race.result,candidates:[],previous:{manifest:previous,frames},strategicScan:null});
   const o=await old.send({type:'endurance',id:adaptive?3:2,adaptive,result:oldRace.result,candidates:[],previous:{manifest:previous,frames},strategicScan:null});assert.equal(o.type,'endurance-result');assert.equal(r.type,'endurance-result',r.message);if(adaptive&&r.result.ok){const e=r.result.metadata,chosen=e.rows.find(x=>x.id===e.selectedId);assert.ok(e.finishPolicy);assert.ok(chosen.finishEligible);assert.ok(chosen.worstFinish<=Math.min(...e.rows.map(x=>x.worstFinish))+60000);}else if(r.result.ok){const e=r.result.metadata;assert.ok(e.finishPolicy);const picked=e.rows.find(x=>x.id===e.selectedId);assert.ok(picked.finishEligible);assert.equal(e.finishPolicy.mode,'current-gfs-first');assert.ok(picked.scenarios.at(-1).eta<=Math.min(...e.rows.map(x=>x.scenarios.at(-1).eta))+60000);assert.equal(r.result.result.path.filter(p=>p.finished).length,2);}if(adaptive){assert.deepEqual(r.result.result.path,o.result.result.path);assert.deepEqual(r.result.metadata,o.result.metadata);}assert.equal(r.result.result.partial,false);if(adaptive){counts.adaptive++;if(r.result.ok)counts.adaptiveEvaluated++;}else{counts.endurance++;if(r.result.ok)counts.enduranceEvaluated++;}
   const audited=await w.send({type:'command-audit',id:11,result:r.result.result,robust:true});assert.equal(audited.type,'command-audit-result',audited.message);assert.equal(audited.result.commandAudit.checked,true,boat.name+' robust '+JSON.stringify(audited.result.commandAudit));assert.equal(audited.result.path.filter(p=>p.finished).length,2);const challenge=await w.send({type:'stall-rescue',id:13,result:audited.result,previous:{manifest:previous,frames}});assert.equal(challenge.type,'stall-rescue-result',challenge.message);assert.deepEqual(challenge.result,audited.result);counts.audits++;if(audited.result.commandAudit.checked)counts.confirmed++;else if(process.env.AUDIT_DETAILS)console.log(JSON.stringify({boat:boat.name,id:audited.id,audit:audited.result.commandAudit}));for(const p of r.result.result.path.slice(1)){if(!Number.isFinite(p.bsp)||!Number.isFinite(p.twa))continue;assert.ok(Math.abs(p.bsp-speed(p.tws,p.twa,options.boat))<1e-6,`speed ${boat.name}`);counts.points++}
  }
 }
 assert.equal((await w.send({type:'setup',context,avoid:false})).type,'error');
 assert.equal((await w.send({type:'run',id:0,config})).type,'error');
}finally{await w.end();await old.end()}
const a=worker('./route-alert-worker-7175.js');
try{
 const r=await a.send({manifest,frames,calibration,options:makeOpts(boats.class40)});assert.equal(r.ok,false);assert.match(r.reason,/WASM/);
}finally{await a.end()}
console.log(JSON.stringify({counts,result:'PASS: separate workers, missing/corrupt blocked, all classes and strategies, route point speed reference consistency, prior reference cannot mask later missing setup'}));

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Worker} from 'node:worker_threads';
import {loadReference} from './reference-714.js';
import {boats,integrateCommand} from './core-71750.js';
import {makeRouteReference} from './route-compare-71714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {evaluateOpportunity} from './route-alert-71766.js';
import {saveAlertHistory,readAlertHistory} from './route-memory-71766.js';
import {shouldAlert,shouldCheck,CHECK_INTERVAL,MIN_GAIN,estimatedContinuation} from './route-alert-7170.js';
import {choosePrecisionBaseline} from './precision-716.js';
import {fastestStrategic} from './strategic-search-71714.js';
import {firstRouteStall} from './stall-rescue-71718.js';
const bytes=fs.readFileSync(process.argv[2]);await loadReference(bytes);
const H=3600000,departure=Date.UTC(2026,0,1,1);
const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true};
const encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
const forecast=(run,init)=>({run_id:run,init_time:new Date(init).toISOString(),grid,encoding,steps:[0,3,6,12,24,48].map(hour=>({hour,valid_time:new Date(init+hour*H).toISOString()}))});
const manifest=forecast('current',departure-H),prevManifest=forecast('previous',departure-4*H);
const f=new Uint8Array(encoding.raw_byte_length);for(let i=0;i<f.length;i+=2){f[i]=128;f[i+1]=85;}
const frames=manifest.steps.map(()=>f),previous={manifest:prevManifest,frames},calibration={windFactor:1,windOffset:0,speedFactor:1};
const wind=makeCalibratedWind(manifest,frames,calibration);
function worker(v,trace=[]){
 const w=new Worker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+v+'.js',import.meta.url).href,parallel:true}});
 let id=0;
 const request=(m,expected)=>new Promise((resolve,reject)=>{
  trace.push(m.type);
  const cleanup=()=>{w.off('message',on);w.off('error',error);w.off('exit',exit);};
  const error=e=>{cleanup();reject(e);};const exit=c=>error(Error('Exit '+c));
  const on=d=>{if(d.type==='progress')return;cleanup();if(d.type==='error')return reject(Error(d.message));assert.equal(d.type,expected);resolve(d.result);};
  w.on('message',on);w.on('error',error);w.on('exit',exit);w.postMessage({...m,id:++id});
 });
 return {request,end:()=>w.terminate()};
}
function detour(options){
 let p={...options.start,time:departure,total:0},path=[p];
 for(const [leg,target] of options.targets.entries()){
  for(const [h,mins] of leg===0?[[45,5],[90,150]]:[[90,150]]){
   const z=integrateCommand(p,{mode:'HDG',h},mins,wind,options.boat,null,target,true);
   assert.ok(z?.samples?.length);
   path.push(...z.samples.map((a,i)=>({...a,mode:'HDG',hdg:h,actualHdg:h,leg,finished:z.finish&&i===z.samples.length-1,gateCrossed:z.finish&&i===z.samples.length-1,total:p.total+a.nm})));
   p=path.at(-1);if(z.finish)break;
  }
  assert.ok(p.finished);
 }
 return makeRouteReference({path},options.targets,departure);
}
const cases=['race','endurance','adaptive'];
for(const routeStrategy of cases){
 const options={start:{lat:0,lon:0},targets:[{type:'gate',a:{lat:-.08,lon:.05},b:{lat:.08,lon:.05}},{type:'gate',a:{lat:-.08,lon:.09},b:{lat:.08,lon:.09}}],departure,boat:{...boats.class40,sail:'auto',simulationSpeed:1,speedFactor:1},steeringMode:'auto',avoid:false,step:5,maxTime:departure+24*H,quality:'fast',tacticalOptimizer:true,routeStrategy};
 const reference=detour(options),before=JSON.stringify(reference),trace=[],w=worker('71766',trace);
 const prev=routeStrategy==='race'?null:previous,payload={manifest,frames,calibration,options,config:{quality:'fast',race:true},reference,referenceBytes:bytes,previous:prev};
 let audited;
 try{
  const result=await evaluateOpportunity(async(m,k)=>{const r=await w.request(m,k);if(m.type==='command-audit'){assert.ok(Array.isArray(m.history));assert.ok(Array.isArray(m.routeHistory));assert.ok(Array.isArray(m.alertHistory));audited=r;}return r;},payload);
  assert.ok(result.ok,JSON.stringify(result));assert.ok(result.candidate?.commandAudit?.checked);assert.equal(result.candidate.path.at(-1).time,result.newEta);const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};const saved=saveAlertHistory(storage,[],result.candidate,options);assert.ok(saved.saved);assert.equal(readAlertHistory(storage).length,1);assert.equal(result.marks,2);assert.equal(result.newEta,audited.path.at(-1).time);assert.ok(audited.commandAudit.checked);assert.ok(result.deltaMs>MIN_GAIN);
  assert.ok(trace.includes('run-pair')&&trace.includes('precision')&&trace.includes('tactical')&&trace.includes('strategic')&&trace.includes('command-audit')&&trace.includes('monitor-compare'));
  assert.equal(trace.includes('endurance'),routeStrategy!=='race');
  assert.equal(JSON.stringify(reference),before);
  // A candidate with the same or worse ETA must not cause a notification.
  assert.equal(shouldAlert(0,null,'current',1,departure),false);
  assert.equal(shouldAlert(MIN_GAIN-1,null,'current',1,departure),false);
  assert.equal(shouldAlert(result.deltaMs,null,'current',1,departure),true);
  assert.equal(shouldCheck({forecast:'current',planId:1,time:departure},departure+CHECK_INTERVAL-1,'current',1),false);
  assert.equal(shouldCheck({forecast:'current',planId:1,time:departure},departure+1,'new',1),true);
  // A command-audit failure cannot alert: the actual final candidate is checked.
  const refused=await w.request({type:'monitor-compare',reference,result:{...audited,commandAudit:{checked:false}}},'monitor-compare-result').catch(()=>null);
  assert.equal(refused,null);
  console.log(JSON.stringify({routeStrategy,deltaSec:result.deltaMs/1000,marks:result.marks,trace}));
 }finally{await w.end();}
}
console.log('PASS background strategy stages, real detour gain, all marks, no mutation, minimum gain, new forecast schedule, reject unverified candidate');

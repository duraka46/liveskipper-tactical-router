import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Worker} from 'node:worker_threads';
import {performance} from 'node:perf_hooks';
const [ref,dir,...names]=process.argv.slice(2);
assert.ok(ref&&dir);
const bytes=fs.readFileSync(ref);
const targets=names.length?names:['liveskipper-debug (1)(20261218-123327).json','liveskipper-debug (1)(20261218-104856).json','debugworldtour.json'];
function worker(version,{parallel=true,failChild=false}={}){
 const w=new Worker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-'+version+'.js',import.meta.url).href,parallel,failChild}});
 const send=m=>new Promise((resolve,reject)=>{
  const done=()=>{w.off('message',message);w.off('error',error);w.off('exit',exit);};
  const message=r=>{if(r.type==='progress')return;done();if(r.type==='error')reject(Error(r.message));else resolve(r.result);};
  const error=e=>{done();reject(e);};const exit=c=>error(Error('Exit '+c));
  w.on('message',message);w.on('error',error);w.on('exit',exit);w.postMessage(m);
 });
 return {send,end:()=>w.terminate()};
}
function snapshot(name){
 const d=JSON.parse(fs.readFileSync(dir+'/'+name)),{rows,cols,frames:crop}=d.crop,g=d.forecast.grid;
 const frames=crop.map(s=>{const b=Buffer.from(s,'base64'),f=new Uint8Array(g.width*g.height*2).fill(128);let i=0;for(const y of rows)for(const x of cols){const k=(y*g.width+x)*2;f[k]=b[i++];f[k+1]=b[i++];}return f;});
 return {context:{manifest:d.forecast,frames,calibration:d.calibration,options:d.options,referenceBytes:bytes},result:d.result};
}
async function calculate(version,s,flags){
 const w=worker(version,flags);
 try{
  const {context,result}=s;const t=performance.now();
  await w.send({type:'setup',context,avoid:context.options.avoid});
  const a=performance.now();
  const r=await w.send({type:'command-audit',id:10,result,alternatives:[]});
  return {r,ms:performance.now()-a,total:performance.now()-t};
 }finally{await w.end();}
}
function stripTiming(value){
 if(Array.isArray(value))return value.map(stripTiming);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k])=>k!=='elapsedMs').map(([k,v])=>[k,stripTiming(v)]));
 return value;
}
for(const name of targets){
 const s=snapshot(name);
 const old=await calculate('71722',s);
 const now=await calculate('71723',s);
 assert.ok(old.r.commandAudit?.checked,name+' baseline not verified');
 assert.deepEqual(now.r.path,old.r.path,name+' physical trajectory changed');
 assert.deepEqual(stripTiming(now.r),stripTiming(old.r),name+' result changed');
 const row={name,boat:s.context.options.boat.name,oldMs:Math.round(old.ms),newMs:Math.round(now.ms),gainPct:+((1-now.ms/old.ms)*100).toFixed(1),marks:now.r.commandAudit.marks,eta:now.r.path.at(-1).time,windows:now.r.checkpointTactics?.tested??0};
 console.log(JSON.stringify(row));
 if(process.env.TEST_FALLBACK==='1'){
  const fallback=await calculate('71723',s,{parallel:true,failChild:true});
  assert.deepEqual(stripTiming(fallback.r),stripTiming(old.r));
  console.log('fallback PASS '+name);
 }
}

import fs from 'node:fs';import assert from 'node:assert/strict';import {Worker} from 'node:worker_threads';
import {loadReference} from './reference-714.js';
import {makeLand} from './core-71714.js';
import {makeCalibratedWind} from './weather-71714.js';
import {auditPrintedSchedule,repairExecutablePlan,displayedGroups} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
const [ref,dir,...names]=process.argv.slice(2),bytes=fs.readFileSync(ref);await loadReference(bytes);
const land=makeLand(JSON.parse(fs.readFileSync(new URL('./land10.json',import.meta.url))));
for(const name of names){
 const d=JSON.parse(fs.readFileSync(dir+'/'+name)),{rows,cols,frames:crop}=d.crop,g=d.forecast.grid,rr=new Set(rows),cc=new Set(cols);
 const frames=crop.map(s=>{const b=Buffer.from(s,'base64'),f=new Uint8Array(g.width*g.height*2).fill(128);let i=0;for(const y of rows)for(const x of cols){const k=(y*g.width+x)*2;f[k]=b[i++];f[k+1]=b[i++]}return f});
 const exact=makeCalibratedWind(d.forecast,frames,d.calibration),wind=(lat,lon,t)=>{const y=Math.floor((lat-g.lat0)/g.dlat),x=Math.floor(((lon-g.lon0)%360+360)%360/g.dlon);return rr.has(y)&&rr.has(y+1)&&cc.has(x)&&cc.has((x+1)%g.width)?exact(lat,lon,t):null};
 const opts={...d.options,wind,land};
 let base=d.result,checked=await auditPrintedSchedule(base,opts),repaired=false;
 if(!checked.checked){base=await repairExecutablePlan(base,opts)??await repairExecutablePlan(base,opts,{wide:true});assert.ok(base);checked=await auditPrintedSchedule(base,opts);repaired=true;}
 assert.ok(checked.checked,JSON.stringify(checked));base={...base,commandAudit:checked};
 const w=new Worker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url:new URL('./router-worker-71725.js',import.meta.url).href,parallel:true}});
 function send(m){return new Promise((resolve,reject)=>{const cleanup=()=>{w.off('message',on);w.off('error',error);w.off('exit',exit);};const error=e=>{cleanup();reject(e);},exit=code=>error(Error('Exit '+code)),on=r=>{if(r.type==='progress'){console.log(name,r.progress.phase,r.progress.tested,r.progress.total);return;}cleanup();if(r.type==='error')reject(Error(r.message));else resolve(r.result);};w.on('message',on);w.on('error',error);w.on('exit',exit);w.postMessage(m);});}
 try{
  await send({type:'setup',context:{manifest:d.forecast,frames,calibration:d.calibration,options:d.options,referenceBytes:bytes},avoid:d.options.avoid});
  const t=performance.now(),r=await send({type:'verify-tactics',id:1,result:base}),ms=performance.now()-t;
  const audit=await auditPrintedSchedule(r,opts);
  assert.ok(audit.checked&&audit.maxDriftNM<=.01&&audit.marks===opts.targets.length,JSON.stringify(audit));assert.ok(r.path.at(-1).time<=base.path.at(-1).time);if(r.path.at(-1).time<base.path.at(-1).time)assert.ok(betterManeuver(r,base,base).accept);
  console.log('FINAL',JSON.stringify({name,repaired,ms:Math.round(ms),deltaMs:base.path.at(-1).time-r.path.at(-1).time,marks:audit.marks,commands:[displayedGroups(base.path).length,displayedGroups(r.path).length],finalTactics:r.finalTactics,tactical:r.extendedTactics,corridor:r.corridorSearch}));
 }finally{await w.terminate();}
}

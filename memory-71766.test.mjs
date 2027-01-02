import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {boats,integrateCommand} from './core-71750.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {stableHistoryRecord} from './stable-history-71761.js';
import {saveAlertHistory,readAlertHistory,protectAlertHistory,retainAlertHistory,ALERT_HISTORY_KEY} from './route-memory-71766.js';
import {olderForecast} from './forecast-order-71766.js';
import {xmasWhale} from './whale-71757.js';
await loadReference(await fs.readFile(process.argv[2]));
const start={lat:0,lon:0}, departure=Date.UTC(2026,11,21,10), H=3600000, targets=[{type:'gate',a:{lat:-.2,lon:.06},b:{lat:.2,lon:.06}},{type:'gate',a:{lat:-.2,lon:.1},b:{lat:.2,lon:.1}}];
const wind=()=>({tws:20,twd:0}),eta=r=>r.path.at(-1).time;
function plan(o,detour=0){let p={...o.start,time:o.departure,total:0},path=[p];
 for(const [leg,g] of o.targets.entries()){
  for(const [h,min] of leg===0&&detour?[[45,detour],[90,300]]:[[90,300]]){
   const z=integrateCommand(p,{mode:'HDG',h},min,o.wind,o.boat,o.land,g,true);assert.ok(z?.samples?.length);
   path.push(...z.samples.map((a,i)=>({...a,mode:'HDG',hdg:h,actualHdg:h,leg,finished:z.finish&&i===z.samples.length-1,gateCrossed:z.finish&&i===z.samples.length-1,total:p.total+a.nm})));p=path.at(-1);if(z.finish)break;
  }assert.ok(p.finished);
 }
 return {path,partial:false,completedLegs:o.targets.length,iso:[]};
}
const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const current={run_id:'2026122106',published_at:'2026-12-21T10:15:00Z',steps_count:57};
assert(olderForecast({run_id:'2026122100',published_at:'2026-12-21T10:25:00Z',steps_count:57},current));
assert(!olderForecast(current,{run_id:'2026122100',published_at:'2026-12-21T04:45:00Z',steps_count:57}));
assert(olderForecast({...current,published_at:'2026-12-21T10:10:00Z'},current));
assert(!olderForecast({...current,published_at:'2026-12-21T10:16:00Z'},current));
assert(olderForecast({...current,steps_count:40},current));assert(!olderForecast({...current,steps_count:58},current));
console.log('PASS forecast order: new early run, older run, same-run revision, partial rollback');
for(const [id,b] of Object.entries({...boats,xmaswhale:xmasWhale})){
 const o={start,departure,targets,boat:{...b,sail:'auto',simulationSpeed:1,speedFactor:1},wind,land:null,maxTime:departure+24*H,steeringMode:'auto',routeStrategy:'race',etaFirst:true,step:5};
 const fast=plan(o),slow=plan(o,8);fast.commandAudit=await verifyFinal(fast,o);slow.commandAudit=await verifyFinal(slow,o);
 assert(fast.commandAudit.checked,`${id} fast ${JSON.stringify(fast.commandAudit)}`);assert(slow.commandAudit.checked,`${id} slow`);assert(eta(fast)<eta(slow),`${id} fixture not faster`);
 const s=saveAlertHistory(storage,[],fast,o);assert(s.saved);assert.equal(readAlertHistory(storage).length,1);
 const history=readAlertHistory(storage),raw=JSON.stringify(slow);
 const improved=await protectAlertHistory(slow,o,{routeHistory:[],alertHistory:history});
 assert.equal(JSON.stringify(slow),raw);assert(improved.commandAudit.checked);assert(eta(improved)<=eta(fast)+1,`${id} expected original ETA`);assert(improved.alertHistoryAudit?.status==='adopted');
 const winner=await protectAlertHistory(fast,o,{alertHistory:[stableHistoryRecord(slow,targets,o.boat)]});assert.equal(winner,fast);
 const none=await protectAlertHistory(slow,o,{alertHistory:[],routeHistory:[]});assert.equal(none,slow);
 const other=await protectAlertHistory(slow,{...o,boat:{...o.boat,name:'other'}},{alertHistory:history});assert.equal(other,slow);
 const rejected=saveAlertHistory(storage,history,{...fast,commandAudit:{checked:false}},o);assert(!rejected.saved);assert.equal(rejected.history,history);
 console.log('PASS',id,'gain seconds',Math.round((eta(slow)-eta(improved))/1000));
}
// A saved ETA is NOT a valid promise after a GFS or position change.
const o={start,departure,targets,boat:{...boats.vor65,sail:'auto',simulationSpeed:1,speedFactor:1},wind,land:null,maxTime:departure+24*H,steeringMode:'auto',routeStrategy:'race',etaFirst:true,step:5};
const fast=plan(o);fast.commandAudit=await verifyFinal(fast,o);const record=stableHistoryRecord(fast,targets,o.boat);
const changed={...o,wind:()=>({tws:12,twd:0})},slow=plan(changed,8);slow.commandAudit=await verifyFinal(slow,changed);
const recomputed=await protectAlertHistory(slow,changed,{alertHistory:[record]});assert(recomputed.commandAudit.checked);assert(eta(recomputed)>eta(fast));assert(eta(recomputed)<=eta(slow));assert((await verifyFinal(recomputed,changed)).checked);
assert.equal(await protectAlertHistory(slow,{...changed,targets:[{...targets[0],a:{lat:-.2,lon:.07},b:{lat:.2,lon:.07}},targets[1]]},{alertHistory:[record]}),slow);
assert.equal(await protectAlertHistory(slow,{...changed,land:{point:()=>true,segment:()=>true}},{alertHistory:[record]}),slow);
assert.equal(await protectAlertHistory(slow,{...changed,cancel:()=>true},{alertHistory:[record]}),slow);
console.log('PASS changed forecast replay, incompatible marks, collision, cancelled audit');

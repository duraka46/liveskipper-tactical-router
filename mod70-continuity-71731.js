// Treat an earlier audited route as a candidate, never as a cached ETA.
// Recover its remaining commands from the real current position and run
// the same integer-command integrator, gate checks and current forecast.
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {distance,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
const H=3600000,eta=r=>r.path.at(-1).time,MAX_RECORDS=3,MAX_NODES=20000;
export const continuityKey='ls-mod70-plan-history-71731';
export function continuityRecord(result,targets,boat){
 if(boat?.name!=='MOD70'||!result?.commandAudit?.checked||result.partial)return null;
 const ref=makeRouteReference(result,targets);if(!ref)return null;
 const keys=['lat','lon','time','total','hdg','actualHdg','mode','signed','leg','finished','bsp','twa','tws','twd'];
 return {version:1,boat:'MOD70',marks:ref.marks,path:result.path.map(p=>Object.fromEntries(keys.filter(k=>p[k]!==undefined).map(k=>[k,p[k]])))};
}
const same=(a,b)=>a?.type==='gate'&&b?.type==='gate'?
 (distance(a.a,b.a)<.00002&&distance(a.b,b.b)<.00002)||(distance(a.a,b.b)<.00002&&distance(a.b,b.a)<.00002):
 a?.type!=='gate'&&b?.type!=='gate'&&!!a?.buoy===!!b?.buoy&&Number.isFinite(a?.lat)&&Number.isFinite(b?.lat)&&distance(a,b)<.00002;
export function retainRecord(history,record){
 if(!record)return history;
 const id=r=>[r.path[0].time,eta(r),r.path[0].lat,r.path[0].lon].join(':');
 return [record,...history.filter(r=>r?.path?.length&&id(r)!==id(record))].slice(0,MAX_RECORDS);
}
export function continuitySeeds(record,o){
 if(o.boat?.name!=='MOD70'||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||record?.version!==1||record.boat!=='MOD70'||!Array.isArray(record.path)||record.path.length>MAX_NODES||!Array.isArray(record.marks)||!o.targets?.length)return [];
 const offset=record.marks.length-o.targets.length;
 if(offset<0||o.targets.some((g,i)=>!same(g,record.marks[i+offset])))return [];
 const p=record.path,valid=makeRouteReference({path:p},record.marks);
 if(!valid||!Number.isFinite(o.departure)||!Number.isFinite(o.start?.lat)||!Number.isFinite(o.start?.lon))return [];
 // A nearby old node on the same remaining leg, within six hours of the
 // actual clock, cannot jump past a gate or to a distant loop in the route.
 const near=p.map((q,i)=>({i,dist:distance(o.start,q),time:q.time})).filter(q=>q.i>0&&p[q.i].leg===offset&&!p[q.i].finished&&Math.abs(q.time-o.departure)<=6*H&&q.dist<=5).sort((a,b)=>a.dist-b.dist||Math.abs(a.time-o.departure)-Math.abs(b.time-o.departure))[0];
 if(!near)return [];
 const out=[];
 for(const i of [near.i,near.i+1]){
  if(i>=p.length||p[i].leg!==offset||p[i-1].finished&&i!==1)continue;
  const j=i-1,shift=o.departure-p[j].time;
  const tail=p.slice(i).map(q=>({...q,time:q.time+shift,total:q.total-p[j].total,leg:q.leg-offset}));
  if(tail[0]?.time<=o.departure||tail.some(q=>!Number.isFinite(q.total)))continue;
  out.push({path:[{...o.start,time:o.departure,total:0},...tail],partial:false,completedLegs:o.targets.length,remaining:0,iso:[]});
 }
 return out;
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function selectContinuity(base,o,{history=[],scenarios=[],progress=()=>{}}={}){
 if(o.boat?.name!=='MOD70'||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!history.length||!base?.path?.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,trials:[]},old=[];
 const robust=o.routeStrategy==='adaptive';
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 const tasks=history.slice(0,MAX_RECORDS).flatMap(r=>continuitySeeds(r,o).map(seed=>({seed,departure:r.path[0].time})));
 if(!tasks.length)return base;
 let winner=base;
 for(const {seed,departure} of tasks){
  if(o.cancel?.())return base;
  report.tested++;progress({phase:'mod70-continuity',tested:report.tested,total:tasks.length});
  const row={referenceDeparture:departure};report.trials.push(row);
  let q;try{q=await repairExecutablePlan(seed,o)??await repairExecutablePlan(seed,o,{wide:true});}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.gainMs=eta(base)-eta(q);
  if(winner.commandAudit?.checked&&!winner.partial&&!betterManeuver(q,winner,winner).accept){row.status='not-faster';continue;}
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||a.marks!==o.targets.length||a.maxDriftNM>.01||distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  row.status='verified';report.verified++;
  winner={...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(o.cancel?.())return base;
 if(winner!==base){
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,continuity:report};
}

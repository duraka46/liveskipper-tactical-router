// Final continuity guard: preserve a small per-race library of audited plans.
// Previous paths are hypotheses, never cached ETAs. Reconstruct the remaining
// whole-degree commands on the current boat, wind and land mask, then audit.
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {repairExecutablePlan,auditPrintedSchedule,displayedGroups} from './commands-71715.js';
import {distance,lonNorm,routeRisk} from './core-71740.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {checkGateDirections} from './gate-direction-71740.js';
const H=3600000,M=60000,eta=r=>r.path.at(-1).time,MAX_RECORDS=3,MAX_NODES=20000;
export const routeHistoryKey='ls-confirmed-route-history-71742';
const compatible=o=>o.boat?.name&&o.boat.name!=='MOD70'&&o.steeringMode!=='twa';
const copy=p=>Object.fromEntries(['lat','lon','time','total','hdg','actualHdg','mode','signed','leg','finished','bsp','twa','tws','twd'].filter(k=>p[k]!==undefined).map(k=>[k,p[k]]));
export function routeHistoryRecord(result,targets,boat){
 if(!compatible({boat})||!result?.commandAudit?.checked||result.partial||!checkGateDirections(result,targets).ok)return null;
 const ref=makeRouteReference(result,targets);if(!ref)return null;
 // Preserve all command boundaries and gate crossings; keep intermediate
 // points for accurate geometrical rejoin, without storing isochrones.
 const keep=new Set([0]);for(const g of displayedGroups(result.path)){keep.add(g.first);keep.add(g.last);}
 let last=result.path[0].time;
 const p=result.path.filter((q,i)=>{if(keep.has(i)||q.time-last>=15*M){last=q.time;return true;}return false;}).map(copy);
 if(!makeRouteReference({path:p},ref.marks))return null;
 return {version:1,boat:boat.name,marks:ref.marks,path:p};
}
const id=r=>[r.boat,r.path[0].time,eta(r),r.path[0].lat,r.path[0].lon].join(':');
export function retainRouteHistory(history,record){
 if(!record)return history;
 const rows=[record,...history.filter(r=>r?.path?.length&&id(r)!==id(record))];
 if(rows.length<=MAX_RECORDS)return rows;
 // Two recent plans plus a distinct geographic alternative. Compare
 // overlapping early tracks, not obsolete arrival times.
 const at=(path,t)=>{let lo=0,hi=path.length-1;if(t<path[0].time||t>path[hi].time)return null;while(hi-lo>1){const m=(lo+hi)>>1;if(path[m].time<=t)lo=m;else hi=m;}const a=path[lo],b=path[hi],f=(t-a.time)/Math.max(1,b.time-a.time);return {lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)};};
 const separation=(r,q)=>{if(r.boat!==q.boat)return -1;let d=0;const start=Math.max(r.path[0].time,q.path[0].time);for(let t=start;t<=start+12*H;t+=H){const a=at(r.path,t),b=at(q.path,t);if(a&&b)d=Math.max(d,distance(a,b));}return d;};
 const recent=rows.slice(0,2),others=rows.slice(2).map(r=>({r,score:Math.min(...recent.map(q=>separation(r,q)))})).sort((a,b)=>b.score-a.score);
 return [...recent,others[0].r];
}
const same=(a,b)=>a?.type==='gate'&&b?.type==='gate'?
 (distance(a.a,b.a)<.00002&&distance(a.b,b.b)<.00002)||(distance(a.a,b.b)<.00002&&distance(a.b,b.a)<.00002):
 a?.type!=='gate'&&b?.type!=='gate'&&!!a?.buoy===!!b?.buoy&&Number.isFinite(a?.lat)&&Number.isFinite(b?.lat)&&distance(a,b)<.00002;
function project(s,a,b){
 const c=Math.max(.02,Math.cos(s.lat*Math.PI/180)),ax=lonNorm(a.lon-s.lon)*c,ay=a.lat-s.lat,bx=ax+lonNorm(b.lon-a.lon)*c,by=b.lat-s.lat,dx=bx-ax,dy=by-ay;
 const f=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/Math.max(1e-20,dx*dx+dy*dy)));
 return {f,dist:distance(s,{lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)}),time:a.time+(b.time-a.time)*f};
}
export function historySeed(record,o){
 if(!compatible(o)||o.cancel?.()||record?.version!==1||record.boat!==o.boat.name||!Array.isArray(record.path)||record.path.length>MAX_NODES||!Array.isArray(record.marks)||!o.targets?.length)return null;
 const p=record.path,offset=record.marks.length-o.targets.length;
 if(offset<0||o.targets.some((g,i)=>!same(g,record.marks[i+offset]))||!makeRouteReference({path:p},record.marks))return null;
 const matches=[];
 for(let i=1;i<p.length;i++){
  if(p[i].leg!==offset)continue;
  const q=project(o.start,p[i-1],p[i]);if(q.dist<=5&&Math.abs(q.time-o.departure)<=6*H)matches.push({...q,i});
 }
 if(!matches.length)return null;
 const min=Math.min(...matches.map(q=>q.dist));
 const q=matches.filter(q=>q.dist<=min+.03).sort((a,b)=>Math.abs(a.time-o.departure)-Math.abs(b.time-o.departure)||a.dist-b.dist)[0];
 let i=q.i;
 if(q.f>=1-1e-7){if(p[i].finished)return null;i++}
 if(i>=p.length||p[i].leg!==offset)return null;
 const total=p[q.i-1].total+(p[q.i].total-p[q.i-1].total)*q.f,shift=o.departure-q.time;
 const tail=p.slice(i).map(x=>({...x,time:x.time+shift,total:x.total-total,leg:x.leg-offset}));
 if(tail[0]?.time<=o.departure||tail.some(x=>!Number.isFinite(x.total)||!Number.isFinite(x.time)))return null;
 return {path:[{...o.start,time:o.departure,total:0},...tail],partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function protectPreviousRoute(base,o,{routeHistory=[],scenarios=[],progress=()=>{}}={}){
 if(!compatible(o)||o.cancel?.()||!routeHistory.length||!base?.path?.length||base.partial||!base.commandAudit?.checked)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,trials:[]},old=[];
 // Adaptive keeps its preceding-forecast safety policy; Endurance and
 // Race use latest GFS. Do not retain a path solely on its archived ETA.
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 }
 const tasks=routeHistory.slice(0,MAX_RECORDS).map(record=>({record,seed:historySeed(record,o)})).filter(x=>x.seed);
 if(!tasks.length)return base;
 let winner=base;
 for(const {record,seed} of tasks){
  if(o.cancel?.())return base;
  report.tested++;progress({phase:'route-continuity',tested:report.tested,total:tasks.length});
  const row={referenceDeparture:record.path[0].time};report.trials.push(row);
  let q;try{q=await repairExecutablePlan(seed,o)??await repairExecutablePlan(seed,o,{wide:true});}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.gainMs=eta(base)-eta(q);
  if(!betterManeuver(q,winner,winner).accept){row.status='not-faster';continue;}
  const a=await auditPrintedSchedule(q,o),gateAudit=checkGateDirections(q,o.targets);
  if(!a.checked||!gateAudit.ok||a.marks!==o.targets.length||a.maxDriftNM>.01||(o.avoid&&!a.landChecked)||distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  row.status='verified';report.verified++;
  winner={...q,risk:routeRisk(q.path,o.wind,o.boat),gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,routeContinuity:report,...(winner!==base?{alternativeHistoryRecord:routeHistoryRecord(base,o.targets,o.boat)}:{})};
}

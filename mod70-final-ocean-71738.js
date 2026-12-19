// Challenge only the last long ocean leg of a verified schedule. Earlier
// gate geometry is a fixed physical anchor, not a fictional new start.
import {challengeMacro,macroEligible,macroPolicy} from './mod70-macro-ocean-71738.js';
import {extendedTactics} from './tactical-final-71725.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {distance,targetPosition,routeRisk} from './core-71714.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
export const oceanPolicy=Object.freeze({minNM:600,minHours:24,searchMinutes:macroPolicy.interval,beam:macroPolicy.beam,maxPolishPasses:2});
export function oceanWindow(base,o){
 if(o.boat?.name!=='MOD70'||!base?.commandAudit?.checked||base.partial||!base.path?.length||!o.targets?.length||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.())return null;
 const n=o.targets.length,marks=base.path.map((p,i)=>p.finished?i:-1).filter(i=>i>0),g=o.targets[n-1];
 if(marks.length!==n||marks.at(-1)!==base.path.length-1||g.type!=='gate')return null;
 const i=n>1?marks[n-2]:0,a=base.path[i];
 if(!Number.isFinite(a.time)||!Number.isFinite(a.total)||eta(base)-a.time<oceanPolicy.minHours*H||distance(a,targetPosition(a,g))<oceanPolicy.minNM)return null;
 const opts={...o,start:{lat:a.lat,lon:a.lon},departure:a.time,targets:[g]};
 const tail={path:[{lat:a.lat,lon:a.lon,time:a.time,total:0},...base.path.slice(i+1).map(p=>({...p,leg:p.leg-(n-1),total:p.total-a.total}))],partial:false,completedLegs:1,remaining:0,iso:[]};
 if(!macroEligible(tail,opts))return null;
 return {i,a,opts,tail};
}
function safeMarks(r,o){
 const marks=r.path.filter(p=>p.finished);return marks.length===o.targets.length&&marks.every((p,i)=>{
 const g=o.targets[i];return g.type!=='gate'||Math.min(distance(p,g.a),distance(p,g.b))>=Math.min(.1,distance(g.a,g.b)*.1)-1e-8;});
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeFinalOcean(base,o,{scenarios=[],progress=()=>{},search=challengeMacro,polish=extendedTactics}={}){
 const window=oceanWindow(base,o);if(!window)return base;
 const begun=Date.now(),{i,a,opts,tail}=window,report={status:'retained',baselineEta:eta(base),savedMs:0,policy:oceanPolicy,anchorTime:a.time,anchorLeg:o.targets.length-1,passes:[]};
 const robust=o.routeStrategy==='adaptive',prior=[];
 if(robust){if(scenarios.length<2)return base;for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;prior.push({s,p});}}
 let winner=base;
 async function tryCandidate(q,row){
  if(o.cancel?.()||!q?.path?.length||q.partial||!safeMarks(q,o)||!betterManeuver(q,winner,winner).accept){row.status='retained';return false;}
  if(distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1){row.status='start-mismatch';return false;}
  const audit=await auditPrintedSchedule(q,o);
  if(!audit.checked||audit.marks!==o.targets.length||(o.avoid&&!audit.landChecked)||audit.maxDriftNM>.01){row.status='audit-failed';return false;}
  for(const {s,p} of prior){const r=await replay(q,o,s);if(!r||r.eta>p.eta){row.status='adaptive-guard';return false;}}
  row.status='adopted';row.savedMs=eta(winner)-eta(q);row.eta=eta(q);row.groups=audit.groups;
  winner={...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  return true;
 }
 const row={kind:'last-ocean-leg'};report.passes.push(row);
 try{
  tail.commandAudit=await auditPrintedSchedule(tail,opts);
  if(!tail.commandAudit.checked||(o.avoid&&!tail.commandAudit.landChecked))return base;
  const q=await search(tail,opts,{scenarios,progress:p=>progress({...p,phase:'mod70-final-ocean'})});row.search=q?.macroSearch;
  if(q?.path!==tail.path&&q?.path?.length>1){
   const path=base.path.slice(0,i+1).concat(q.path.slice(1).map(p=>({...p,leg:p.leg+o.targets.length-1,total:a.total+p.total,commands:(a.commands??0)+(p.commands??0)})));
   await tryCandidate({...base,path,partial:false,completedLegs:o.targets.length,remaining:0,iso:[]},row);
  }else row.status='retained';
 }catch{row.status='failed';}
 if(o.cancel?.())return base;
 if(winner!==base)for(let k=1;k<=oceanPolicy.maxPolishPasses;k++){
  const r={kind:'post-ocean-tactics',pass:k};report.passes.push(r);
  try{
   progress({phase:'mod70-final-ocean-polish',tested:k,total:oceanPolicy.maxPolishPasses});
   const q=await polish(winner,o,scenarios,p=>progress({...p,phase:'mod70-final-ocean-polish',pass:k,totalPasses:oceanPolicy.maxPolishPasses}));
   r.tactical=q?.extendedTactics;
   if(!await tryCandidate(q,r))break;
  }catch{r.status='failed';break;}
  if(o.cancel?.())return base;
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 if(winner!==base){report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);report.scenarios=[];for(const s of scenarios.slice(0,-1)){const p=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:p?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 return {...winner,macroSearch:base.macroSearch,extendedTactics:base.extendedTactics,macroEnsemble:base.macroEnsemble,macroOcean:report};
}

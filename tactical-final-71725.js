// Challenge the already audited route with both the original and expanded
// local search; a larger search is not presumed to be monotonic after rounding.
import {refineTacticalETA as original} from './tactical-refine-7164.js';
import {refineTacticalETA as expanded} from './tactical-refine-71725.js';
import {auditPrintedSchedule,repairExecutablePlan} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {routeRisk} from './core-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
async function replay(r,opts,s){try{const ref=makeRouteReference(r,opts.targets);if(!ref)return null;const t=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});return t.ok&&t.gateTimes?.length===opts.targets.length?t:null;}catch{return null;}}
export async function extendedTactics(base,opts,scenarios=[],progress=()=>{}){
 if(!base?.commandAudit?.checked||base.partial||opts.tacticalOptimizer===false||opts.steeringMode==='twa'||(!opts.etaFirst&&eta(base)-base.path[0].time<24*H)||opts.cancel?.())return base;
 const started=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,passes:[]};
 const robust=opts.routeStrategy==='adaptive';
 if(robust&&scenarios.length<2)return {...base,extendedTactics:{...report,status:'skipped'}};
 const prev=[];
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,opts,s);if(!r)return {...base,extendedTactics:{...report,status:'skipped'}};prev.push({s,r});}
 let winner=base;
 for(const [kind,fn,extra] of [['original',original,{}],['expanded',expanded,{tacticalTrials:1000,tacticalWindows:24,tacticalPasses:5}]]){
  if(opts.cancel?.())return base;
  progress({phase:'extended-tactics',tested:report.passes.length+1,total:2});
  const row={kind};report.passes.push(row);
  try{
   const r=await fn(base,{...opts,...extra,tacticalBudgetMs:Infinity});
   row.tested=r.tacticalETA?.tested??0;row.rawGain=eta(base)-eta(r);
   if(eta(r)>=eta(winner)-1000){row.status='not-faster';continue;}
   const q=await repairExecutablePlan(r,opts)??await repairExecutablePlan(r,opts,{wide:true});if(!q){row.status='repair-failed';continue;}
   const a=await auditPrintedSchedule(q,opts),g=betterManeuver(q,winner,base);row.savedMs=eta(base)-eta(q);
   if(!a.checked||a.marks!==opts.targets.length||a.maxDriftNM>.01||!g.accept){row.status='not-adopted';continue;}
   let ok=true;for(const {s,r:old} of prev){const x=await replay(q,opts,s);if(!x||x.eta>old.eta){ok=false;break;}}
   if(!ok){row.status='adaptive-guard';continue;}
   row.status='adopted';winner={...q,risk:routeRisk(q.path,opts.wind,opts.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }catch{row.status='failed';}
 }
 report.elapsedMs=Date.now()-started;report.savedMs=eta(base)-eta(winner);if(winner!==base)report.status='adopted';
 return {...winner,extendedTactics:report};
}

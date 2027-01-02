// Final competition of retained geometries. No steering surcharge, no previous
// forecast veto, no top-N cutoff. Every adopted schedule is independently audited.
import {distance,routeRisk} from './core-71745.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {auditPrintedSchedule,verifyAndSelectPlan,repairExecutablePlan} from './commands-71715.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const eta=r=>r.path.at(-1).time,integer=r=>r.path.slice(1).every(p=>Number.isInteger(p.hdg)&&(p.mode!=='TWA'||Number.isInteger(p.signed)));
const complete=(r,o)=>!!r?.path?.length&&!r.partial&&r.path.length>1&&r.path.filter(p=>p.finished).length===o.targets.length&&Math.abs(r.path[0].time-o.departure)<1&&distance(r.path[0],o.start)<.00001&&eta(r)<=o.maxTime+1;
function clearance(r,base,o){
 const prior=base?.commandAudit?.checked&&complete(base,o)?base.path.filter(p=>p.finished):null;
 return r.path.filter(p=>p.finished).every((p,i)=>{const g=o.targets[i];if(g.type!=='gate')return true;const m=x=>Math.min(distance(x,g.a),distance(x,g.b));return m(p)>=Math.min(.1,distance(g.a,g.b)*.1,prior?m(prior[i]):Infinity)-1e-8;});
}
export async function fastestVerified(base,o,{alternatives=[],scenarios=[],progress=()=>{}}={}){
 if(o.cancel?.()||!o.targets?.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:complete(base,o)?eta(base):null,selectedEta:null,tested:0,verified:0,skippedDuplicates:0,trials:[]};
 const seen=new Set(),rows=[];
 for(const r of alternatives){
  if(!complete(r,o))continue;
  if(r.path===base?.path)continue;
  // Exact full path signature: no geometry/time rounding during deduplication.
  const key=JSON.stringify(r.path.map(p=>[p.lat,p.lon,p.time,p.hdg,p.mode,p.signed,p.leg,p.finished]));
  if(seen.has(key)){report.skippedDuplicates++;continue;}
  seen.add(key);rows.push(r);
 }
 rows.sort((a,b)=>eta(a)-eta(b));let winner=base;
 for(const r of rows){
  if(o.cancel?.())return base;
  report.tested++;progress({phase:'eta-first',tested:report.tested,total:rows.length});
  const trial={nominalEta:eta(r)};report.trials.push(trial);
  try{
   // Verified original integer schedules already later than a verified
   // incumbent cannot become faster without a new route search.
   let candidate=r,a=await auditPrintedSchedule(r,o);
   if(!a.checked||!integer(r)||a.maxDriftNM>.01){
    candidate=await repairExecutablePlan(r,{...o,etaFirst:true})??await repairExecutablePlan(r,{...o,etaFirst:true},{wide:true});
    if(!candidate){trial.status='repair-failed';continue;}
    a=await auditPrintedSchedule(candidate,o);
   }
   const gate=checkGateDirections(candidate,o.targets);
   if(!complete(candidate,o)||!integer(candidate)||!a.checked||!gate.ok||a.maxDriftNM>.01||a.marks!==o.targets.length||(o.avoid&&!a.landChecked)||!clearance(candidate,base,o)){trial.status='invalid';continue;}
   report.verified++;trial.eta=eta(candidate);
   if(winner?.commandAudit?.checked&&complete(winner,o)&&eta(candidate)>=eta(winner)){trial.status='not-faster';continue;}
   const {rawRoute,optimizationCandidates,searchAlternatives,endurance,shortHorizon,candidates,...clean}=candidate;
   winner={...clean,risk:routeRisk(candidate.path,o.wind,o.boat),gateAudit:gate,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:report.baselineEta==null?0:eta(candidate)-report.baselineEta}};
   trial.status='adopted';
  }catch{trial.status='failed';}
 }
 if(o.cancel?.())return base;
 report.status=winner===base?'retained':'adopted';report.selectedEta=complete(winner,o)?eta(winner):null;report.savedMs=report.baselineEta!=null&&report.selectedEta!=null?report.baselineEta-report.selectedEta:0;
 if(winner!==base&&scenarios.length>1){
  const ref=makeRouteReference(winner,o.targets);report.previousForecast=[];
  for(const s of scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)}):null;report.previousForecast.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.previousForecast.push({id:s.id,ok:false});}}
 }
 report.elapsedMs=Date.now()-begun;return {...winner,fastestETA:report};
}

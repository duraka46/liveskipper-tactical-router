import {distance,routeRisk} from './core-71750.js';
import {auditPrintedSchedule,repairExecutablePlan} from './commands-71750-rank71754.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {collectRoutes,pathKey} from './route-candidates-71750.js';
const eta=r=>r.path.at(-1).time;
const integer=r=>r.path.slice(1).every(p=>Number.isInteger(p.hdg)&&(p.mode!=='TWA'||Number.isInteger(p.signed)));
const complete=(r,o)=>!!r?.path?.length&&!r.partial&&r.path.length>1&&r.path.filter(p=>p.finished).length===o.targets.length&&Math.abs(r.path[0].time-o.departure)<1&&distance(r.path[0],o.start)<.00001&&eta(r)<=o.maxTime+1;
export async function verifyFinal(r,o){
 if(!r?.path?.length)return {checked:false,status:'warning',reason:'Nema putanje za provjeru.'};
 const a=await auditPrintedSchedule(r,o);
 if(!a.checked)return a;
 if(!integer(r)||(!r.partial&&!complete(r,o))||(o.avoid&&!a.landChecked))return {...a,checked:false,status:'warning',reason:'Naredbe, polazište, oznake ili provjera kopna nisu potvrđeni.'};
 return a;
}
export async function fastestVerified(base,o,{alternatives=[],scenarios=[],progress=()=>{}}={}){
 if(o.cancel?.()||!o.targets?.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:complete(base,o)?eta(base):null,selectedEta:null,tested:0,verified:0,skippedDuplicates:0,trials:[]};
 const seen=new Set(),rows=[];
 let audit=await verifyFinal(base,o),winner=audit.checked&&!base.partial?{...base,gateAudit:audit.gateAudit,commandAudit:{...base.commandAudit,...audit,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM}}:null;
 if(winner)seen.add(pathKey(base.path));
 for(const r of collectRoutes(base,...alternatives)){
  if(!complete(r,o))continue;
  const key=pathKey(r.path);
  if(seen.has(key)){report.skippedDuplicates++;continue;}
  seen.add(key);rows.push(r);
 }
 rows.sort((a,b)=>eta(a)-eta(b));
 for(const r of rows){
  if(o.cancel?.())return base;
  report.tested++;progress({phase:'eta-first',tested:report.tested,total:rows.length});
  const trial={nominalEta:eta(r)};report.trials.push(trial);
  try{
   let candidate=r,a=await verifyFinal(r,o);
   if(!a.checked){
    candidate=await repairExecutablePlan(r,{...o,etaFirst:true})??await repairExecutablePlan(r,{...o,etaFirst:true},{wide:true});
    if(!candidate){trial.status='repair-failed';continue;}
    a=await verifyFinal(candidate,o);
   }
   if(!complete(candidate,o)||!a.checked){trial.status='invalid';continue;}
   report.verified++;trial.eta=eta(candidate);
   if(winner&&eta(candidate)>=eta(winner)){trial.status='not-faster';continue;}
   const clean=collectRoutes(candidate)[0];
   winner={...clean,risk:routeRisk(candidate.path,o.wind,o.boat),gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:report.baselineEta==null?0:eta(candidate)-report.baselineEta}};
   trial.status='adopted';
  }catch{trial.status='failed';}
 }
 if(o.cancel?.())return base;
 if(!winner){winner={...base,gateAudit:audit.gateAudit,commandAudit:{...base.commandAudit,...audit,checked:audit.checked,scheduleVerified:false}};}
 report.status=winner.path===base.path?'retained':'adopted';report.selectedEta=winner.commandAudit?.checked&&complete(winner,o)?eta(winner):null;report.savedMs=report.baselineEta!=null&&report.selectedEta!=null?report.baselineEta-report.selectedEta:0;
 if(winner.path!==base.path&&scenarios.length>1){
  const ref=makeRouteReference(winner,o.targets);report.previousForecast=[];
  for(const s of scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)}):null;report.previousForecast.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.previousForecast.push({id:s.id,ok:false});}}
 }
 report.elapsedMs=Date.now()-begun;return {...winner,fastestETA:report};
}

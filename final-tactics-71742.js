import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71741.js';
import {protectPreviousRoute} from './route-continuity-71742.js';
import {extendedTactics} from './tactical-final-71725.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {auditPrintedSchedule} from './commands-71715.js';
const eta=r=>r.path.at(-1).time,H=3600000;
export async function finishRoute71742(base,opts,config={}){
 if(opts.boat?.name==='MOD70'||opts.cancel?.()||!base?.commandAudit?.checked||base.partial)return base;
 let winner=base;
 try{winner=await protectPreviousRoute(base,opts,config);}catch{}
 if(opts.boat?.name!=='VOR65'||opts.steeringMode==='twa'||opts.tacticalOptimizer===false||eta(winner)-winner.path[0].time<24*H||opts.cancel?.())return winner;
 // Iterative local improvement is supplemental, not a replacement search.
 // Each additional pass is verified, and stops when the gain is exhausted.
 const started=Date.now(),before=winner,report={status:'retained',baselineEta:eta(before),savedMs:0,passes:[]};
 for(let i=0;i<3;i++){
  if(opts.cancel?.())return winner;
  config.progress?.({phase:'vor65-final-polish',tested:i+1,total:3});
  try{
   const q=await extendedTactics(winner,opts,config.scenarios??[],()=>{});
   const gain=eta(winner)-eta(q);
   if(gain<5000){report.passes.push({gainMs:gain,status:'not-faster'});break;}
   const a=await auditPrintedSchedule(q,opts),gate=checkGateDirections(q,opts.targets);
   if(!a.checked||!gate.ok||a.marks!==opts.targets.length||a.maxDriftNM>.01||(opts.avoid&&!a.landChecked)){report.passes.push({gainMs:gain,status:'audit-failed'});break;}
   report.passes.push({gainMs:gain,status:'adopted'});
   winner={...q,gateAudit:gate,routeContinuity:before.routeContinuity,alternativeHistoryRecord:before.alternativeHistoryRecord};
  }catch{report.passes.push({status:'failed'});break;}
 }
 report.savedMs=eta(before)-eta(winner);report.elapsedMs=Date.now()-started;report.status=winner===before?'retained':'adopted';
 return {...winner,vor65FinalPolish:report};
}
export async function finalizeExecutablePlan(seed,opts,config={}){return finishRoute71742(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finishRoute71742(await previousImprove(seed,opts,config),opts,config);}

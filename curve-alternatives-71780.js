import {challengeLongCurves} from './long-curves-71779.js';
import {challengeJointManeuvers} from './joint-maneuvers-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {distance,gateFraction,routeRisk} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {challengeGateLegGrafts} from './gate-leg-grafts-71779.js';
import {protectPeerCurveHistory} from './peer-curve-history-71780.js';
const eta=r=>r.path.at(-1).time;
export async function challengeCurveAlternatives(base,q,config={}){
 if(!base?.path?.length||base.partial||!base.commandAudit?.checked||q.cancel?.()||q.steeringMode!=='auto'||q.tacticalOptimizer===false)return base;
 let grafted=base;try{grafted=await challengeGateLegGrafts(base,q,config);}catch{}
 if(q.cancel?.())return base;
 const begun=performance.now(),hours=(eta(base)-base.path[0].time)/3600000;
 let winner=base,report={status:'retained',baselineEta:eta(base),selectedEta:eta(base),savedMs:0,seedTrials:[],polishTrials:[],elapsedMs:0};
 if(q.steeringMode==='auto'&&q.tacticalOptimizer!==false&&hours>=3&&q.targets?.length&&q.targets.every(g=>g.type==='gate')){
  try{
   const margins=gateMarginRequirements(base,q),seeds=[];
   async function adopt(r){
    if(q.cancel?.()||!r?.path?.length||r.partial||eta(r)>=eta(winner)-1)return false;
    const crosses=r.path.filter(p=>p.finished);
    if(crosses.length!==q.targets.length||crosses.some((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b)+1e-8<margins[i];}))return false;
    const a=await verifyFinal(r,q);if(!a.checked)return false;
    winner={...base,...r,iso:[],risk:routeRisk(r.path,q.wind,q.boat),gateAudit:a.gateAudit,commandAudit:{...r.commandAudit,...a,adopted:true,scheduleVerified:true,deltaMs:eta(r)-eta(base)}};
    delete winner.stability;delete winner.precision;return true;
   }
   const direct=await challengeLongCurves(base,q,{...config,minimumGateMargins:margins,onSeeds:async rows=>{seeds.push(...rows);}});
   report.scan=direct.longCurves;
   await adopt(direct);
   // Try a new geometry even when it is a little slower before joint
   // refinement. A purely greedy comparison was the missed-curve failure.
   const n=hours>=12?2:1,polished=[];
   for(const [i,seed] of seeds.slice(0,n).entries()){
    if(q.cancel?.())return base;config.progress?.({phase:'long-curves',stage:'curve-branch',tested:i+1,total:n});
    const result=await challengeJointManeuvers(seed,q,{...config,minimumGateMargins:margins,seedOffset:0});
    report.seedTrials.push({seedEta:eta(seed),eta:eta(result),checked:!!result.commandAudit?.checked});polished.push(result);await adopt(result);
   }
   // Only spend more time on a genuinely improved candidate, and never
   // replace it on a plateau. The old production search is unchanged.
   if(winner!==base&&hours>=12&&eta(base)-eta(winner)>=5000){
    for(let i=0;i<3;i++){
     if(q.cancel?.())return base;
     config.progress?.({phase:'long-curves',stage:'curve-polish',tested:i+1,total:3});
     const result=await challengeJointManeuvers(winner,q,{...config,minimumGateMargins:margins,seedOffset:(i+1)*104729});
     const accepted=await adopt(result);report.polishTrials.push({eta:eta(result),accepted});if(!accepted)break;
    }
   }
   if(winner!==base&&(config.scenarios?.length??0)>1){
    const ref=makeRouteReference(winner,q.targets);report.scenarios=[];
    for(const s of config.scenarios.slice(0,-1)){try{const p=ref&&await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)});report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}
    report.scenarios.push({id:config.scenarios.at(-1)?.id??'Aktualni GFS',ok:true,eta:eta(winner)});
   }
  }catch(e){report.error=String(e?.message??e);}
 }
 if(q.cancel?.())return base;
 report.status=winner===base?'retained':'adopted';report.selectedEta=eta(winner);report.savedMs=eta(base)-eta(winner);report.elapsedMs=Math.round(performance.now()-begun);
 // This second pass has its own cap and doesn't displace any per-race record.
 const selected=eta(grafted)<eta(winner)-1?grafted:winner;
 const local={...selected,curveSearch:report,gateLegGrafts:grafted.gateLegGrafts};
 try{return await protectPeerCurveHistory(local,q,config);}catch{return local;}
}

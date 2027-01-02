import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71745.js';
import {challengeCorridors} from './gate-corridors-rank71754.js';
import {fastestVerified,verifyFinal} from './fastest-eta-rank71754.js';
import {collectRoutes,pathKey} from './route-candidates-71750.js';
import * as policy from './maneuver-policy-71722.js';
async function finish(seed,opts,config,fn){
 const prior=policy.setETAFirst?.(true),o={...opts,etaFirst:true};
 // Preserve the mode's existing diversity search; use current forecast as
 // the objective when comparing executable full-race schedules.
 const race={...o,routeStrategy:'race'};
 try{
  let incumbent=await fn(seed,race,config);
  const candidates=collectRoutes(seed,...(config.alternatives??[]));
  incumbent=await fastestVerified(incumbent,o,{...config,alternatives:candidates});
  if(incumbent?.commandAudit?.checked&&!incumbent.partial&&!opts.cancel?.()){
   try{
    const challenger=await challengeCorridors(incumbent,race,config);
    if(pathKey(challenger.path)===pathKey(incumbent.path))incumbent=challenger;
    else{const audited=await verifyFinal(challenger,o);if(audited.checked)incumbent={...challenger,gateAudit:audited.gateAudit,commandAudit:{...challenger.commandAudit,...audited,scheduleVerified:true,scheduleMaxDriftNM:audited.maxDriftNM}};}
   }catch{}
  }
  return incumbent;
 }finally{policy.setETAFirst?.(prior);}
}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(seed,opts,config,previousFinalize);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(seed,opts,config,previousImprove);}

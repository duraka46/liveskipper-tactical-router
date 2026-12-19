import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71745.js';
import {challengeCorridors} from './gate-corridors-71748.js';
import {fastestVerified} from './fastest-eta-71747.js';
import * as policy from './maneuver-policy-71722.js';
async function finish(seed,opts,config,fn){
 const prior=policy.setETAFirst?.(true),o={...opts,etaFirst:true};
 // Preserve the mode's existing diversity search; use current forecast as
 // the objective when comparing executable full-race schedules.
 const race={...o,routeStrategy:'race'};
 try{
  let incumbent=await fn(seed,race,config);
  const candidates=[seed,...(seed.enduranceAlternatives??[]),...(config.alternatives??[])];
  incumbent=await fastestVerified(incumbent,o,{...config,alternatives:candidates});
  if(incumbent?.commandAudit?.checked&&!incumbent.partial&&!opts.cancel?.()){
   try{incumbent=await challengeCorridors(incumbent,race,config);}catch{}
  }
  return incumbent;
 }finally{policy.setETAFirst?.(prior);}
}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(seed,opts,config,previousFinalize);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(seed,opts,config,previousImprove);}

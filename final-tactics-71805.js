import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71797.js';
import {challengeWhaleReach} from './whale-reach-71805.js';
export async function finalizeExecutablePlan(seed,opts,config={}){
 const r=await previousFinalize(seed,opts,config);
 return challengeWhaleReach(r,opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 const r=await previousImprove(seed,opts,config);
 return challengeWhaleReach(r,opts,config);
}

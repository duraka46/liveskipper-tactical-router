import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71805.js';
import {challengeWhaleFinalApproach} from './whale-final-approach-71806.js';
export async function finalizeExecutablePlan(seed,opts,config={}){
 return challengeWhaleFinalApproach(await previousFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return challengeWhaleFinalApproach(await previousImprove(seed,opts,config),opts,config);
}

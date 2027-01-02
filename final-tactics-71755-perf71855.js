import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71754-perf71855.js';
import {challengePositions} from './strategic-position-71855.js';
// Run the complete prior finalizer first; extra equal-time corridors can
// only replace its fully verified route with a strictly earlier finish.
async function finish(base,opts,config){
 try{return await challengePositions(base,{...opts,etaFirst:true,routeStrategy:'race'},config);}
 catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config){return finish(await previousImprove(seed,opts,config),opts,config);}

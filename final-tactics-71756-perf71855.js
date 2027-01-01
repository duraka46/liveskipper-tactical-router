import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71755-perf71855.js';
import {challengeTurnPairs} from './turn-pair-71756.js';
// Preserve every prior stage and independently validate the extra challenger.
async function finish(base,opts,config){
 try{return await challengeTurnPairs(base,{...opts,etaFirst:true,routeStrategy:'race'},config);}
 catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config){return finish(await previousImprove(seed,opts,config),opts,config);}

import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71752-rank71754-perf71855.js';
import {challengeShortCoast} from './mod70-short-coast-rank71754.js';
async function finish(base,opts,config){
 try{return await challengeShortCoast(base,{...opts,etaFirst:true,routeStrategy:'race'},config);}
 catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,config);}

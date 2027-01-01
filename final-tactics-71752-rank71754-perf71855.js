import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71751-rank71754-perf71855.js';
import {challengeStrategicRejoins} from './strategic-rejoin-rank71754.js';
async function finish(base,opts,config){
 try{return await challengeStrategicRejoins(base,{...opts,etaFirst:true,routeStrategy:'race'},config);}
 catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,config);}

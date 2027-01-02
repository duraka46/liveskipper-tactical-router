import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71788.js';
import {challengeWhaleRoutes} from './whale-search-71790.js';
async function append(base,opts,config){
 if(opts.boat?.name!=='Xmas Whale'||opts.boat.referenceOnly!==true||opts.cancel?.())return base;
 try{return await challengeWhaleRoutes(base,opts,config);}
 catch(e){return opts.cancel?.()?base:{...base,whaleSearch:{status:'retained-error',reason:String(e?.message??e)}};}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return append(await previousFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return append(await previousImprove(seed,opts,config),opts,config);
}

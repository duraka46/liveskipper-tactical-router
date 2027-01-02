import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-strategic-71842-perf71855.js';
import {challengeTwaWindows} from './twa-window-71788.js';
// Entire previous search completes first. New TWA windows never narrow or
// alter its candidate selection. Both manual and notification paths use it.
async function append(base,opts,config){
 if(opts.cancel?.())return base;
 try{return await challengeTwaWindows(base,opts,config);}
 catch(e){return opts.cancel?.()?base:{...base,twaMerge:{status:'retained-error',savedMs:0,reason:String(e?.message??e)}};}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return append(await previousFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return append(await previousImprove(seed,opts,config),opts,config);
}

import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-gate-71842-perf71855.js';
import {simplifyModeHolds} from './mode-holds-71841.js';
async function append(result,o,c){
 try{return await simplifyModeHolds(result,o,c);}
 catch(e){return o.cancel?.()?result:{...result,modeHolds:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,o,c={}){return append(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return append(await previousImprove(seed,o,c),o,c);}

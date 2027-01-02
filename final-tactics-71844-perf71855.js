import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71843-perf71855.js';
import {simplifyCoherentHolds} from './coherent-holds-71844.js';
async function append(result,o,c){
 try{return await simplifyCoherentHolds(result,o,c);}
 catch(e){return o.cancel?.()?result:{...result,coherentHolds:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,o,c={}){return append(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return append(await previousImprove(seed,o,c),o,c);}

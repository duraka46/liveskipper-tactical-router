import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71842-perf71855.js';
import {simplifyAngleHolds} from './angle-holds-71843.js';
async function append(result,o,c){
 try{return await simplifyAngleHolds(result,o,c);}
 catch(e){return o.cancel?.()?result:{...result,angleHolds:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,o,c={}){return append(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return append(await previousImprove(seed,o,c),o,c);}

import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-twa-71842-perf71855.js';
import {challengeUniversalGateTail} from './universal-gate-tail-71832.js';
// Manual and background calls share this exact additive final stage.
// Whale routes go through their separate locked-only solver.
async function append(base,o,c){
 try{return await challengeUniversalGateTail(base,o,c);}
 catch(e){return o.cancel?.()?base:{...base,universalGateTail:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,o,c={}){return append(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return append(await previousImprove(seed,o,c),o,c);}

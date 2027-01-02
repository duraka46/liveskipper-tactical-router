import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71844-perf71855.js';
import {challengeOpeningTactics} from './opening-tactics-71848.js';
async function append(result,o,c){
 try{return await challengeOpeningTactics(result,o,c);}
 catch(e){return o.cancel?.()?result:{...result,openingTactics:{status:'retained-error',reason:String(e?.message??e),baselineEta:result?.path?.at(-1)?.time,selectedEta:result?.path?.at(-1)?.time,savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,o,c={}){return append(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return append(await previousImprove(seed,o,c),o,c);}

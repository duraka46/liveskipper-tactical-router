import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71806.js';
import {challengeWhaleDense} from './whale-dense-71807.js';
async function challenge(r,o,c){
 try{return await challengeWhaleDense(r,o,c);}
 catch(e){return r;} // A failed supplementary search cannot discard a verified incumbent.
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return challenge(await previousFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return challenge(await previousImprove(seed,opts,config),opts,config);
}

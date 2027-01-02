// The stable finalizer, history protection and all prior searches run first.
// The additional full-voyage challenger is isolated and fails closed.
import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71766.js';
import {challengeJointManeuvers} from './joint-maneuvers-71775.js';
async function challenge(base,opts,config){
 try{return await challengeJointManeuvers(base,opts,config);}
 catch(e){return {...base,jointManeuvers:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,opts,config={}){return challenge(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return challenge(await previousImprove(seed,opts,config),opts,config);}

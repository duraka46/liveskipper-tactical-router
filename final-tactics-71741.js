import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-gates-71740.js';
import {challengeSpeedAngles} from './mod70-speed-angle-71741.js';
async function finish(base,opts,config){if(opts.boat?.name!=='MOD70')return base;try{return await challengeSpeedAngles(base,opts,config);}catch{return base;}}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,config);}

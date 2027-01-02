import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71743.js';
import {challengeSplitHolds} from './split-holds-71744.js';
async function finish(base,opts,config){try{return await challengeSplitHolds(base,opts,config);}catch{return base;}}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,config);}

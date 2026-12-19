import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71742.js';
import {challengeCorridors} from './strategic-corridors-71743.js';
async function finish(base,opts,config){try{return await challengeCorridors(base,opts,config);}catch{return base;}}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,config);}

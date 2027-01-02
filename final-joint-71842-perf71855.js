// Run exactly the same verified production pipeline, then iterate the
// independent challenger. No route engine, polar or coastline changes.
import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71766-perf71855.js';
import {iterateJointSearch} from './joint-rounds-71842.js';
async function challenge(base,opts,config){try{return await iterateJointSearch(base,opts,config);}catch(e){return {...base,jointManeuvers:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}}
export async function finalizeExecutablePlan(seed,opts,config={}){return challenge(await previousFinalize(seed,opts,config),opts,{...config,searchSeeds:[seed]});}
export async function improveVerifiedPlan(seed,opts,config={}){return challenge(await previousImprove(seed,opts,config),opts,{...config,searchSeeds:[seed]});}

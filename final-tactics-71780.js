import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71777.js';
import {challengeCurveAlternatives} from './curve-alternatives-71780.js';
async function finish(base,opts,config){try{return await challengeCurveAlternatives(base,opts,config);}catch{return base;}}
export async function finalizeExecutablePlan(seed,opts,config={}){return finish(await previousFinalize(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});}
export async function improveVerifiedPlan(seed,opts,config={}){return finish(await previousImprove(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});}

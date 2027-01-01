import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71760-perf71855.js';
import {protectBestHistory} from './stable-history-71761.js';
async function finish(base,opts,config){try{return await protectBestHistory(base,{...opts,etaFirst:true},config);}catch{return base;}}
export async function finalizeExecutablePlan(seed,opts,config){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config){return finish(await previousImprove(seed,opts,config),opts,config);}

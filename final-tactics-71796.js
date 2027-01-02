import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71794.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {searchWhaleSuffix} from './whale-suffix-71796.js';
export async function finalizeExecutablePlan(seed,opts,config={}){
 const r=await previousFinalize(seed,opts,config);
 return whaleGateMode(opts)?searchWhaleSuffix(r,opts,config):r;
}
export async function improveVerifiedPlan(seed,opts,config={}){
 const r=await previousImprove(seed,opts,config);
 return whaleGateMode(opts)?searchWhaleSuffix(r,opts,config):r;
}

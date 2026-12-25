import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71792.js';
import {whaleGateMode,selectWhaleNextGate} from './whale-next-gate-71794.js';
export async function finalizeExecutablePlan(seed,opts,config={}){
 return whaleGateMode(opts)?selectWhaleNextGate(seed,opts,config):previousFinalize(seed,opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return whaleGateMode(opts)?selectWhaleNextGate(seed,opts,config):previousImprove(seed,opts,config);
}

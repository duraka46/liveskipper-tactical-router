import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71807.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {selectWhaleNextGate} from './whale-next-gate-71808.js';
import {searchWhaleSuffix} from './whale-suffix-71808.js';
import {selectWhaleLocked} from './whale-locked-selector-71808.js';
import {challengeWhaleReach} from './whale-reach-71808.js';
import {challengeWhaleFinalApproach} from './whale-final-approach-71806.js';
import {challengeWhaleDense} from './whale-dense-71808.js';
// Exactly the same whale-only pipeline and winner selection as 7.18.7.
// The immutable per-solve config is private; no raw result persists across
// starts, forecasts, or requests. Non-whale routing delegates unchanged.
async function whale(seed,o,config){
 const c={...config},begun=Date.now();
 let r=await selectWhaleNextGate(seed,o,c);
 r=await searchWhaleSuffix(r,o,c);
 r=await selectWhaleLocked(r,seed,o,c);
 r=await challengeWhaleReach(r,o,c);
 r=await challengeWhaleFinalApproach(r,o,c);
 try{r=await challengeWhaleDense(r,o,c);}catch{}
 return {...r,whaleParallel:{elapsedMs:Date.now()-begun,workerBatch:!!c.solveWhaleSearches}};
}
export async function finalizeExecutablePlan(seed,o,c={}){
 return whaleGateMode(o)?whale(seed,o,c):previousFinalize(seed,o,c);
}
export async function improveVerifiedPlan(seed,o,c={}){
 return whaleGateMode(o)?whale(seed,o,c):previousImprove(seed,o,c);
}

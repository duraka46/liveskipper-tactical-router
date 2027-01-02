import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71808.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {eligibleStarCorridor,runStarCandidate,chooseStarCandidate} from './whale-star-corridor-71810.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
// Original search stays exactly intact. On suitable machines the independent
// optional corridor is solved on one additional isolated worker while the
// existing pipeline runs normally, without changing its task order or budget.
async function withStar(previous,seed,o,config){
 if(!whaleGateMode(o))return previous(seed,o,config);
 let remote=null;const start=Date.now();
 if(eligibleStarCorridor(seed,o)&&typeof config.solveStarCorridor==='function'){
  try{remote=Promise.resolve(config.solveStarCorridor(o)).catch(()=>null);}catch{}
 }
 const result=await previous(seed,o,config);
 const eligible=eligibleStarCorridor(result,o)&&!o.cancel?.();
 if(!eligible){if(remote)await remote;return result;}
 if(!(await verifyFinal(result,o)).checked){if(remote)await remote;return result;}
 let candidate=remote?await remote:null,parallel=!!candidate;
 if(!candidate&&!o.cancel?.()){try{candidate=await runStarCandidate(o,config);}catch{}}
 if(!candidate||o.cancel?.())return result;
 try{
  const winner=await chooseStarCandidate(result,candidate,o);
  return {...winner,whaleStarCorridor:{...winner.whaleStarCorridor,parallel,totalAuditMs:Date.now()-start}};
 }catch{return result;}
}
export async function finalizeExecutablePlan(seed,o,c={}){return withStar(previousFinalize,seed,o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return withStar(previousImprove,seed,o,c);}

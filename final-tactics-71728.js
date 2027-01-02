import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71727.js';
import {challengeZigzags,zigzagWindows} from './zigzag-rejoin-71728.js';
import {betterManeuver} from './maneuver-policy-71722.js';
async function zigzag(seed,base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 let winner=base;
 try{winner=await challengeZigzags(base,opts,config);}catch{}
 // Earlier optimizers can shift the tack times enough to obscure a much
 // better whole-window solution. If the incoming schedule was already
 // independently audited, challenge it as well; do not throw away that
 // original geometry just because local trimming improved it.
 // Adaptive keeps its existing scenario-based sequence (no cross-incumbent
 // alternative without checking against the same earlier forecasts).
 if(opts.routeStrategy!=='adaptive'&&seed?.path!==base?.path&&!opts.cancel?.()){
  try{
   if(zigzagWindows(seed,opts).length){
    const q=await challengeZigzags(seed,opts,config);
    if(q.zigzagRepair?.status==='adopted'&&q.commandAudit?.checked&&betterManeuver(q,winner,seed).accept){
     winner={...q,zigzagRepair:{...q.zigzagRepair,referenceSource:'incoming-verified-route',comparedPriorEta:winner.path.at(-1).time}};
    }
   }
  }catch{}
 }
 return winner;
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return zigzag(seed,await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return zigzag(seed,await oldImprove(seed,opts,config),opts,config);
}

import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71729.js';
import {challengeReach,reachWindow} from './reach-rejoin-71730.js';
import {betterManeuver} from './maneuver-policy-71722.js';
async function reach(seed,base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 let winner=base,a=null;
 try{a=reachWindow(base,opts);winner=await challengeReach(base,opts,config);}catch{}
 // The pre-existing audited geometry is an independent candidate. Its
 // future rejoin can be better even when the incumbent was locally trimmed.
 if(opts.routeStrategy!=='adaptive'&&seed?.path!==base?.path&&!opts.cancel?.())try{
  const b=reachWindow(seed,opts);
  if(b&&b.key!==a?.key){
   const q=await challengeReach(seed,opts,config);
   if(q.reachRejoin?.status==='adopted'&&q.commandAudit?.checked&&betterManeuver(q,winner,seed).accept)
    winner={...q,reachRejoin:{...q.reachRejoin,referenceSource:'incoming-verified-route',comparedPriorEta:winner.path.at(-1).time}};
  }
 }catch{}
 return winner;
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return reach(seed,await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return reach(seed,await oldImprove(seed,opts,config),opts,config);
}

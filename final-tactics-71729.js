import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71728.js';
import {challengeInitialRejoin,initialWindow} from './initial-rejoin-71729.js';
import {betterManeuver} from './maneuver-policy-71722.js';
async function initial(seed,base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 let winner=base,a=null;
 try{a=initialWindow(base,opts);winner=await challengeInitialRejoin(base,opts,config);}catch{}
 // Only test an independently verified incoming geometry if the earlier
 // optimizer materially changed or removed its initial decision window.
 if(opts.routeStrategy!=='adaptive'&&seed?.path!==base?.path&&!opts.cancel?.())try{
  const b=initialWindow(seed,opts);
  if(b&&b.key!==a?.key){
   const q=await challengeInitialRejoin(seed,opts,config);
   if(q.initialRejoin?.status==='adopted'&&q.commandAudit?.checked&&betterManeuver(q,winner,seed).accept)
    winner={...q,initialRejoin:{...q.initialRejoin,referenceSource:'incoming-verified-route',comparedPriorEta:winner.path.at(-1).time}};
  }
 }catch{}
 return winner;
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return initial(seed,await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return initial(seed,await oldImprove(seed,opts,config),opts,config);
}

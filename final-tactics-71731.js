import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71730.js';
import {selectContinuity} from './mod70-continuity-71731.js';
import {challengeStorm} from './mod70-storm-71731.js';
import {challengeReach} from './reach-rejoin-71730.js';
async function finish(base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 let winner=base;
 try{winner=await selectContinuity(base,opts,config);}catch{}
 // Recovered geometry can again qualify for the wide reach-angle check.
 if(winner.continuity?.status==='adopted')try{winner=await challengeReach(winner,opts,config);}catch{}
 try{return await challengeStorm(winner,opts,config);}catch{return winner;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await oldImprove(seed,opts,config),opts,config);
}

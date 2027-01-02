import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71731.js';
import {challengeStormAngles} from './mod70-storm-angle-71732.js';
async function finish(base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 try{return await challengeStormAngles(base,opts,config);}catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await oldImprove(seed,opts,config),opts,config);
}

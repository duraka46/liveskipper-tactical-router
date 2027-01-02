import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71737.js';
import {challengeFinalOcean} from './mod70-final-ocean-71738.js';
async function finish(base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 try{return await challengeFinalOcean(base,opts,config);}catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await oldImprove(seed,opts,config),opts,config);
}

import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71735.js';
import {challengeMacro} from './mod70-macro-71736.js';
async function finish(base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 try{return await challengeMacro(base,opts,config);}catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await oldImprove(seed,opts,config),opts,config);
}

import {finalizeExecutablePlan as oldFinalize,improveVerifiedPlan as oldImprove} from './final-tactics-71725.js';
import {challengeMOD70} from './mod70-vmg-71727.js';
async function mod70(base,opts,config){
 if(opts.boat?.name!=='MOD70')return base;
 try{return await challengeMOD70(base,opts,config);}catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return mod70(await oldFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return mod70(await oldImprove(seed,opts,config),opts,config);
}

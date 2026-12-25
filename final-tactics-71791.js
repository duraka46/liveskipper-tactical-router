import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71790.js';
import {challengeWhaleVMG} from './whale-vmg-71791.js';
async function append(base,opts,config){
 if(opts.boat?.name!=='Xmas Whale'||opts.boat.referenceOnly!==true||opts.cancel?.())return base;
 try{return await challengeWhaleVMG(base,opts,config);}
 catch(e){return opts.cancel?.()?base:{...base,whaleVMG:{status:'retained-error',reason:String(e?.message??e)}};}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return append(await previousFinalize(seed,opts,config),opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return append(await previousImprove(seed,opts,config),opts,config);
}

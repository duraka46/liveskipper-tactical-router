import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71777.js';
import {challengeCurveAlternatives} from './curve-alternatives-71780.js';
import {challengeStrategicFront} from './strategic-front-71782.js';
// Preserve every existing production stage and independently challenge
// the final verified result. Never discard an incumbent for an unverified,
// slower, or incomplete strategic route.
async function finish(base,opts,config){
 let curved=base;
 try{curved=await challengeCurveAlternatives(base,opts,config);}catch{}
 if(opts.cancel?.())return curved;
 const prior=base.jointManeuvers;
 if(prior)curved={...curved,initialJointManeuvers:prior};
 try{return await challengeStrategicFront(curved,opts,config);}
 catch(e){return {...curved,strategicFront:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await previousFinalize(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await previousImprove(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});
}

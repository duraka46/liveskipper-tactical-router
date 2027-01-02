import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71756-perf71855.js';
import {challengeLongTacks} from './long-tack-71760.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
// Retain the entire existing pipeline. Previous runs are risk metadata,
// not an equal-vote veto of a verified current-forecast ETA improvement.
async function finish(base,opts,config={}){
 try{
  const result=await challengeLongTacks(base,{...opts,etaFirst:true,routeStrategy:'race'},config);
  if(result.path===base.path||result.longTacks?.status!=='adopted')return result;
  const ref=makeRouteReference(result,opts.targets),rows=[],scenarios=config.scenarios??[];
  for(const s of scenarios.slice(0,-1)){
   let r=null;try{r=ref&&await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});}catch{}
   rows.push({id:s.id,ok:!!r?.ok,eta:r?.ok?r.eta:null});
  }
  rows.push({id:scenarios.at(-1)?.id??result.endurance?.finishPolicy?.currentScenarioId??'Aktualni GFS',ok:true,eta:result.path.at(-1).time});
  return opts.cancel?.()?base:{...result,longTacks:{...result.longTacks,scenarios:rows}};
 }catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config){return finish(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config){return finish(await previousImprove(seed,opts,config),opts,config);}

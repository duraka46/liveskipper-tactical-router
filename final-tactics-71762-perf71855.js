import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71761-perf71855.js';
import {protectBestHistory} from './stable-history-71761.js';
import {challengeWholeTacks,wholeTackWindows} from './whole-tack-71762.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
// Challenge the fully verified incumbent (including any successful archive
// replay). The new search is independent of route history and may only win
// after a complete current-forecast ETA and executable-command audit.
export async function finishWholeTack(base,opts,config={},seed=null){
 try{
  const o={...opts,etaFirst:true,routeStrategy:'race'};
  if(!base?.commandAudit?.checked||base.partial||o.cancel?.()||o.steeringMode==='twa'||o.tacticalOptimizer===false||!wholeTackWindows(base,o).length)return base;
  const tailAlternatives=[];
  // Recover the best compatible prior continuation even if its entire
  // route is a few seconds slower. The new first-leg scan can discover a
  // better combination; it does not depend on importing any manual route.
  if(config.routeHistory?.length&&o.targets.length>1){
   try{const a=await protectBestHistory({...base,partial:true},o,config);
    if(a?.commandAudit?.checked&&!a.partial)tailAlternatives.push(a);
   }catch{}
  }
  if(seed?.path?.length&&!seed.partial)tailAlternatives.push(seed);
  const result=await challengeWholeTacks(base,o,{...config,tailAlternatives});
  if(result.path===base.path||result.wholeTacks?.status!=='adopted')return result;
  const ref=makeRouteReference(result,opts.targets),rows=[],scenarios=config.scenarios??[];
  for(const s of scenarios.slice(0,-1)){
   let r=null;try{r=ref&&await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});}catch{}
   rows.push({id:s.id,ok:!!r?.ok,eta:r?.ok?r.eta:null});
  }
  rows.push({id:scenarios.at(-1)?.id??result.endurance?.finishPolicy?.currentScenarioId??'Aktualni GFS',ok:true,eta:result.path.at(-1).time});
  return opts.cancel?.()?base:{...result,wholeTacks:{...result.wholeTacks,scenarios:rows}};
 }catch{return base;}
}
export async function finalizeExecutablePlan(seed,opts,config){return finishWholeTack(await previousFinalize(seed,opts,config),opts,config,seed);}
export async function improveVerifiedPlan(seed,opts,config){return finishWholeTack(await previousImprove(seed,opts,config),opts,config,seed);}

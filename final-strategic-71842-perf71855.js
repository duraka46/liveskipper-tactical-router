import {startIndependent} from './independent-work-71842.js';
import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-joint-71842-perf71855.js';
import {challengeCurveAlternatives} from './curve-alternatives-71780.js';
import {challengeStrategicFront as previousFront} from './strategic-front-71782.js';
import {challengeStrategicFront} from './strategic-front-71783.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {jointEligible} from './joint-maneuvers-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {distance,gateFraction} from './core-71750.js';
const eta=r=>r.path.at(-1).time;
// Additive only: 7.17.82 always computes the incumbent first, without changing
// any of its search budgets, weather, polars, geometry, gate margins or modes.
export async function expandVerifiedStrategy(base,opts,config={},searchSeed=base,pending=null){
 if(!base?.commandAudit?.checked||!jointEligible(searchSeed,opts)||eta(searchSeed)-searchSeed.path[0].time<3*3600000)return base;
 if(opts.cancel?.())return base;
 const begun=performance.now();
 const report=(status,details={})=>({...base,strategicExpansion:{status,baselineEta:eta(base),selectedEta:eta(base),savedMs:0,elapsedMs:Math.round(performance.now()-begun),...details}});
 try{
  const remote=await pending;
  const result=remote??await challengeStrategicFront(searchSeed,opts,{...config,progress:p=>config.progress?.({...p,phase:'strategic-expansion'})});
  if(opts.cancel?.())return base;
  const scan=result.strategicFront;
  if(!scan||!(eta(result)<eta(base)-1))return report('retained',{scan,parallel:!!remote});
  // Independent final guard; the expanded pass cannot trade away any
  // required clearance or replace a faster incumbent.
  const audit=await verifyFinal(result,opts),crosses=result.path.filter(p=>p.finished),margins=gateMarginRequirements(base,opts);
  const gatesOK=crosses.length===opts.targets.length&&crosses.every((p,i)=>{const g=opts.targets[i],f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b)+1e-8>=margins[i];});
  if(!audit.checked||!gatesOK||result.partial)return report('retained-rejected',{scan,parallel:!!remote});
  if(opts.cancel?.())return base;
  return {...result,strategicFront:base.strategicFront,
   strategicExpansion:{status:'adopted',baselineEta:eta(base),selectedEta:eta(result),savedMs:eta(base)-eta(result),elapsedMs:Math.round(performance.now()-begun),scan,parallel:!!remote},
   commandAudit:{...result.commandAudit,...audit,adopted:true,scheduleVerified:true,deltaMs:eta(result)-eta(base)}};
 }catch(e){if(opts.cancel?.())return base;return report('retained-error',{reason:String(e?.message??e)});}
}
// The exact old pipeline remains first. The wider challenger starts from
// the SAME pre-front seed so an early old improvement cannot erase an independent
// corridor or accidentally turn a long qualifying route into a short skip.
async function finish(base,opts,config){
 let curved=base;
 try{curved=await challengeCurveAlternatives(base,opts,config);}catch{}
 if(opts.cancel?.())return curved;
 const prior=base.jointManeuvers;
 if(prior)curved={...curved,initialJointManeuvers:prior};
 // The legacy and expanded searches start from exactly the same curved
 // seed. Only their scheduling changes; the legacy winner is still
 // evaluated first, then the expanded winner against its original guard.
 const pending=jointEligible(curved,opts)&&eta(curved)-curved.path[0].time>=3*3600000?startIndependent(config.solveIndependent,'strategic-expanded',curved,opts,{...config,progress:p=>config.progress?.({...p,phase:'strategic-expansion'})}):null;
 let incumbent;
 try{incumbent=await previousFront(curved,opts,config);}
 catch(e){incumbent={...curved,strategicFront:{status:'retained-error',reason:String(e?.message??e),savedMs:0}};}
 if(opts.cancel?.())return incumbent;
 return expandVerifiedStrategy(incumbent,opts,config,curved,pending);
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 return finish(await previousFinalize(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});
}
export async function improveVerifiedPlan(seed,opts,config={}){
 return finish(await previousImprove(seed,opts,config),opts,{...config,searchSeeds:[seed,...(config.searchSeeds??[])]});
}

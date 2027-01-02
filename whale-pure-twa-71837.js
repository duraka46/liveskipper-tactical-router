// Keeps 7.18.35's base solver unchanged. The joint gate lookahead only
// runs for the exact southern Galapagos Whale gate.
import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71835.js';
import {refineWhaleGateExit} from './whale-gate-exit-71836.js';
import {refineWhaleJointGate,whaleGateContinuation} from './whale-joint-gate-71837.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
import {routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly||base.partial)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)},started=Date.now();
 try{
  if(options.targets.length===1){
   const v=await whaleGateContinuation(base,o,{seeds:[...(config.seeds??[]),...(config.history??[])],progress:config.progress});
   if(!v)return base;
   const route=v.route;return {...route,whalePureTwa:{...base.whalePureTwa,gateLookahead:v.report,eta:route.path.at(-1).time,groups:displayedGroups(route.path).length,elapsedMs:base.whalePureTwa.elapsedMs+Date.now()-started}};
  }
  const joint=await refineWhaleJointGate(base,o,{progress:config.progress});
  if(joint.route!==base){
   const route=joint.route;
   return {...base,...route,whalePureTwa:{...base.whalePureTwa,jointGate:joint.report,eta:route.path.at(-1).time,groups:displayedGroups(route.path).length,elapsedMs:base.whalePureTwa.elapsedMs+Date.now()-started},risk:routeRisk(route.path,o.wind,o.boat)};
  }
  const {route,report}=await refineWhaleGateExit(base,o,{progress:config.progress});
  if(route!==base)return {...route,whalePureTwa:{...base.whalePureTwa,gateExit:report,eta:route.path.at(-1).time,groups:displayedGroups(route.path).length,elapsedMs:base.whalePureTwa.elapsedMs+Date.now()-started},risk:routeRisk(route.path,o.wind,o.boat)};
 }catch(e){if(o.cancel?.())throw e;}
 return base;
}

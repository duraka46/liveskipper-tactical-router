// Preservation wrapper: the 7.18.35 solver and all of its searches are
// unchanged. Only a verified Galapagos Whale intermediate gate exit may
// receive the bounded, non-regressing postprocessing pass.
import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71835.js';
import {refineWhaleGateExit} from './whale-gate-exit-71836.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
import {routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly||base.partial||options.targets.length<2)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)},started=Date.now();
 let refined;try{refined=await refineWhaleGateExit(base,o,{progress:config.progress});}catch(e){if(o.cancel?.())throw e;return base;}
 const {route,report}=refined;
 if(route===base)return base;
 return {...route,whalePureTwa:{...base.whalePureTwa,gateExit:report,eta:route.path.at(-1).time,groups:displayedGroups(route.path).length,elapsedMs:base.whalePureTwa.elapsedMs+Date.now()-started},risk:routeRisk(route.path,o.wind,o.boat)};
}

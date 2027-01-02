import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71839.js';
import {challengeLongOpeningHold,longHoldScope} from './whale-long-hold-71840.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly||base.partial)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)};
 if(!longHoldScope(o))return base;
 try{return await challengeLongOpeningHold(base,o,config);}catch(e){if(o.cancel?.())throw e;return base;}
}

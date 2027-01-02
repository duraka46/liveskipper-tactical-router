// The gate-priority solver, polar, search and weather remain unchanged.
// After the full-course solver, recover potentially faster saved commands
// using a physical rejoin at an actual command boundary.
import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71837.js';
import {recoverWhaleCourse,rejoinActive} from './whale-live-rejoin-71838.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)};
 if(!rejoinActive(o))return base;
 try{return await recoverWhaleCourse(base,o,config);}catch(e){if(o.cancel?.())throw e;return base;}
}

import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71838.js';
import {recoverWhaleCourse,rejoinActive} from './whale-live-rejoin-71838.js';
import {morningCourseSeed} from './whale-course-seed-71839.js';
import {simplifyWhalePostGate} from './whale-postgate-71839.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly||base.partial)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)};
 if(!rejoinActive(o))return base;
 let winner=base;
 try{
  const seed=morningCourseSeed(o);
  if(seed)winner=await recoverWhaleCourse(winner,o,{...config,history:[],seeds:[seed],includeRelease:false});
  return await simplifyWhalePostGate(winner,o,config);
 }catch(e){if(o.cancel?.())throw e;return winner;}
}

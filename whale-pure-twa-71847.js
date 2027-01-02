import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71846.js';
import {challengeOceanPeak180,peakOceanScope} from './whale-ocean-peak-71847.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(options,config={}){
 const base=await solveBase(options,config);
 if(config.branchOnly||base.partial)return base;
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)};
 if(!peakOceanScope(o))return base;
 try{return await challengeOceanPeak180(base,o,config);}catch(e){if(o.cancel?.())throw e;return base;}
}

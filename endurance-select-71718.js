// Keep the previous ranking logic unchanged, then challenge the normal Endurance recommendation.
import {selectEnduranceRoute as previousAdaptive} from './endurance-select-base-71714.js';
import {selectEnduranceRoute as current} from './endurance-select-stable-71718.js';
import {challengeShortHorizon} from './short-horizon-71718.js';
export async function selectEnduranceRoute(race,alternatives,opts,scenarios,config={}){
 if(config.adaptive)return previousAdaptive(race,alternatives,opts,scenarios,config);
 const base=await current(race,alternatives,opts,scenarios,config);
 if(!base.ok||config.adaptive||opts.cancel?.())return base;
 try{const result=await challengeShortHorizon(base.result,opts,scenarios,{onProgress:config.onProgress,solveBranches:config.solveBranches});return result===base.result?base:{...base,result,metadata:result.endurance};}
 catch(e){if(opts.cancel?.())return base;return {...base,result:{...base.result,shortHorizon:{status:'failed',tested:0,reason:'Dodatna taktička provjera nije dovršena.'}}};}
}

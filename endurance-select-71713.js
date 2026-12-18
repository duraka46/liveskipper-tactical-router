// Keep 7.17.12 unchanged, then challenge the normal Endurance recommendation.
import {selectEnduranceRoute as previous} from './endurance-select-71712.js';
import {challengeShortHorizon} from './short-horizon-71713.js';
export async function selectEnduranceRoute(race,alternatives,opts,scenarios,config={}){
 const base=await previous(race,alternatives,opts,scenarios,config);
 if(!base.ok||config.adaptive||opts.cancel?.())return base;
 try{const result=await challengeShortHorizon(base.result,opts,scenarios,{onProgress:config.onProgress});return result===base.result?base:{...base,result,metadata:result.endurance};}
 catch(e){if(opts.cancel?.())return base;return {...base,result:{...base.result,shortHorizon:{status:'failed',tested:0,reason:'Dodatna taktička provjera nije dovršena.'}}};}
}

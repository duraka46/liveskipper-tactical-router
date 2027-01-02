import {finalizeExecutablePlan as original} from './launch-check-71723.js';
import {extendedTactics} from './tactical-final-71725.js';
import {challengeCorridors} from './corridor-71725.js';
import {betterManeuver} from './maneuver-policy-71722.js';
// The old full route and all existing checks run unmodified. Additional
// schedules compete with that exact confirmed incumbent after rounding.
export async function improveVerifiedPlan(base,opts,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 if(!base?.commandAudit?.checked||base.partial||opts.cancel?.())return base;
 let tactic=base,corridor=base;
 try{tactic=await extendedTactics(base,opts,scenarios,progress);}catch{}
 if(opts.cancel?.())return base;
 try{corridor=await challengeCorridors(base,opts,scenarios,{progress,solveWindows});}catch{}
 if(opts.cancel?.())return base;
 const adopted=r=>r?.commandAudit?.checked&&!r.partial&&r.path?.length&&r.path.at(-1).time<base.path.at(-1).time;
 let winner=adopted(tactic)?tactic:base;
 if(adopted(corridor)&&betterManeuver(corridor,winner,base).accept)winner=corridor;
 const tactical=tactic.extendedTactics,corr=corridor.corridorSearch;
 if(!tactical&&!corr)return base;
 return {...winner,...(tactical?{extendedTactics:{...tactical,selected:winner===tactic}}:{}),...(corr?{corridorSearch:{...corr,selected:winner===corridor}}:{}),finalTactics:{baselineEta:base.path.at(-1).time,savedMs:base.path.at(-1).time-winner.path.at(-1).time,selected:winner===tactic&&winner!==base?'extended':winner===corridor&&winner!==base?'corridor':'baseline'}};
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 const base=await original(seed,opts,config);return improveVerifiedPlan(base,opts,config);
}

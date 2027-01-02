import {solvePureWhaleRoute as solveBase,pureWhale,onlyTwa} from './whale-pure-twa-71847.js';
import {safeMicroTactics} from './micro-tactics-71849.js';
export {pureWhale,onlyTwa};
export async function solvePureWhaleRoute(o,c={}){
 const base=await solveBase(o,c);
 return c.branchOnly?base:safeMicroTactics(base,{...o,steeringMode:'twa'},c);
}

import {safeMicroTactics as prior,microAlreadyChecked as priorChecked} from './micro-tactics-71850.js';
import {microSignature} from './micro-tactics-71849.js';
import {safeMixedHolds,mixedAlreadyChecked} from './mixed-holds-71853.js';
export {microEligible,microSignature,microGateMargins,refineMicroTactics} from './micro-tactics-71850.js';
export const microAlreadyChecked=(r,o)=>(r?.mixedHolds?.revision===71853&&r.mixedHolds.status==='adopted'&&r.mixedHolds.signature===microSignature(r)&&r.commandAudit?.checked)||priorChecked(r)&&(!o||mixedAlreadyChecked(r,o));
export async function safeMicroTactics(base,o,c={}){
 if(microAlreadyChecked(base,o)||o.cancel?.())return base;
 const verified=await prior(base,o,c);if(o.cancel?.())return base;
 return safeMixedHolds(verified,o,c);
}

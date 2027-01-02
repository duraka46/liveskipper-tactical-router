// Existing micro-tactics stage remains unchanged; the extra challenger is
// independent, strict ETA-only, and fails closed.
import {safeMicroTactics as prior,microAlreadyChecked as priorChecked,microEligible} from './micro-tactics-71849.js';
import {safeBackTurns,backTurnAlreadyChecked} from './back-turn-cleanup-71850.js';
export {microEligible,microSignature,microGateMargins,refineMicroTactics} from './micro-tactics-71849.js';
export const microAlreadyChecked=r=>priorChecked(r)&&backTurnAlreadyChecked(r);
export async function safeMicroTactics(base,o,c={}){
 if(microAlreadyChecked(base)||o.cancel?.())return base;
 const verified=await prior(base,o,c);
 if(o.cancel?.())return base;
 // Protected classes/gates/inputs continue to use precisely the old pipeline.
 if(!microEligible(verified,o))return verified;
 const result=await safeBackTurns(verified,o,c);
 if(o.cancel?.())return base;
 return result?.commandAudit?.checked&&result.path.at(-1).time<=verified.path.at(-1).time?result:verified;
}

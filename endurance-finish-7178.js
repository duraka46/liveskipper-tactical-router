// Endurance only: arrival at the finish is primary in every replay scenario.
// A gate remains mandatory; its arrival time is a small tactical preference.
import {rankEnduranceMatrix as previousRank} from './endurance-7173.js';
export const FINISH_POLICY=Object.freeze({finishShare:.85,gateShare:.15,gateWeight:.15/.85,maxAdditionalWorstFinishMs:60000,numericalToleranceMs:5000});
const dominates=(a,b)=>a.scenarios.every((s,i)=>s.eta<=b.scenarios[i].eta)&&a.scenarios.some((s,i)=>s.eta<b.scenarios[i].eta-FINISH_POLICY.numericalToleranceMs);
export function rankFinishFirst(rows,{gateWeight=FINISH_POLICY.gateWeight,referenceId=null}={}){
 const base=previousRank(rows,{gateWeight,referenceId});
 if(!base.ok||gateWeight===0)return base;
 const minWorst=Math.min(...base.ranked.map(r=>r.worstFinish));
 const ranked=base.ranked.map(r=>({...r,finishEligible:r.worstFinish<=minWorst+FINISH_POLICY.maxAdditionalWorstFinishMs&&!base.ranked.some(a=>a.id!==r.id&&dominates(a,r))}));
 const eligible=ranked.filter(r=>r.finishEligible);
 // At least one minimax finish candidate must be non-dominated. Fail closed
 // (do not silently relax the finish guard) if a malformed pool violates that.
 if(!eligible.length)return {ok:false,reason:'Nema potvrđene rute koja zadovoljava prioritet cilja.'};
 const selected=eligible.find(r=>r.id===referenceId&&r.score<=eligible[0].score+FINISH_POLICY.numericalToleranceMs)||eligible[0];
 return {...base,selectedId:selected.id,ranked,finishPolicy:{...FINISH_POLICY,minWorstFinishMs:minWorst,eligibleCount:eligible.length}};
}

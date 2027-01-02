// Adaptive beta only. Keep the existing stability/checkpoint score, but do
// not let early progress beat a route that is unequivocally faster at finish.
// The one-minute cap is a ranking tolerance, NOT an ETA error bound.
import {adaptiveRank as previousAdaptive,routeSections,checkpointTimes} from './adaptive-rank-7172.js';
import {rankEnduranceMatrix} from './endurance-7173.js';
import {FINISH_POLICY} from './endurance-finish-7178.js';
export {routeSections,checkpointTimes};
const CAP=FINISH_POLICY.maxAdditionalWorstFinishMs, EPS=FINISH_POLICY.numericalToleranceMs;
export function protectAdaptiveFinish(ranking,referenceId){
 if(!ranking?.ok)return ranking;
 const rows=ranking.ranked;
 if(!Array.isArray(rows)||!rows.length)return {ok:false,reason:'Nema potvrđenih Adaptive ruta.'};
 const ids=rows[0].scenarios.map(x=>x.id);
 if(ids.length<2||new Set(ids).size!==ids.length||rows.some(r=>!Number.isFinite(r.score)||r.scenarios.length!==ids.length||r.scenarios.some((s,i)=>s.id!==ids[i]||!Number.isFinite(s.eta))))return {ok:false,reason:'Nepotpuna provjera završnog ETA.'};
 const fastest=ids.map((_,i)=>Math.min(...rows.map(r=>r.scenarios[i].eta)));
 const worst=r=>Math.max(...r.scenarios.map((s,i)=>s.eta-fastest[i]));
 const minWorst=Math.min(...rows.map(worst));
 const dominates=(a,b)=>a.scenarios.every((s,i)=>s.eta<=b.scenarios[i].eta)&&a.scenarios.some((s,i)=>s.eta<b.scenarios[i].eta-EPS);
 const ranked=rows.map(r=>({...r,worstFinish:worst(r),finishEligible:worst(r)<=minWorst+CAP&&!rows.some(a=>a.id!==r.id&&dominates(a,r))}));
 const eligible=ranked.filter(r=>r.finishEligible);
 if(!eligible.length)return {ok:false,reason:'Nema potvrđene Adaptive rute unutar zaštite konačnog ETA.'};
 // Old stability score order is preserved within the feasible finish set.
 const selected=eligible.find(r=>r.id===referenceId&&r.score<=eligible[0].score+EPS)||eligible[0];
 return {...ranking,ranked,selectedId:selected.id,finishPolicy:{mode:'adaptive-finish-guard',maxAdditionalWorstFinishMs:CAP,numericalToleranceMs:EPS,minWorstFinishMs:minWorst,eligibleCount:eligible.length,previousSelectedId:ranking.selectedId}};
}
export function adaptiveRank(rows,choices,opts,scenarios,sections,referenceId){
 return protectAdaptiveFinish(previousAdaptive(rows,choices,opts,scenarios,sections,referenceId),referenceId);
}
// If independent forecast evidence is missing, do not claim Adaptive; use
// finish-first Endurance preference, with the same guard including last gate.
export function adaptiveFallbackRank(rows,{gateWeight,referenceId=null}={}){
 const rank=rankEnduranceMatrix(rows,{gateWeight:gateWeight===0?0:FINISH_POLICY.gateWeight,referenceId});
 return protectAdaptiveFinish(rank,referenceId);
}

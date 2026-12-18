// Experimental, independent ranking layer. The Race solver and physical model
// are intentionally unchanged. Every candidate uses the same fixed-path replay,
// start, marks, polars and land checks in every available archived forecast.
// A previous deterministic GFS is a stress scenario, NOT a probabilistic ensemble.
import {makeRouteReference,readRouteReference,replayPreviousRoute} from './route-compare-71714.js';

const MIN=60000, MAX_CANDIDATES=24, MAX_SCENARIOS=3;
const fail=(reason,extra={})=>({ok:false,reason,...extra});
const average=values=>values.reduce((a,b)=>a+b,0)/values.length;

// Regret is measured against the best feasible candidate in each scenario,
// so global changes in race duration don't dominate the tactical comparison.
// 0.5 gate weight is an experimental preference, not calibrated skill.
// The same score uses time units throughout; no artificial speed penalties.
export function rankEnduranceMatrix(rows,{gateWeight=.5,referenceId=null}={}){
 if(!Number.isFinite(gateWeight)||gateWeight<0||gateWeight>2)throw new Error('Invalid gate weight');
 if(!Array.isArray(rows)||rows.length<2)return fail('Need two complete candidate routes.');
 const ids=rows[0].scenarios.map(x=>x.id);
 if(ids.length<2||new Set(ids).size!==ids.length)return fail('Need distinct forecast cycles.');
 if(rows.some(r=>r.scenarios.length!==ids.length||r.scenarios.some((s,i)=>s.id!==ids[i]||!Number.isFinite(s.eta)||!Number.isFinite(s.nextEta)||s.nextEta>s.eta)))return fail('Incomplete scenario matrix.');
 const mins=ids.map((_,j)=>({eta:Math.min(...rows.map(r=>r.scenarios[j].eta)),nextEta:Math.min(...rows.map(r=>r.scenarios[j].nextEta))}));
 const ranked=rows.map(r=>{
  const scenarios=r.scenarios.map((s,j)=>{const finishRegret=s.eta-mins[j].eta,nextRegret=s.nextEta-mins[j].nextEta;return {...s,finishRegret,nextRegret,loss:finishRegret+gateWeight*nextRegret}});
  return {...r,scenarios,score:Math.max(...scenarios.map(s=>s.loss)),meanLoss:average(scenarios.map(s=>s.loss)),worstFinish:Math.max(...scenarios.map(s=>s.finishRegret)),worstNext:Math.max(...scenarios.map(s=>s.nextRegret))};
 }).sort((a,b)=>a.score-b.score||a.meanLoss-b.meanLoss||a.worstFinish-b.worstFinish||a.id.localeCompare(b.id));
 // Avoid meaningless switching on sub-5-second numerical differences.
 const selected=ranked.find(r=>r.id===referenceId&&r.score<=ranked[0].score+5000)||ranked[0];
 return {ok:true,gateWeight,selectedId:selected.id,ranked,scenarioIds:ids};
}

// Exact replay on a matrix of independent forecast snapshots. An out-of-range
// wind or unconfirmed gate/land crossing disqualifies a candidate; never pass
// partial arrivals into the scoring function or substitute the stored ETA.
export async function evaluateEndurance(candidates,opts,scenarios,{gateWeight=.5,referenceId=null,onProgress=()=>{},captureCheckpoints=null}={}){
 if(!Array.isArray(candidates)||candidates.length<2||candidates.length>MAX_CANDIDATES)return fail('Need 2–24 candidates.');
 if(!Array.isArray(scenarios)||scenarios.length<2||scenarios.length>MAX_SCENARIOS||new Set(scenarios.map(s=>s.id)).size!==scenarios.length||scenarios.some(s=>!s.id||typeof s.wind!=='function'))return fail('Need 2–3 distinct archived forecast cycles.');
 if(new Set(candidates.map(x=>x.id)).size!==candidates.length)return fail('Duplicate candidate IDs.');
 const rows=[],excluded=[];
 for(const candidate of candidates){
  if(opts.cancel?.())return fail('Cancelled.');
  const ref=candidate.reference?readRouteReference(candidate.reference):makeRouteReference(candidate.result,opts.targets);
  if(!ref){excluded.push({id:candidate.id,reason:'Invalid complete route.'});continue;}
  const checks=[];let failure=null;
  for(const s of scenarios){
   if(opts.cancel?.())return fail('Cancelled.');
   const maxTime=Math.min(opts.maxTime,s.maxTime??Infinity);
   let replay;
   try{replay=await replayPreviousRoute(ref,{...opts,maxTime,wind:s.wind});}
   catch(e){failure={id:candidate.id,scenario:s.id,reason:String(e.message||e)};break;}
   if(!replay.ok||replay.gateTimes?.length!==opts.targets.length||replay.eta>maxTime+1||replay.eta<=opts.departure){failure={id:candidate.id,scenario:s.id,reason:replay.reason||'Incomplete route.'};break;}
   checks.push({id:s.id,eta:replay.eta,nextEta:replay.gateTimes[0],distance:replay.distance,gateTimes:replay.gateTimes,...(captureCheckpoints?{checkpoints:captureCheckpoints(replay)}:{})});
   onProgress({candidate:candidate.id,scenario:s.id,completed:rows.length});
  }
  if(failure)excluded.push(failure);else rows.push({id:candidate.id,scenarios:checks});
 }
 // If the current Race candidate cannot be evaluated, don't present an
 // alternative as more robust: the crucial comparison is unavailable.
 if(referenceId&&!rows.some(r=>r.id===referenceId))return fail('Race reference could not be validated in all scenarios.',{excluded,rows});
 const rank=rankEnduranceMatrix(rows,{gateWeight:opts.targets.length>1?gateWeight:0,referenceId});
 return {...rank,excluded,rows};
}

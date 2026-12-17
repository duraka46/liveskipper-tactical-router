import {adaptiveRank,routeSections,checkpointTimes} from './adaptive-rank-7172.js';
import {distance} from './core-7165.js';
import {makeRouteReference} from './route-compare-7168.js';
import {evaluateEndurance,rankEnduranceMatrix} from './endurance-7173.js';
import {refineStrategicNeighborhood} from './strategic-neighborhood-718-fine.js';
import {steeringMetrics} from './precision-716.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';

// Only display a fully evaluated current-forecast route with real commands.
// No geometry-only proposal is ever substituted for the user's Race route.
export async function selectEnduranceRoute(race,alternatives,opts,scenarios,{onProgress=()=>{},gateWeight=.5,adaptive=false,strategicScan=null}={}){
 const fallback=reason=>({ok:false,reason,result:race});
 if(!race||race.partial||!makeRouteReference(race,opts.targets))return fallback('Cilj izvan horizonta ili ruta nije dovršena.');
 if(!Array.isArray(scenarios)||scenarios.length<2||new Set(scenarios.map(s=>s.id)).size!==scenarios.length)return fallback('Prethodni GFS nije dostupan.');
 if(scenarios.some(s=>s.maxTime<=opts.departure))return fallback('Prethodni GFS ne pokriva polazak.');
 if(opts.cancel?.())return fallback('Izračun zaustavljen.');
 const valid=r=>r&&!r.partial&&r.path?.length>1&&distance(r.path[0],opts.start)<.00001&&Math.abs(r.path[0].time-opts.departure)<1&&r.path.at(-1).time<=opts.maxTime+1&&!!makeRouteReference(r,opts.targets);
 if(!valid(race))return fallback('Race ruta nije potvrđena od iste pozicije.');
 const direct=await generateEnduranceDirect(opts,{onProgress:p=>onProgress({phase:'direct',...p})});
 const choices=[{id:'race',result:race}];
 const seen=new Set([signature(race)]);
 // Keep a small number of current-forecast alternatives; prefer distinct
 // first commands. Never rerun or alter the underlying Race search.
 const other=(alternatives||[]).filter(valid).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time);
 for(const r of other){
  const k=signature(r);if(seen.has(k))continue;seen.add(k);choices.push({id:'search-'+choices.length,result:r});if(choices.length>=3)break;
 }
 for(const c of direct){if(!valid(c.result))continue;const k=signature(c.result);if(seen.has(k))continue;seen.add(k);choices.push(c);if(choices.length>=12)break;}
 // Preserve every pre-existing candidate slot. The extra reserved slots
 // compare multi-hour deviations, not merely the fastest direct geometry.
 for(const c of strategicScan?.candidates||[]){
  if(!valid(c.result))continue;
  const k=signature(c.result);if(seen.has(k))continue;seen.add(k);choices.push(c);
  if(choices.length>=24)break;
 }
 if(choices.length<2)return fallback('Nema druge potvrđene putanje za usporedbu.');
 const sections=adaptive?routeSections(opts):null;
 const ranking=await evaluateEndurance(choices,opts,scenarios,{referenceId:'race',gateWeight,captureCheckpoints:sections?(replay=>checkpointTimes(replay,sections,opts.departure)):null,onProgress:p=>onProgress({phase:'replay',...p})});
 if(!ranking.ok)return fallback(ranking.reason);
 // The current forecast is always the last scenario. Fixed-path replay can
 // differ from the physical command plan (especially constant TWA). Reject
 // materially inconsistent candidates rather than displaying a misleading ETA.
 const currentId=scenarios.at(-1).id;
 let matched=ranking.rows.filter(row=>{
  const c=choices.find(k=>k.id===row.id),s=row.scenarios.find(x=>x.id===currentId);
  return c&&s&&Math.abs(s.eta-c.result.path.at(-1).time)<=60000;
 });
 if(!matched.some(x=>x.id==='race'))return fallback('Race putanja se ne može pouzdano ponovno odjedriti.');
 let adaptiveResult=adaptive?adaptiveRank(matched,choices.filter(c=>matched.some(r=>r.id===c.id)),opts,scenarios,sections,'race'):null;
 let reRank=adaptiveResult||rankEnduranceMatrix(matched,{gateWeight:opts.targets.length>1?gateWeight:0,referenceId:'race'});
 if(!reRank.ok)return fallback(reRank.reason);
 // Refine the chosen strategy only; baseline choices and exact physics remain untouched.
 const initialId=reRank.selectedId,initial=choices.find(c=>c.id===initialId);
 let neighborhood={tested:0,candidates:[]},neighborhoodAccepted=0,fineAccepted=0;
 if(initial&&opts.quality!=='fast'&&!opts.cancel?.()){
  try{neighborhood=await refineStrategicNeighborhood(initial.result,opts,{gateWeight,onProgress,experimentalFine:true});
  const challengers=neighborhood.candidates.filter(c=>!c.id.startsWith('fine-')&&valid(c.result)&&!seen.has(signature(c.result)));
  if(challengers.length>=2){
   const checked=await evaluateEndurance(challengers,opts,scenarios,{gateWeight,captureCheckpoints:sections?(replay=>checkpointTimes(replay,sections,opts.departure)):null,onProgress:p=>onProgress({phase:'neighborhood-replay',...p})});
   if(checked.ok){
    const extra=checked.rows.filter(row=>{
     const c=challengers.find(k=>k.id===row.id),s=row.scenarios.find(x=>x.id===currentId);
     return c&&s&&Math.abs(s.eta-c.result.path.at(-1).time)<=60000;
    });
    const combined=[...matched,...extra],all=[...choices,...challengers.filter(c=>extra.some(r=>r.id===c.id))];
    const nextAdaptive=adaptive?adaptiveRank(combined,all.filter(c=>combined.some(r=>r.id===c.id)),opts,scenarios,sections,initialId):null;
    const next=nextAdaptive||rankEnduranceMatrix(combined,{gateWeight:opts.targets.length>1?gateWeight:0,referenceId:initialId});
    // If Adaptive was confirmed previously, never degrade it to a fallback merely to refine.
    if(next.ok&&(!adaptiveResult||nextAdaptive)){
     matched=combined;choices.splice(0,choices.length,...all);reRank=next;adaptiveResult=nextAdaptive;neighborhoodAccepted=extra.length;
    }
   }
  }
  // Separate replay batch avoids the existing limit of 24. Coarse ranking and
  // fallback stay intact. Only permit a fine choice if it dominates the
  // actual selected coarse result at every real gate and in every scenario.
  const baselineId=reRank.selectedId,baselineRow=matched.find(r=>r.id===baselineId),baselineChoice=choices.find(c=>c.id===baselineId);
  const known=new Set(choices.map(c=>signature(c.result)));
  const fineChoices=neighborhood.candidates.filter(c=>c.id.startsWith('fine-')&&valid(c.result)&&!known.has(signature(c.result)));
  if(baselineRow&&baselineChoice&&fineChoices.length>=2&&!opts.cancel?.()){
   const fineCheck=await evaluateEndurance(fineChoices,opts,scenarios,{gateWeight,captureCheckpoints:sections?(replay=>checkpointTimes(replay,sections,opts.departure)):null,onProgress:p=>onProgress({phase:'fine-replay',...p})});
   if(fineCheck.ok){
    const m=steeringMetrics(baselineChoice.result.path);
    const safe=fineCheck.rows.filter(row=>{
     const c=fineChoices.find(k=>k.id===row.id),s=row.scenarios.find(x=>x.id===currentId);
     if(!c||!s||Math.abs(s.eta-c.result.path.at(-1).time)>60000||c.result.path.at(-1).time>baselineChoice.result.path.at(-1).time+1000)return false;
     const b=steeringMetrics(c.result.path);
     return ['commands','rapid','alternating','hard','sharp'].every(k=>b[k]<=m[k])&&b.tacks+b.gybes<=m.tacks+m.gybes&&
      row.scenarios.every((q,i)=>q.eta<=baselineRow.scenarios[i].eta+1000&&q.gateTimes.every((v,j)=>v<=baselineRow.scenarios[i].gateTimes[j]+1000))&&
      row.scenarios.some((q,i)=>baselineRow.scenarios[i].eta-q.eta>=10000);
    });
    if(safe.length){
     const add=fineChoices.filter(c=>safe.some(r=>r.id===c.id)),combined=[...matched,...safe],all=[...choices,...add];
     const aa=adaptive?adaptiveRank(combined,all.filter(c=>combined.some(r=>r.id===c.id)),opts,scenarios,sections,baselineId):null;
     const rr=aa||rankEnduranceMatrix(combined,{gateWeight:opts.targets.length>1?gateWeight:0,referenceId:baselineId});
     if(rr.ok&&(!adaptiveResult||aa)&&safe.some(r=>r.id===rr.selectedId)){
      matched=combined;choices.splice(0,choices.length,...all);reRank=rr;adaptiveResult=aa;fineAccepted=safe.length;
     }
    }
   }
  }
  }catch(e){if(opts.cancel?.())return fallback('Izračun zaustavljen.');console.warn('Optional neighborhood skipped',e?.message||e);}
 }
 const selected=choices.find(c=>c.id===reRank.selectedId),r=reRank.ranked.find(c=>c.id===reRank.selectedId),base=reRank.ranked.find(c=>c.id==='race');
 if(!selected||!valid(selected.result)||opts.cancel?.())return fallback('Endurance putanja nije potvrđena.');
 const metadata={mode:adaptiveResult?'adaptive':'endurance',...(adaptive?{adaptiveConfirmed:!!adaptiveResult,stability:adaptiveResult?.profile??null,checkpointCount:adaptiveResult?.checkpointCount??0}:{}),strategicTested:strategicScan?.tested??0,strategicCandidates:matched.filter(r=>r.id.startsWith('strategic-')).length,candidateCount:matched.length,neighborhoodTested:neighborhood.tested,neighborhoodAccepted,fineAccepted,fineTested:neighborhood.fineTested??0,neighborhoodInitialId:initialId,scenarioIds:reRank.scenarioIds,score:r.score,raceScore:base.score,currentEtaDeltaMs:selected.result.path.at(-1).time-race.path.at(-1).time,rows:reRank.ranked.map(x=>({id:x.id,score:x.score,worstFinish:x.worstFinish,worstNext:x.worstNext,scenarios:x.scenarios})),selectedId:selected.id};
 return {ok:true,result:{...selected.result,endurance:metadata},metadata};
}
function signature(r){
 const p=r.path;return [p.length,Math.round(p.at(-1).time/1000),p[1]?.mode,p[1]?.hdg,p[1]?.signed,...p.filter(q=>q.finished).flatMap(q=>[q.lat.toFixed(5),q.lon.toFixed(5)])].join('|');
}

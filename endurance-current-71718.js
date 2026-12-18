// The newest deterministic GFS is the planning forecast, not one member of
// an equally likely ensemble with older cycles. Older runs are stress tests.
// Current ETA is a hard eligibility guard; historical risk can only decide
// between near-equivalent current-forecast routes.
import {makeRouteReference,readRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {auditPrintedSchedule} from './commands-71715.js';
const M=60000,EPS=5000,MAX=24;
export const FINISH_POLICY=Object.freeze({
 mode:'current-gfs-first',finishShare:.85,gateShare:.15,gateWeight:.15/.85,
 maxCurrentFinishDelayMs:M,numericalToleranceMs:EPS,previousCycleWeight:.1,
 maxPreviousRiskPenaltyMs:M,maxCurrentGatePenaltyMs:M
});
const fail=(reason,extra={})=>({ok:false,reason,...extra});
const valid=s=>s?.ok!==false&&Number.isFinite(s?.eta)&&Number.isFinite(s?.nextEta)&&s.nextEta<=s.eta;
export function rankFinishFirst(rows,{gateWeight=FINISH_POLICY.gateWeight,referenceId=null}={}){
 if(!Array.isArray(rows)||!rows.length||!Number.isFinite(gateWeight)||gateWeight<0||gateWeight>2)return fail('Nema potvrđenih kandidata.');
 const ids=rows[0].scenarios?.map(s=>s.id);
 if(!ids?.length||new Set(ids).size!==ids.length||new Set(rows.map(r=>r.id)).size!==rows.length||
  rows.some(r=>r.scenarios?.length!==ids.length||r.scenarios.some((s,i)=>s.id!==ids[i])||!valid(r.scenarios.at(-1))))return fail('Nepotpuna provjera aktualnog GFS-a.');
 const minima=ids.map((_,i)=>({eta:Math.min(...rows.filter(r=>valid(r.scenarios[i])).map(r=>r.scenarios[i].eta)),nextEta:Math.min(...rows.filter(r=>valid(r.scenarios[i])).map(r=>r.scenarios[i].nextEta))}));
 const fastest=minima.at(-1).eta,policy=FINISH_POLICY;
 const ranked=rows.map(r=>{
  const scenarios=r.scenarios.map((s,i)=>valid(s)?{...s,finishRegret:s.eta-minima[i].eta,nextRegret:s.nextEta-minima[i].nextEta,loss:s.eta-minima[i].eta+gateWeight*(s.nextEta-minima[i].nextEta)}:{...s,ok:false,eta:null,nextEta:null,finishRegret:null,nextRegret:null,loss:null});
  const now=scenarios.at(-1),past=scenarios.slice(0,-1),known=past.filter(valid);
  const oldRisk=known.length?Math.max(...known.map(s=>s.finishRegret)):0;
  const previousRiskPenaltyMs=known.length!==past.length?policy.maxPreviousRiskPenaltyMs:Math.min(policy.maxPreviousRiskPenaltyMs,policy.previousCycleWeight*oldRisk);
  const score=now.finishRegret+Math.min(policy.maxCurrentGatePenaltyMs,gateWeight*now.nextRegret)+previousRiskPenaltyMs;
  const knownAll=scenarios.filter(valid);
  return {...r,scenarios,score,currentFinishRegret:now.finishRegret,previousRiskPenaltyMs,previousRiskConfirmed:known.length===past.length,
   worstFinish:Math.max(...knownAll.map(s=>s.finishRegret)),worstNext:Math.max(...knownAll.map(s=>s.nextRegret)),
   finishEligible:now.finishRegret<=policy.maxCurrentFinishDelayMs};
 }).sort((a,b)=>a.score-b.score||a.currentFinishRegret-b.currentFinishRegret||a.id.localeCompare(b.id));
 const eligible=ranked.filter(r=>r.finishEligible);
 const first=eligible[0],reference=eligible.find(r=>r.id===referenceId);
 const selected=reference&&reference.score<=first.score+EPS?reference:first;
 return {ok:true,gateWeight,selectedId:selected.id,ranked,scenarioIds:ids,
  finishPolicy:{...policy,currentScenarioId:ids.at(-1),fastestCurrentEta:fastest,eligibleCount:eligible.length,selectedCurrentDelayMs:selected.currentFinishRegret}};
}
// A legal complete current-forecast route must never be disqualified just
// because an archived deterministic forecast has no complete replay.
export async function evaluateEndurance(candidates,opts,scenarios,{gateWeight=FINISH_POLICY.gateWeight,referenceId=null,onProgress=()=>{},captureCheckpoints=null}={}){
 if(!Array.isArray(candidates)||!candidates.length||candidates.length>MAX||new Set(candidates.map(x=>x.id)).size!==candidates.length)return fail('Neispravni kandidati.');
 if(!Array.isArray(scenarios)||!scenarios.length||scenarios.length>3||new Set(scenarios.map(s=>s.id)).size!==scenarios.length||scenarios.some(s=>!s.id||typeof s.wind!=='function'))return fail('Neispravni GFS ciklusi.');
 const rows=[],excluded=[];
 for(const c of candidates){
  if(opts.cancel?.())return fail('Izračun zaustavljen.');
  const ref=c.reference?readRouteReference(c.reference):makeRouteReference(c.result,opts.targets);
  if(!ref){excluded.push({id:c.id,reason:'Ruta nije dovršena.'});continue;}
  const checks=Array(scenarios.length);let currentOK=false;
  // Validate current first so invalid current paths do not waste old replays.
  for(let i=scenarios.length-1;i>=0;i--){
   if(opts.cancel?.())return fail('Izračun zaustavljen.');
   const s=scenarios[i],maxTime=Math.min(opts.maxTime,s.maxTime??Infinity);let r;
   // An audited integer HDG/TWA schedule is stronger current-forecast
   // evidence than re-aiming at every original waypoint (which changes the
   // steering model). Re-audit rather than trusting an exported flag.
   if(i===scenarios.length-1&&c.result?.commandAudit?.checked&&!c.result.partial){
    try{
     const path=c.result.path,a=await auditPrintedSchedule(c.result,{...opts,maxTime,wind:s.wind});
     const gates=path.filter(p=>p.finished).map(p=>p.time);
     if(a.checked&&a.maxDriftNM<=.01&&gates.length===opts.targets.length&&Math.abs(path[0].time-opts.departure)<1&&
       path.slice(1).every(p=>Number.isInteger(p.hdg)&&(p.mode!=='TWA'||Number.isInteger(p.signed))))
      r={ok:true,eta:path.at(-1).time,gateTimes:gates,distance:path.at(-1).total,source:'verified-schedule'};
    }catch{}
   }
   if(!r)try{r=await replayPreviousRoute(ref,{...opts,maxTime,wind:s.wind});}catch(e){r={ok:false,reason:String(e.message||e)};}
   const ok=r.ok&&r.gateTimes?.length===opts.targets.length&&r.eta<=maxTime+1&&r.eta>opts.departure;
   if(!ok){
    const reason=r.reason||'Cilj nije potvrđen.';
    if(i===scenarios.length-1){excluded.push({id:c.id,scenario:s.id,reason});break;}
    checks[i]={id:s.id,ok:false,eta:null,nextEta:null,reason};
   }else{
    checks[i]={id:s.id,ok:true,eta:r.eta,nextEta:r.gateTimes[0],distance:r.distance,gateTimes:r.gateTimes,...(r.source?{source:r.source}:{}),...(captureCheckpoints&&r.track?{checkpoints:captureCheckpoints(r)}:{})};
    if(i===scenarios.length-1)currentOK=true;
   }
   onProgress({candidate:c.id,scenario:s.id,completed:rows.length});
  }
  if(currentOK)rows.push({id:c.id,scenarios:checks});
 }
 if(referenceId&&!rows.some(r=>r.id===referenceId))return fail('Race ruta nije potvrđena prema aktualnom GFS-u.',{excluded,rows});
 return {...rankFinishFirst(rows,{gateWeight:opts.targets.length>1?gateWeight:0,referenceId}),excluded,rows};
}

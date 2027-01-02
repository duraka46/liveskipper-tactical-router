import {resolveGateCorridors} from './gate-corridor-window-71855.js';
import {challengeCorridors as legacy,corridorWindows,windContrast} from './gate-corridors-71748.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {routeRisk} from './core-71750.js';
import {pathKey,collectRoutes} from './route-candidates-71750.js';
export {corridorWindows,windContrast};
const eta=r=>r.path.at(-1).time;
// Preserve the 7.17.50 sequence of accepted legacy branches: adopting a new
// early candidate must not prevent the old downstream strategic search from
// finding a better finish. All already calculated complete routes compete in
// one strict current-forecast audit, including prior windows' valid branches.
export async function challengeCorridors(base,o,{solver=resolveGateCorridors,progress=()=>{},...config}={}){
 if(!corridorWindows(base,o).length)return base;
 const begun=Date.now(),all=[];
 const previous=await legacy(base,o,{...config,progress,solver:async(b,opts,w,zones)=>{
  const rows=await solver(b,opts,w,zones,config.solveGateStitches);
  if(Array.isArray(rows))all.push(...rows);
  return rows?.legacyRows??rows;
 }});
 if(o.cancel?.())return base;
 const legacyReport=previous.gateCorridors??{},rows=collectRoutes(previous,...all).filter(r=>!r.partial&&r.path.length>1);
 const report={...legacyReport,legacyEta:eta(previous),exactCandidates:rows.length,additionalCandidates:Math.max(0,all.length-(legacyReport.tested??0)),strictTested:0,strictVerified:0,strictTrials:[]};
 // Base was already independently validated by fastestVerified. A candidate
 // from the legacy stage never gets trusted solely because it carries a flag.
 let winner=base;
 const seen=new Set([pathKey(base.path)]);
 for(const r of rows.sort((a,b)=>eta(a)-eta(b))){
  if(o.cancel?.())return base;
  if(eta(r)>=eta(winner))break;
  const key=pathKey(r.path);if(seen.has(key))continue;seen.add(key);
  report.strictTested++;progress({phase:'eta-first',tested:report.strictTested,total:rows.length});
  const trial={eta:eta(r)};report.strictTrials.push(trial);
  try{
   const a=await verifyFinal(r,o);
   if(!a.checked||!a.gateAudit?.ok){trial.status='audit-failed';continue;}
   report.strictVerified++;trial.status='adopted';
   const {rawRoute,optimizationCandidates,searchAlternatives,...meta}=base;
   winner={...meta,...r,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(r)-eta(base)}};
   // Sorted by actual ETA: the first verified candidate is the fastest.
   break;
  }catch{trial.status='failed';}
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,gateCorridors:report};
}

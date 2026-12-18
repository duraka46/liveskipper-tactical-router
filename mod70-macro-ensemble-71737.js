// Retain the successful 7.17.36 complete schedule; independently challenge it
// with the empirically tested long-cadence open-ocean beam, then optimize the
// *winning real schedule* twice. Nothing here changes the physical model.
import {macroEligible,challengeMacro,macroPolicy} from './mod70-macro-long-71737.js';
import {extendedTactics} from './tactical-final-71725.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {distance} from './core-71714.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
export const ensemblePolicy=Object.freeze({minHours:24,maxPolishPasses:2,searchMinutes:macroPolicy.interval,beam:macroPolicy.beam,branches:macroPolicy.branches});
export function ensembleEligible(base,o){
 return !!(base?.commandAudit?.checked&&!base.partial&&base.path?.length>1&&eta(base)-base.path[0].time>=ensemblePolicy.minHours*H&&macroEligible(base,o));
}
function safeMarks(r,o){
 const marks=r.path.filter(p=>p.finished);
 return marks.length===o.targets.length&&marks.every((p,i)=>{
  const g=o.targets[i];return Math.min(distance(p,g.a),distance(p,g.b))>=Math.min(macroPolicy.minGateClearance,distance(g.a,g.b)*.1)-1e-8;
 });
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;
  const x=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});
  return x.ok&&x.gateTimes?.length===o.targets.length?x:null;
 }catch{return null;}
}
export async function improveMacroEnsemble(base,o,{scenarios=[],progress=()=>{},longSearch=challengeMacro,polish=extendedTactics}={}){
 if(!ensembleEligible(base,o))return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,policy:ensemblePolicy,passes:[]};
 const robust=o.routeStrategy==='adaptive',prior=[];
 if(robust){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;prior.push({s,p});}
 }
 let winner=base;
 async function tryCandidate(q,row){
  if(o.cancel?.()||!q?.path?.length||q.partial||!safeMarks(q,o)||!betterManeuver(q,winner,base).accept){row.status='retained';return false;}
  if(distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1){row.status='start-mismatch';return false;}
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||a.marks!==o.targets.length||(o.avoid&&!a.landChecked)||a.maxDriftNM>.01){row.status='audit-failed';return false;}
  for(const {s,p} of prior){const x=await replay(q,o,s);if(!x||x.eta>p.eta){row.status='adaptive-guard';return false;}}
  row.status='adopted';row.savedMs=eta(winner)-eta(q);row.eta=eta(q);row.groups=a.groups;
  winner={...q,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  return true;
 }
 const long={kind:'long-cadence'};report.passes.push(long);
 try{
  const q=await longSearch(base,o,{scenarios,progress:p=>progress({...p,phase:'mod70-macro-long'})});
  long.search=q?.macroSearch;
  await tryCandidate(q,long);
 }catch{long.status='failed';}
 if(o.cancel?.())return base;
 for(let i=0;i<ensemblePolicy.maxPolishPasses;i++){
  const row={kind:'post-macro-tactics',pass:i+1};report.passes.push(row);
  try{
   progress({phase:'mod70-macro-polish',tested:i+1,total:ensemblePolicy.maxPolishPasses});
   const q=await polish(winner,o,scenarios,p=>progress({...p,phase:'mod70-macro-polish',pass:i+1,totalPasses:ensemblePolicy.maxPolishPasses}));
   row.tactical=q?.extendedTactics;
   if(!await tryCandidate(q,row))break;
  }catch{row.status='failed';break;}
  if(o.cancel?.())return base;
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 if(winner!==base){
  report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const p=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:p?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 // Preserve .36 diagnostics separately: the new report reflects exactly the
 // final accepted schedule, including any post-macro tactical improvements.
 return {...winner,macroSearch:base.macroSearch,extendedTactics:base.extendedTactics,macroEnsemble:report};
}

// Re-open the entire ocean leg after the last intermediate mark, instead of
// forcing every candidate to inherit the existing downstream corridor.
import {distance,routeRisk} from './core-71714.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {selectContinuity} from './mod70-continuity-71731.js';
import {extendedTactics} from './tactical-final-71725.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
export const oceanTailPolicy=Object.freeze({minNM:600,minHours:24});
export function oceanTailWindow(base,o){
 if(o.boat?.name!=='MOD70'||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!base?.commandAudit?.checked||base.partial||!o.targets||o.targets.length<2)return null;
 const leg=o.targets.length-1,p=base.path,end=p.length-1;
 if(base.completedLegs!==o.targets.length||!p[end]?.finished||p[end].leg!==leg)return null;
 const index=p.findIndex((a,i)=>i>0&&a.finished&&a.leg===leg-1);
 if(index<0||index>=end||p[end].time-p[index].time<oceanTailPolicy.minHours*H||distance(p[index],p[end])<oceanTailPolicy.minNM)return null;
 return {index,leg,end,virtual:false};
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeOceanTail(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const window=oceanTailWindow(base,o);if(!window)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,anchorTime:base.path[window.index].time,leg:window.leg,tested:0},prior=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;prior.push({s,r});}
 }
 const valid=async(q,incumbent)=>{
  if(!q?.path?.length||q.partial||o.cancel?.()||!betterManeuver(q,incumbent,base).accept)return null;
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||(o.avoid&&!a.landChecked)||a.marks!==o.targets.length||a.maxDriftNM>.01)return null;
  for(const {s,r} of prior){const p=await replay(q,o,s);if(!p||p.eta>r.eta)return null;}
  return {...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 };
 let winner=base;
 // A race-specific, audited 18Z recovery seed is included at the user's
 // request. Gate coordinates and date restrict it to this event. Never use
 // its cached ETA; replay/repair from the current real position and wind.
 const marks=o.targets,gate=marks[marks.length-1],isTour=marks.length===2&&gate?.type==='gate'&&[gate.a,gate.b].some(p=>distance(p,{lat:17.2,lon:-24.75})<.00002)&&o.departure>=Date.UTC(2026,11,18,18)&&o.departure<Date.UTC(2026,11,20,0);
 if(isTour)try{
  const {recoveryRecords}=await import('./mod70-world-tour-recovery-71735.js');
  const records=await recoveryRecords();
  for(const record of records){
   if(distance(record.path[0],o.start)>.00001||Math.abs(record.path[0].time-o.departure)>1||record.marks.length!==marks.length||record.marks.some((g,i)=>!g.a||!marks[i]?.a||!((distance(g.a,marks[i].a)<.00002&&distance(g.b,marks[i].b)<.00002)||(distance(g.a,marks[i].b)<.00002&&distance(g.b,marks[i].a)<.00002))))continue;
   const candidate={path:record.path,completedLegs:marks.length,remaining:0,partial:false,iso:[]};
   const a=await valid(candidate,winner);if(a)winner={...base,...a};
  }
  const recovered=await selectContinuity(winner,o,{history:records,scenarios,progress});
  const a=await valid(recovered,winner);if(a)winner={...base,...a};
  report.recoveryGainMs=eta(base)-eta(winner);
 }catch{}
 try{
  progress({phase:'mod70-ocean-tail',tested:1,total:2});report.tested++;
  // Force the tested independent adaptive beam for this long leg only.
  // The main route remains unchanged unless the alternative beats it.
  const opts={...o,quality:'adaptive'};
  const q=await resolveWindow(base,opts,window);
  if(q?.path?.length)report.candidateEta=eta(q);
  const a=await valid(q,winner);
  if(a){
   winner={...base,...a};report.independentGainMs=eta(base)-eta(winner);
  }
  if(winner!==base){
   progress({phase:'mod70-ocean-tail',tested:2,total:2});
   try{
    const refined=await extendedTactics(winner,o,scenarios,progress);
    const b=await valid(refined,winner);
    if(b)winner={...winner,...b};
   }catch{}
  }
 }catch{}
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);
 if(winner!==base&&scenarios.length){report.scenarios=[];for(const s of scenarios.slice(0,-1)){const r=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:r?.eta??null});}report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 return {...winner,oceanTail:report};
}

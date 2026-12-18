// Protect geographically distinct start corridors from distance-to-gate
// pruning. A wind shift, not a stronger-wind threshold, triggers the check.
// The accepted schedule is always a fully audited improvement.
import {integrateCommand,bestVMG,diff,norm,routeRisk} from './core-71714.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
export const launchCorridorPolicy=Object.freeze({minHours:6,maxHours:36,minWind:15,minShift:18,horizon:6,holds:[180,120],offsets:[8,18],limit:4});
function eligible(b,o){return o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&b?.commandAudit?.checked&&!b.partial&&o.targets?.length&&!o.cancel?.();}
export function launchCorridorTasks(base,o){
 if(!eligible(base,o))return null;
 const p=base.path,a=p[0],end=p.findIndex((q,i)=>i>0&&q.finished&&q.leg===0),policy=launchCorridorPolicy;
 if(end<0||p[end].time-a.time<policy.minHours*H||p[end].time-a.time>policy.maxHours*H)return null;
 const w=o.wind(a.lat,a.lon,a.time);
 if(!w||!Number.isFinite(w.twd)||!(w.tws>=policy.minWind))return null;
 // Look along the existing schedule for a material veer/back. It is
 // sufficient to observe a shift, even when wind strength is unchanged.
 const seen=[w.twd];for(let k=1;k<=policy.horizon;k++){
  const q=p.find(x=>x.time>=a.time+k*H);if(!q||q.leg!==0)break;
  const x=o.wind(q.lat,q.lon,q.time);if(x&&Number.isFinite(x.twd))seen.push(x.twd);
 }
 const shift=Math.max(...seen.flatMap(x=>seen.map(y=>diff(x,y))));
 if(shift<policy.minShift)return null;
 const up=bestVMG(w.tws,o.boat).up.a,window={index:0,leg:0,end,virtual:false},tasks=[];
 // Two independent holds on each side of the wind. No proximity, VMG,
 // stronger-wind, or fast reconnect filter. Each prefix physically sails
 // for its duration, then independently searches the real next gate.
 for(let i=0;i<policy.holds.length;i++)for(const side of [1,-1]){
  const h=norm(Math.round((w.twd+side*(up+policy.offsets[i]))/5)*5),minutes=policy.holds[i];
  const z=integrateCommand(a,{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[0],true);
  if(z?.samples?.length&&!z.finish&&z.nm>0)tasks.push({w:window,forced:{h,minutes,z},side});
 }
 return {shift,initialWind:w.tws,initialDirection:w.twd,tasks};
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeLaunchCorridors(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const x=launchCorridorTasks(base,o);if(!x?.tasks.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,shift:x.shift,initialWind:x.initialWind,initialDirection:x.initialDirection,tested:0,verified:0,trials:[]},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 }
 let winner=base,pending=null;
 const tasks=x.tasks.slice(0,launchCorridorPolicy.limit);
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,o,()=>{});}catch{}
 for(const [i,t] of tasks.entries()){
  if(o.cancel?.())return base;
  const row={heading:t.forced.h,hold:t.forced.minutes,side:t.side};report.trials.push(row);report.tested++;
  progress({phase:'mod70-launch-corridor',tested:report.tested,total:tasks.length});
  let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(base,o,t.w,t.forced);}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.eta=eta(q);row.firstGate=q.path.find(p=>p.finished)?.time;row.gainMs=eta(base)-eta(q);
  const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
  if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||(o.avoid&&!a.landChecked)||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  report.verified++;row.status='verified';
  winner={...base,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 if(winner!==base){report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);report.scenarios=[];for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 return {...winner,launchCorridors:report};
}

// Challenge short fast reaches away from the next mark before a major tack.
// A local VMG deficit is a trigger for wider search, never a veto: the
// incumbent and every alternative compete on real full-race arrival time.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,lonNorm,distance,targetPosition,sailingBearing,integrateCommand,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
export const reachPolicy=Object.freeze({lookaheadHours:12,minHold:20,maxHold:120,minTWA:70,maxTWA:110,maxProgressRatio:.2,minTurn:60,minRejoinHours:6,maxRejoinHours:12,offsets:[12,-3,6,20]});
export function reachWindow(base,o){
 if(o.boat?.name!=='MOD70'||o.steeringMode==='twa'||o.tacticalOptimizer===false||!base?.commandAudit?.checked||base.partial||!o.targets?.length||o.cancel?.())return null;
 const p=base.path,gs=displayedGroups(p),policy=reachPolicy;
 for(let i=0;i<gs.length-1;i++){
  const g=gs[i],n=gs[i+1],duration=(g.end.time-g.start.time)/M;
  if(g.start.time-p[0].time>policy.lookaheadHours*H)break;
  if(g.mode!=='HDG'||g.end.finished||g.leg!==n.leg||duration<policy.minHold||duration>policy.maxHold)continue;
  const goal=o.targets[g.leg],along=g.end.total-g.start.total;
  if(!goal||!(along>0))continue;
  let weighted=0;
  for(let j=g.first;j<=g.last;j++)weighted+=p[j].twa*(p[j].time-p[j-1].time);
  const meanTWA=weighted/(g.end.time-g.start.time);
  const ratio=(distance(g.start,targetPosition(g.start,goal))-distance(g.end,targetPosition(g.end,goal)))/along;
  const turn=diff(actual(g.end),actual(p[n.first]));
  if(!(meanTWA>=policy.minTWA&&meanTWA<=policy.maxTWA&&ratio<=policy.maxProgressRatio&&turn>=policy.minTurn))continue;
  const end=gs.find((a,k)=>k>i+1&&a.leg===g.leg&&!a.end.finished&&a.end.time-g.start.time>=policy.minRejoinHours*H&&a.end.time-g.start.time<=policy.maxRejoinHours*H);
  if(!end)continue;
  const heading=norm(Math.round(actual(p[g.first]))),direction=Math.sign(lonNorm(sailingBearing(g.start,targetPosition(g.start,goal))-heading))||1;
  const minutes=Math.max(15,Math.round(duration/15)*15);
  const w={index:g.first-1,leg:g.leg,end:end.last,virtual:true,anchorTime:g.start.time,endTime:end.end.time};
  return {w,heading,minutes,direction,turn,meanTWA,ratio,key:[g.key,g.start.lat,g.start.lon,g.start.time,g.end.time,n.key,end.end.lat,end.end.lon,end.end.time].join(':')};
 }
 return null;
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeReach(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const x=reachWindow(base,o);if(!x)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,turn:x.turn,heading:x.heading,meanTWA:x.meanTWA,progressRatio:x.ratio,anchorTime:x.w.anchorTime,rejoinTime:x.w.endTime,tested:0,verified:0,trials:[]};
 const robust=o.routeStrategy==='adaptive',old=[];
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 const tasks=[];
 for(const a of reachPolicy.offsets){
  const h=norm(x.heading+x.direction*a),minutes=x.minutes,z=integrateCommand(base.path[x.w.index],{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[x.w.leg],true);
  if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z}});
 }
 if(!tasks.length)return base;
 let winner=base,pending=null;
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,o,()=>{});}catch{}
 for(const [i,t] of tasks.entries()){
  if(o.cancel?.())return base;
  report.tested++;const row={heading:t.forced.h,minutes:t.forced.minutes};report.trials.push(row);
  progress({phase:'mod70-reach-rejoin',tested:report.tested,total:tasks.length});
  let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(base,o,t.w,t.forced);}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.gainMs=eta(base)-eta(q);
  const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
  if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  report.verified++;row.status='verified';
  winner={...base,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(o.cancel?.())return base;
 if(winner!==base){
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,reachRejoin:report};
}

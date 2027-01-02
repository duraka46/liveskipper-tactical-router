// MOD70: challenge a brief initial tack followed by a sustained opposite
// course. The original order remains eligible; compare complete executable
// routes on the same GFS, with unchanged physics and maneuver policy.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,integrateCommand,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
export const initialPolicy=Object.freeze({shortMinutes:15,minTurn:65,minNextMinutes:30,minRejoinHours:6,maxRejoinHours:12});
export function initialWindow(base,opts){
 if(opts.boat?.name!=='MOD70'||opts.steeringMode==='twa'||opts.tacticalOptimizer===false||!base?.commandAudit?.checked||base.partial||!opts.targets?.length||opts.cancel?.())return null;
 const p=base.path,gs=displayedGroups(p),[a,b]=gs;
 if(!a||!b||a.first!==1||a.leg!==b.leg||a.end.finished||b.end.finished)return null;
 const short=(a.end.time-a.start.time)/M,long=(b.end.time-b.start.time)/M;
 const turn=diff(actual(a.end),actual(p[b.first]));
 if(!(short>0&&short<=initialPolicy.shortMinutes&&long>=initialPolicy.minNextMinutes&&turn>=initialPolicy.minTurn))return null;
 const end=gs.find((g,i)=>i>1&&g.leg===a.leg&&!g.end.finished&&g.end.time-a.start.time>=initialPolicy.minRejoinHours*H&&g.end.time-a.start.time<=initialPolicy.maxRejoinHours*H);
 if(!end)return null;
 const w={index:0,leg:a.leg,end:end.last,virtual:true,anchorTime:a.start.time,endTime:end.end.time};
 const heading=norm(Math.round(actual(p[b.first])));
 return {w,heading,short,long,turn,key:[a.key,b.key,a.end.time,b.end.time,end.end.lat,end.end.lon,end.end.time].join(':')};
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeInitialRejoin(base,opts,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const x=initialWindow(base,opts);if(!x)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,initialMinutes:x.short,turn:x.turn,rejoinTime:x.w.endTime,tested:0,verified:0,trials:[]};
 const robust=opts.routeStrategy==='adaptive',old=[];
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,opts,s);if(!r)return base;old.push({s,r});}
 const tasks=[];
 for(const minutes of [...new Set([x.short,Math.min(60,x.long)])]){
  const h=x.heading,z=integrateCommand(base.path[0],{mode:'HDG',h},minutes,opts.wind,opts.boat,opts.land,opts.targets[x.w.leg],true);
  if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z}});
 }
 if(!tasks.length)return base;
 let winner=base,pending=null;
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,opts,()=>{});}catch{}
 for(const [i,t] of tasks.entries()){
  if(opts.cancel?.())return base;
  const row={heading:t.forced.h,minutes:t.forced.minutes};report.trials.push(row);report.tested++;
  progress({phase:'mod70-initial-rejoin',tested:report.tested,total:tasks.length});
  let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(base,opts,t.w,t.forced);}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.gainMs=eta(base)-eta(q);
  const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
  if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
  const a=await auditPrintedSchedule(q,opts);
  if(!a.checked||a.marks!==opts.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,opts,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  report.verified++;row.status='verified';
  winner={...base,...q,risk:routeRisk(q.path,opts.wind,opts.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(opts.cancel?.())return base;
 if(winner!==base){
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const t=await replay(winner,opts,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,initialRejoin:report};
}

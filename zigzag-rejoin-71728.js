// Challenge alternating short tacks as a single continuous tactical window.
// They are not prohibited: the original route remains eligible; a replacement
// must physically resail, pass every real mark, and improve full finish ETA.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {lonNorm,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length>0&&!o.cancel?.();
export const zigzagPolicy=Object.freeze({shortHoldMinutes:120,minTurn:65,minReversals:3,maxWindowHours:6,longRejoinHours:12,maxClusters:2});
const duration=g=>(g.end.time-g.start.time)/M;
const short=g=>!g.end.finished&&duration(g)>0&&duration(g)<=zigzagPolicy.shortHoldMinutes;
// The signed change is between distinct issued commands, not the small
// heading curvature within a locked TWA order.
export function zigzagWindows(base,opts){
 if(!eligible(base,opts))return [];
 const p=base.path,gs=displayedGroups(p),clusters=[];
 for(let i=0;i<gs.length-1;i++){
  const first=gs[i];
  if(!short(first))continue;
  let j=i,sign=0;
  while(j+1<gs.length){
   const a=gs[j],b=gs[j+1];
   if(!short(b)||a.leg!==b.leg||b.end.time-first.start.time>zigzagPolicy.maxWindowHours*H)break;
   const t=lonNorm(actual(p[b.first])-actual(a.end));
   if(!Number.isFinite(t)||Math.abs(t)<zigzagPolicy.minTurn||sign&&Math.sign(t)===sign)break;
   sign=Math.sign(t);j++;
  }
  if(j-i<zigzagPolicy.minReversals||gs[j].end.time-first.start.time<45*M)continue;
  const make=(a,b)=>({index:gs[a].first-1,leg:first.leg,end:gs[b].last,virtual:true,anchorTime:gs[a].start.time,endTime:gs[b].end.time});
  // Both the exact reversing window and an extended window are meaningful:
  // a fixed rejoin near the old endpoint may otherwise hide a future wind shift.
  const tasks=[{w:make(i,j),kind:'whole-cluster'}];
  const farther=gs.findIndex((g,k)=>k>j&&g.leg===first.leg&&!g.end.finished&&g.end.time-first.start.time>=6*H&&g.end.time-first.start.time<=zigzagPolicy.longRejoinHours*H);
  if(farther>=0)tasks.push({w:make(i,farther),kind:'extended-rejoin'});
  if(j-i>=4)tasks.push({w:make(i+1,j),kind:'later-anchor'});
  clusters.push({first:i,last:j,reversals:j-i,time:first.start.time,endTime:gs[j].end.time,tasks});
  i=j;
 }
 return clusters;
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeZigzags(base,opts,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 if(!eligible(base,opts))return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,clusters:[],trials:[]};
 const robust=opts.routeStrategy==='adaptive',old=[];
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,opts,s);if(!r)return base;old.push({s,r});}
 let winner=base,after=-Infinity;
 for(let pass=0;pass<zigzagPolicy.maxClusters;pass++){
  if(opts.cancel?.())return base;
  const cluster=zigzagWindows(winner,opts).find(c=>c.time>=after);
  if(!cluster)break;
  // Do not repeatedly optimize the same time window. A later real decision
  // is recalculated from the adopted schedule, never from a stale path index.
  after=cluster.endTime;
  const tasks=cluster.tasks,ref=winner;
  report.clusters.push({time:cluster.time,endTime:cluster.endTime,reversals:cluster.reversals});
  let pending=null;
  if(solveWindows&&tasks.length>1)try{pending=solveWindows(ref,tasks,opts,()=>{});}catch{}
  for(const [i,t] of tasks.entries()){
   if(opts.cancel?.())return base;
   const row={kind:t.kind,time:t.w.anchorTime,endTime:t.w.endTime};report.trials.push(row);report.tested++;
   progress({phase:'zigzag-rejoin',tested:report.tested,total:tasks.length*(pass+1)});
   let q;
   try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(ref,opts,t.w);}catch{row.status='failed';continue;}
   if(!q||!q.path?.length){row.status='infeasible';continue;}
   row.gainMs=eta(base)-eta(q);
   const m=betterManeuver(q,winner,base);row.maneuverExtra=m.extra;row.minimumGainMs=m.minimumGainMs;
   if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
   const a=await auditPrintedSchedule(q,opts);
   if(!a.checked||a.marks!==opts.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
   let ok=true;for(const {s,r} of old){const t=await replay(q,opts,s);if(!t||t.eta>r.eta){ok=false;break;}}
   if(!ok){row.status='adaptive-guard';continue;}
   report.verified++;row.status='verified';
   // Preserve earlier diagnostic reports as history, but replace the actual
   // path, risk and executable audit with the latest verified schedule.
   winner={...ref,...q,risk:routeRisk(q.path,opts.wind,opts.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }
 }
 if(!report.tested||opts.cancel?.())return base;
 if(winner!==base){
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const t=await replay(winner,opts,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,zigzagRepair:report};
}

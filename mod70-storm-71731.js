// Check an isolated backward reversal and strongly pinched upwind legs
// in the near-term storm. A shorter maneuver or wider upwind heading is
// accepted only if a real whole-race replay is faster and fully audited.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,lonNorm,R,distance,targetPosition,integrateCommand,bestVMG,speed,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length&&!o.cancel?.();
export function stormWindows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),res=[];
 for(let i=1;i<gs.length-1;i++){
  const g=gs[i],before=gs[i-1],next=gs[i+1],duration=(g.end.time-g.start.time)/M;
  if(g.start.time-p[0].time>24*H)break;
  if(g.end.finished||g.leg!==before.leg||g.leg!==next.leg)continue;
  const goal=o.targets[g.leg],along=g.end.total-g.start.total;
  if(!goal||!(along>0))continue;
  const mark=p.findIndex((a,k)=>k>=g.first&&a.leg===g.leg&&a.finished);
  if(mark<0||p[mark].time-g.start.time<90*M)continue;
  let end=mark,virtual=false;
  if(p[mark].time-g.start.time>24*H){
   const later=gs.slice(i+1).find(a=>a.leg===g.leg&&!a.end.finished&&a.end.time-g.start.time>=6*H&&a.end.time-g.start.time<=12*H);
   if(!later)continue;end=later.last;virtual=true;
  }
  const w={index:g.first-1,leg:g.leg,end,virtual,anchorTime:g.start.time,endTime:p[end].time};
  const b=actual(before.end),h=actual(p[g.first]),n=actual(p[next.first]),ratio=(distance(g.start,targetPosition(g.start,goal))-distance(g.end,targetPosition(g.end,goal)))/along;
  if(duration>=3&&duration<=20&&ratio<-.15&&diff(b,h)>=100&&diff(actual(g.end),n)>=100&&diff(b,n)<=30){
   res.push({kind:'backward-reversal',w,heading:norm(Math.round(b)),holds:[30,60],key:[g.start.time,g.key,b,n].join(':')});continue;
  }
  const wind=o.wind(g.start.lat,g.start.lon,g.start.time);if(!wind||wind.tws<25||duration<60)continue;
  const a=diff(wind.twd,h),optimal=bestVMG(wind.tws,o.boat).up,ratioVMG=speed(wind.tws,a,o.boat)*Math.cos(a*R)/optimal.v;
  if(!(a<optimal.a-8&&ratioVMG<.78&&a<60))continue;
  const side=Math.sign(lonNorm(h-wind.twd))||1,headings=[norm(Math.round(wind.twd+side*optimal.a)),norm(Math.round(wind.twd+side*(optimal.a-10)))];
  res.push({kind:'pinched-storm',w,headings,holds:[60],angle:a,optimal:optimal.a,key:[g.start.time,g.key,headings.join(',')].join(':')});
 }
 // Remove a gratuitous reversal first; re-detect the stall on the actually
 // adopted route, since the earlier reroute may remove it entirely.
 return res.sort((a,b)=>(a.kind==='backward-reversal'?0:1)-(b.kind==='backward-reversal'?0:1)||a.w.anchorTime-b.w.anchorTime);
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeStorm(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 if(!stormWindows(base,o).length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,trials:[]},old=[],robust=o.routeStrategy==='adaptive';
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 let winner=base;const kinds=new Set();
 for(let pass=0;pass<2;pass++){
  if(o.cancel?.())return base;const x=stormWindows(winner,o).find(x=>!kinds.has(x.kind));if(!x)break;kinds.add(x.kind);
  const ref=winner,tasks=[];
  for(const h of x.headings??[x.heading])for(const minutes of x.holds){
   const z=integrateCommand(ref.path[x.w.index],{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[x.w.leg],true);
   if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z}});
  }
  let pending=null;if(solveWindows&&tasks.length>1)try{pending=solveWindows(ref,tasks,o,()=>{});}catch{}
  for(const [i,t] of tasks.entries()){
   if(o.cancel?.())return base;
   const row={kind:x.kind,heading:t.forced.h,minutes:t.forced.minutes,time:x.w.anchorTime};report.trials.push(row);report.tested++;
   progress({phase:'mod70-storm',tested:report.tested,total:4});
   let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(ref,o,t.w,t.forced);}catch{row.status='failed';continue;}
   if(!q?.path?.length){row.status='infeasible';continue;}
   row.gainMs=eta(base)-eta(q);
   const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
   if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
   const a=await auditPrintedSchedule(q,o);
   if(!a.checked||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
   let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
   if(!ok){row.status='adaptive-guard';continue;}
   report.verified++;row.status='verified';winner={...ref,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }
 }
 if(o.cancel?.())return base;
 if(winner!==base){report.scenarios=[];for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,stormTactics:report};
}

// Challenge useful VMG-neighbourhood choices in sustained strong wind.
// No polar changes, penalties or mandatory VMG steering. Test real finish
// ETA with the original integer-command integrator and gate/land audit.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,lonNorm,integrateCommand,bestVMG,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length&&!o.cancel?.();
export function stormAngleWindows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),pinched=[],tacks=[];
 for(let i=1;i<gs.length;i++){
  const g=gs[i],before=gs[i-1],anchor=g.start,duration=(g.end.time-anchor.time)/M;
  if(anchor.time-p[0].time>24*H)break;
  if(g.leg!==before.leg||g.end.finished||duration<90)continue;
  const wind=o.wind(anchor.lat,anchor.lon,anchor.time);
  if(!wind||wind.tws<38)continue;
  const h=actual(p[g.first]),a=diff(h,wind.twd),optimal=bestVMG(wind.tws,o.boat).up,side=Math.sign(lonNorm(h-wind.twd))||1;
  if(a<35||a>65||!optimal.v)continue;
  const mark=p.findIndex((q,k)=>k>=g.first&&q.leg===g.leg&&q.finished);
  if(mark<0||p[mark].time-anchor.time<90*M)continue;
  let end=mark,virtual=false;
  if(p[mark].time-anchor.time>24*H){
   const later=gs.slice(i+1).find(q=>q.leg===g.leg&&!q.end.finished&&q.end.time-anchor.time>=6*H&&q.end.time-anchor.time<=12*H);
   if(!later)continue;end=later.last;virtual=true;
  }
  const w={index:g.first-1,leg:g.leg,end,virtual,anchorTime:anchor.time};
  const hdg=v=>norm(Math.round(wind.twd+side*v));
  const deficit=optimal.a-a;
  if(deficit>=4&&deficit<=12){
   pinched.push({kind:'widen-upwind',w,headings:[hdg(optimal.a),hdg(optimal.a-4)],score:deficit*Math.min(duration,240),angle:a,optimal:optimal.a});
  }else if(Math.abs(deficit)<=4&&diff(actual(before.end),h)>=75&&Math.sign(lonNorm(actual(before.end)-wind.twd))!==side){
   tacks.push({kind:'tack-neighbourhood',w,headings:[hdg(optimal.a-3)],score:Math.min(duration,240),angle:a,optimal:optimal.a});
  }
 }
 // At most two windows and three complete candidate searches. A calm
 // route, another boat, or a storm with no qualifying hold costs no search.
 return [pinched.sort((a,b)=>b.score-a.score)[0],tacks.sort((a,b)=>b.score-a.score)[0]].filter(Boolean).map(x=>({...x,headings:[...new Set(x.headings)].filter(h=>diff(h,actual(p[x.w.index+1]))>=2)})).filter(x=>x.headings.length);
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeStormAngles(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const windows=stormAngleWindows(base,o);
 if(!windows.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,trials:[]},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 }
 const tasks=[];for(const x of windows)for(const h of x.headings){
  const minutes=60,z=integrateCommand(base.path[x.w.index],{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[x.w.leg],true);
  if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z},kind:x.kind,angle:x.angle,optimal:x.optimal});
 }
 let winner=base,pending=null;
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,o,()=>{});}catch{}
 for(const [i,t] of tasks.entries()){
  if(o.cancel?.())return base;
  const row={kind:t.kind,heading:t.forced.h,minutes:t.forced.minutes,time:t.w.anchorTime,angle:t.angle,optimal:t.optimal};report.trials.push(row);report.tested++;
  progress({phase:'mod70-storm-angle',tested:report.tested,total:tasks.length});
  let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(base,o,t.w,t.forced);}catch{row.status='failed';continue;}
  if(!q?.path?.length){row.status='infeasible';continue;}
  row.gainMs=eta(base)-eta(q);
  const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
  if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
  const a=await auditPrintedSchedule(q,o);
  if(!a.checked||!a.landChecked&&o.avoid||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
  let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  report.verified++;row.status='verified';winner={...base,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
 }
 if(o.cancel?.())return base;
 if(winner!==base){report.scenarios=[];for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,stormAngleTactics:report};
}

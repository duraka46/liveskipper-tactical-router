// MOD70-only fast-side VMG neighbourhood in sustained strong wind >=28 kn.
// No polar changes, penalties or mandatory VMG steering. Test real finish
// ETA with the original integer-command integrator and gate/land audit.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,lonNorm,integrateCommand,bestVMG,speed,distance,routeRisk} from './core-71714.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length&&!o.cancel?.();
export function speedAngleWindows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),res=[];
 for(let i=0;i<gs.length;i++){
  const g=gs[i],anchor=g.start,duration=(g.end.time-anchor.time)/M;
  if(anchor.time-p[0].time>36*H)break;
  if(duration<60)continue;
  const w0=o.wind(anchor.lat,anchor.lon,anchor.time);if(!w0||w0.tws<28)continue;
  const h=g.mode==='TWA'?norm(w0.twd-p[g.first].signed):actual(p[g.first]),a=diff(h,w0.twd),optimal=bestVMG(w0.tws,o.boat).up,side=Math.sign(lonNorm(h-w0.twd))||1;
  if(a<30||a>75||!optimal.v)continue;
  const mark=p.findIndex((q,k)=>k>=g.first&&q.leg===g.leg&&q.finished);
  if(mark<0||p[mark].time-anchor.time<75*M)continue;
  let end=mark,virtual=false;
  if(p[mark].time-anchor.time>24*H){
   end=gs.slice(i+1).find(q=>q.leg===g.leg&&!q.end.finished&&q.end.time-anchor.time>=6*H&&q.end.time-anchor.time<=12*H)?.last??p.findIndex((q,k)=>k>g.first&&q.leg===g.leg&&!q.finished&&q.time-anchor.time>=8*H);
   if(end<0||end>=mark)continue;virtual=true;
  }
  const w={index:g.first-1,leg:g.leg,end,virtual,anchorTime:anchor.time};
  const hdg=v=>norm(Math.round(w0.twd+side*v));
  // The fast side of upwind VMG: deliberate alternatives between maximum
  // VMG and max speed, including corrections to overly pinched routes.
  const angles=[optimal.a+3,optimal.a+8];
  const headings=[...new Set(angles.map(hdg))].filter(k=>diff(k,h)>=2);
  if(!headings.length)continue;
  const gain=Math.max(...angles.map(x=>speed(w0.tws,x,o.boat)))-speed(w0.tws,a,o.boat);
  if(gain<.35)continue;
  const score=gain*Math.min(duration,180)*Math.min(1.5,w0.tws/30);
  res.push({kind:'fast-side-vmg',w,headings,score,angle:a,optimal:optimal.a,hold:Math.min(90,Math.max(30,Math.floor(duration/2/15)*15))});
 }
 return res.sort((a,b)=>b.score-a.score).slice(0,3);
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeSpeedAngles(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 const windows=speedAngleWindows(base,o);
 if(!windows.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,trials:[]},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 }
 const tasks=[];for(const x of windows)for(const h of x.headings){
  const minutes=x.hold,z=integrateCommand(base.path[x.w.index],{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[x.w.leg],true);
  if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z},kind:x.kind,angle:x.angle,optimal:x.optimal});
 }
 let winner=base,pending=null;
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,o,()=>{});}catch{}
 for(const [i,t] of tasks.entries()){
  if(o.cancel?.())return base;
  const row={kind:t.kind,heading:t.forced.h,minutes:t.forced.minutes,time:t.w.anchorTime,angle:t.angle,optimal:t.optimal};report.trials.push(row);report.tested++;
  progress({phase:'mod70-speed-angle',tested:report.tested,total:tasks.length});
  let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(base,o,t.w,t.forced);}catch{row.status='failed';continue;}
  if(!q?.path?.length||q.partial||q.path.filter(p=>p.finished).length!==o.targets.length||distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1||!checkGateDirections(q,o.targets).ok){row.status='infeasible';continue;}
  const marks=q.path.filter(p=>p.finished);if(marks.some((p,i)=>{const g=o.targets[i];return g.type==='gate'&&Math.min(distance(p,g.a),distance(p,g.b))<Math.min(.1,distance(g.a,g.b)*.1)-1e-8;})){row.status='gate-clearance';continue;}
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
 return {...winner,speedAngleTactics:report};
}

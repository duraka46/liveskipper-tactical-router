// Supplement the original verified plan; never replace the original search.
// Test sail-able continuations of future turns into a different wind corridor.
import {integrateCommand,positionAt,lonNorm,norm,diff,distance,sailingBearing,targetPosition,speed,R,routeRisk} from './core-71714.js';
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,M=60000,eta=x=>x.path.at(-1).time,actual=p=>p.actualHdg??p.hdg;
export const CORRIDOR_POLICY=Object.freeze({lookaheadHours:36,maxSectionHours:36,searches:3,holds:[15,30,45,60,75,90,120],offsets:[0,-5,5,-10,10]});
export function corridorTasks(base,opts){
 const path=base.path,groups=displayedGroups(path),rows=[],maxTime=path[0].time+CORRIDOR_POLICY.lookaheadHours*H;
 let screened=0;
 for(let i=0;i<groups.length-1;i++){
  const g=groups[i],next=groups[i+1],anchor=g.end;
  if(g.leg!==next.leg||anchor.finished||anchor.time-path[0].time<45*M||anchor.time>maxTime||diff(actual(anchor),actual(path[next.first]))<30||g.end.time-g.start.time<20*M)continue;
  const leg=g.leg,goal=opts.targets[leg],mark=path.findIndex((p,j)=>j>g.last&&p.finished&&p.leg===leg);
  if(!goal||mark<0||path[mark].time-anchor.time<2*H)continue;
  let end=mark,virtual=false;
  if(path[mark].time-anchor.time>CORRIDOR_POLICY.maxSectionHours*H){
   const rejoin=groups.slice(i+1).find(x=>x.leg===leg&&!x.end.finished&&x.end.time-anchor.time>=8*H&&x.end.time-anchor.time<=16*H);
   if(!rejoin)continue;end=rejoin.last;virtual=true;
  }
  const w={index:g.last,leg,end,virtual,anchorTime:anchor.time,heading:actual(anchor)};
  const original=opts.wind(anchor.lat,anchor.lon,anchor.time);
  if(!original)continue;
  for(const minutes of CORRIDOR_POLICY.holds){
   if(anchor.time+minutes*M>path[end].time-30*M)continue;
   const reference=positionAt(path,anchor.time+minutes*M);
   if(!reference)continue;
   for(const off of CORRIDOR_POLICY.offsets){
    const h=norm(Math.round(actual(anchor)+off));screened++;
    const z=integrateCommand(anchor,{mode:'HDG',h},minutes,opts.wind,opts.boat,opts.land,goal,true);
    if(!z?.samples?.length||z.finish||z.nm<.5)continue;
    const dLat=z.lat-reference.lat,dLon=lonNorm(z.lon-reference.lon);
    let benefits=0,samples=0,windGain=0;
    for(const hours of [0,.5,1,2,3,4]){
     const t=z.time+hours*H;if(t>=path[mark].time)continue;
     const p=positionAt(path,t);if(!p)continue;
     const q={lat:p.lat+dLat,lon:lonNorm(p.lon+dLon)};
     if(opts.land?.point(q))continue;
     const a=opts.wind(p.lat,p.lon,t),b=opts.wind(q.lat,q.lon,t);if(!a||!b)continue;
     const head=actual(p),aTwa=diff(head,a.twd),bTwa=p.mode==='TWA'?Math.abs(p.signed):diff(head,b.twd);
     const gain=speed(b.tws,bTwa,opts.boat)-speed(a.tws,aTwa,opts.boat);
     benefits+=gain;windGain+=b.tws-a.tws;samples++;
    }
    if(samples<2)continue;
    // Ranking only: the moved samples are not a route. All accepted routes
    // are independently solved and audited from the sailed forced prefix.
    const extra=distance(z,targetPosition(z,goal))-distance(reference,targetPosition(reference,goal));
    const score=benefits/samples*4+windGain/samples*.55-Math.max(-5,extra)*.16;
    if(score>.15&&windGain/samples>=1.5)rows.push({w,forced:{h,minutes,z},score,windGain:windGain/samples,benefit:benefits/samples,extra});
   }
  }
 }
 const sorted=rows.sort((a,b)=>b.score-a.score),tasks=[],times=new Set(),legs=new Set(),keys=new Set();
 const offer=(x,allowSame=false)=>{if(!x||tasks.length>=CORRIDOR_POLICY.searches||!allowSame&&times.has(x.w.anchorTime))return;const key=[x.w.anchorTime,x.forced.h,x.forced.minutes].join(':');if(keys.has(key))return;keys.add(key);times.add(x.w.anchorTime);legs.add(x.w.leg);tasks.push(x);};
 // Reserve a small extension of the first promising maneuver, a strong
 // later-leg hypothesis, and a shorter independently searched variant.
 const early=sorted.find(x=>x.w.leg===0&&x.forced.minutes<=60);
 offer(early??sorted.find(x=>x.w.leg===0));
 for(const q of sorted)if(!legs.has(q.w.leg)&&tasks.length<3)offer(q);
 const strongest=sorted[0];
 offer(strongest);
 if(strongest)offer(sorted.find(q=>q.w.anchorTime===strongest.w.anchorTime&&q.forced.minutes<=75&&q.forced.minutes>=45&&Math.abs(q.forced.minutes-strongest.forced.minutes)>=30),true);
 if(early)offer(sorted.find(q=>q.w.anchorTime===early.w.anchorTime&&q.forced.minutes===30&&q.forced.h===norm(Math.round(q.w.heading))),true);
 for(const q of sorted)if(tasks.length<CORRIDOR_POLICY.searches)offer(q);
 return {tasks,screened,eligible:rows.length,ranked:sorted.slice(0,20).map(q=>({time:q.w.anchorTime,leg:q.w.leg,h:q.forced.h,minutes:q.forced.minutes,score:q.score,windGain:q.windGain,benefit:q.benefit,extra:q.extra}))};
}
async function replay(r,opts,s){try{const ref=makeRouteReference(r,opts.targets);if(!ref)return null;const t=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});return t.ok&&t.gateTimes?.length===opts.targets.length?t:null;}catch{return null;}}
export async function challengeCorridors(base,opts,scenarios=[],{progress=()=>{},solveWindows=null}={}){
 if(!base?.commandAudit?.checked||base.partial||opts.tacticalOptimizer===false||opts.steeringMode==='twa'||(!opts.etaFirst&&eta(base)-base.path[0].time<24*H)||opts.cancel?.())return base;
 const started=Date.now(),{tasks,screened,eligible}=corridorTasks(base,opts);
 const report={status:'retained',baselineEta:eta(base),savedMs:0,screened,eligible,tested:0,verified:0,trials:[]};
 const robust=opts.routeStrategy==='adaptive';
 if(robust&&scenarios.length<2)return {...base,corridorSearch:{...report,status:'skipped',reason:'Adaptive bez prethodnog GFS-a.'}};
 const prev=[];
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,opts,s);if(!r)return {...base,corridorSearch:{...report,status:'skipped',reason:'Prethodna prognoza nije potvrđena.'}};prev.push({s,r});}
 let winner=base,pending=null;
 if(solveWindows&&tasks.length>1)try{pending=solveWindows(base,tasks,opts);}catch{}
 for(let i=0;i<tasks.length;i++){
  if(opts.cancel?.())return base;
  const {w,forced,score,windGain}=tasks[i],row={time:w.anchorTime,leg:w.leg,heading:forced.h,minutes:forced.minutes,score,windGain};
  report.tested++;report.trials.push(row);progress({phase:'wind-corridor',tested:i+1,total:tasks.length});
  let r;try{r=pending?await pending[i]:undefined;if(r===undefined)r=await resolveWindow(base,opts,w,forced);}catch{row.status='failed';continue;}
  if(!r){row.status='infeasible';continue;}
  row.eta=eta(r);row.savedMs=eta(base)-eta(r);
  const a=await auditPrintedSchedule(r,opts),guard=betterManeuver(r,winner,base);
  if(!a.checked||a.marks!==opts.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
  report.verified++;
  if(!guard.accept){row.status='not-faster';row.reason=guard.reason;continue;}
  let ok=true;for(const {s,r:old} of prev){const q=await replay(r,opts,s);if(!q||q.eta>old.eta){ok=false;break;}}
  if(!ok){row.status='adaptive-guard';continue;}
  row.status='adopted';winner={...r,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(r)-eta(base)}};
 }
 report.elapsedMs=Date.now()-started;report.savedMs=eta(base)-eta(winner);
 if(winner===base)return {...base,corridorSearch:report};
 report.status='adopted';report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);
 return {...winner,risk:routeRisk(winner.path,opts.wind,opts.boat),corridorSearch:report,previousCheckpointTactics:base.checkpointTactics,previousEndurance:base.endurance};
}

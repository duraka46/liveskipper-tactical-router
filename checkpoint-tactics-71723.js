// Challenge future tactical decisions on an already verified schedule.
// Freeze the sailed prefix, re-solve a bounded future section, then
// physically repair the remaining schedule from its new crossing/time.
// The old route is always eligible and is replaced only by a faster,
// whole-degree, independently verified complete schedule.
import {route,integrateCommand,bestVMG,diff,norm,distance,sailingBearing,targetPosition,speed,R} from './core-71714.js';
import {displayedGroups,commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {stabilizeRoute} from './stability-716.js';
import {maneuverAssessment,betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,GAIN=5000;
const eta=r=>r.path.at(-1).time;
export const checkpointPolicy=Object.freeze({lookaheadHours:12,maxSectionHours:24,maxAnchors:2,oppositeHolds:[5,10,15,30,45,60],searches:3});
const actual=p=>p.actualHdg??p.hdg;
const pos=p=>({lat:p.lat,lon:p.lon});
const at=(path,g)=>path[g.first];
export function checkpointWindows(base,opts){
 const path=base.path,groups=displayedGroups(path),start=path[0].time,windows=[];
 for(let i=1;i<groups.length-1;i++){
  const g=groups[i],next=groups[i+1],anchor=g.start;
  if(g.leg!==next.leg||anchor.finished||anchor.time-start<45*M||anchor.time-start>checkpointPolicy.lookaheadHours*H)continue;
  const turn=diff(actual(g.end),actual(at(path,next)));
  if(turn<35||g.end.time-anchor.time<25*M)continue;
  const leg=g.leg,mark=path.findIndex((p,j)=>j>=g.first&&p.finished&&p.leg===leg);
  if(mark<0||path[mark].time-anchor.time<90*M)continue;
  // For a distant gate, solve to an existing future command boundary rather
  // than repeating a whole ocean crossing for every trial. This temporary
  // geometric target is removed before the real gate audit.
  let end=mark,virtual=false;
  if(path[mark].time-anchor.time>checkpointPolicy.maxSectionHours*H){
   const rejoin=groups.slice(i+1).find(x=>x.leg===leg&&!x.end.finished&&x.end.time-anchor.time>=6*H&&x.end.time-anchor.time<=12*H);
   if(!rejoin)continue;
   end=rejoin.last;virtual=true;
  }
  windows.push({index:g.first-1,leg,end,virtual,turn,anchorTime:anchor.time,heading:actual(at(path,g))});
 }
 // Chronological diversity: the first substantive decision must not be
 // pushed out by a larger but much later turn. Prefer spaced checkpoints.
 const selected=[];
 for(const w of windows){if(selected.every(q=>w.anchorTime-q.anchorTime>=45*M)){selected.push(w);if(selected.length===checkpointPolicy.maxAnchors)break;}}
 return selected;
}
function clean(base){
 const {commandAudit,risk,iso,rawRoute,optimizationCandidates,searchAlternatives,precision,tacticalETA,stability,stabilityProgress,strategic,shortHorizon,endurance,enduranceAlternatives,stallRescue,checkpointTactics,launchCheck,currentGuard,...rest}=base;
 return {...rest,iso:[],partial:false};
}
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
// Permit multiple useful maneuvers on a verified faster schedule.
export function checkpointSmooth(candidate,base){return maneuverAssessment(candidate,base).ok;}
function forcedHolds(anchor,heading,goal,opts){
 const w=opts.wind(anchor.lat,anchor.lon,anchor.time);
 if(!w)return [];
 const side=Math.sign(Math.sin((heading-w.twd)*R))||1,angle=diff(heading,w.twd),vmg=bestVMG(w.tws,opts.boat),optimal=angle<90?vmg.up.a:vmg.down.a;
 const hs=[...new Set([angle,optimal,optimal-4,optimal+4].flatMap(a=>[norm(Math.round(w.twd-side*a)),norm(Math.round((w.twd-side*a)/5)*5)]))];
 const rows=[];
 for(const minutes of checkpointPolicy.oppositeHolds)for(const h of hs){
  if(diff(h,heading)<35||speed(w.tws,diff(h,w.twd),opts.boat)<.5)continue;
  const z=integrateCommand(anchor,{mode:'HDG',h},minutes,opts.wind,opts.boat,opts.land,goal,true);
  if(!z?.samples?.length||z.finish)continue;
  const v=opts.wind(z.lat,z.lon,z.time);
  if(!v)continue;
  // Cheap screen for allocating one opposite-tack search; all final
  // selection is on audited arrival at the real finish, not this proxy.
  const advancement=(distance(anchor,targetPosition(anchor,goal))-distance(z,targetPosition(z,goal)))/(minutes/60);
  rows.push({h,minutes,z,score:advancement+Math.min(3,v.tws-w.tws)*.3});
 }
 return rows.sort((a,b)=>b.score-a.score);
}
export async function resolveWindow(base,opts,w,forced=null){
 const path=base.path,anchor=path[w.index],originalEnd=path[w.end],realGoal=opts.targets[w.leg],goal=w.virtual?{...pos(originalEnd),type:'waypoint'}:realGoal;
 const z=forced?.z??{...anchor,nm:0,samples:[]};
 const q={...opts,start:pos(z),departure:z.time,targets:[goal],quality:opts.quality==='max'?'fine':opts.quality??'adaptive',collect:5,gateLookahead:w.virtual?realGoal:opts.targets[w.leg+1],race:true,smart:true,refine:false,variant:0,maxTime:Math.min(opts.maxTime,originalEnd.time+2*H),onProgress:()=>{}};
 // A failed supplementary calculation is not a failed main route.
 let raw;try{raw=await route(q);}catch{return null;}
 if(raw.partial||opts.cancel?.())return null;
 const one=await repairExecutablePlan(await stabilizeRoute(raw,q),q)??await repairExecutablePlan(raw,q);
 if(!one||opts.cancel?.())return null;
 const head=path.slice(0,w.index+1);
 if(forced)for(const a of z.samples)head.push({...a,mode:'HDG',hdg:forced.h,actualHdg:forced.h,leg:w.leg,finished:false,gateCrossed:false,buoy:false,total:anchor.total+a.nm,vmg:a.bsp*Math.cos(diff(forced.h,sailingBearing(a,targetPosition(a,realGoal)))*R)});
 for(const a of one.path.slice(1))head.push({...a,leg:w.leg,total:anchor.total+z.nm+a.total,...(w.virtual?{finished:false,gateCrossed:false,buoy:false}:{})});
 const cross=head.at(-1),shift=cross.time-originalEnd.time,nextLeg=w.leg+(w.virtual?0:1);
 let joined=head;
 if(w.end<path.length-1){
  const tailOpts={...opts,start:pos(cross),departure:cross.time,targets:opts.targets.slice(nextLeg)};
  const tailPath=[{...pos(cross),time:cross.time,total:0},...path.slice(w.end+1).map(a=>({...a,leg:a.leg-nextLeg,time:a.time+shift,total:a.total-originalEnd.total}))];
  const tailSeed={...clean(base),path:tailPath,completedLegs:tailOpts.targets.length,remaining:0};
  const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});
  if(!tail||opts.cancel?.())return null;
  joined=[...head,...tail.path.slice(1).map(a=>({...a,leg:a.leg+nextLeg,total:a.total+cross.total}))];
 }
 return {...clean(base),path:recount(joined),completedLegs:opts.targets.length,remaining:0};
}
async function replay(r,opts,s){
 try{const ref=makeRouteReference(r,opts.targets);if(!ref)return null;const q=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(s.maxTime??Infinity,opts.maxTime)});return q.ok&&q.gateTimes?.length===opts.targets.length?q:null;}catch{return null;}
}
export async function challengeCheckpoints(base,opts,scenarios=[],{progress=()=>{},solveWindows=null}={}){
 if(!base?.commandAudit?.checked||base.partial||opts.steeringMode==='twa'||opts.tacticalOptimizer===false||opts.cancel?.()||!opts.targets?.length)return base;
 const windows=checkpointWindows(base,opts);
 if(!windows.length)return base;
 const start=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,windows:windows.map(w=>({time:w.anchorTime,leg:w.leg,virtual:w.virtual})),tested:0,screened:0,verified:0,trials:[]};
 const tasks=windows.map(w=>({w,forced:null}));
 // Reserve one short mirrored-tack branch at the first key decision, in
 // addition to independent free re-solves. Prefer a meaningful 30 min
 // hold if available; nearby 5–60 minute holds are screened, not all run.
 const a=windows[0],goal=opts.targets[a.leg],proposals=forcedHolds(base.path[a.index],a.heading,goal,opts);report.screened=proposals.length;
 const opposite=proposals.find(x=>x.minutes===30)??proposals[0];
 if(opposite)tasks.push({w:a,forced:opposite});
 let winner=base;
 const robust=opts.routeStrategy==='adaptive'&&scenarios.length>1,old=[];
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,opts,s);if(!r)return {...base,checkpointTactics:{...report,reason:'Prethodna prognoza nije potvrđena.'}};old.push({s,r});}
 // Candidate geometry is independent of the current winner. Only the
 // expensive construction is parallel; selection and auditing still run
 // in exactly the original order, including all steering comparisons.
 const selectedTasks=tasks.slice(0,checkpointPolicy.searches);
 let pending=null;
 if(solveWindows&&selectedTasks.length>1){
  try{pending=solveWindows(base,selectedTasks,opts,(i)=>progress({phase:'checkpoint-tactics',tested:i+1,total:selectedTasks.length}));}catch{pending=null;}
 }
 for(const [i,{w,forced}] of selectedTasks.entries()){
  if(opts.cancel?.())return base;
  report.tested++;progress({phase:'checkpoint-tactics',tested:report.tested,total:tasks.length});
  const trial={time:w.anchorTime,leg:w.leg,virtual:w.virtual,heading:forced?.h??null,hold:forced?.minutes??null};report.trials.push(trial);
  let candidate;
  try{
   // undefined denotes worker failure, not a valid infeasible (null) result.
   candidate=pending?await pending[i]:undefined;
   if(candidate===undefined)candidate=await resolveWindow(base,opts,w,forced);
  }catch{trial.status='failed';continue;}
  if(!candidate){trial.status='infeasible';continue;}
  trial.eta=eta(candidate);trial.savedMs=eta(base)-trial.eta;
  const maneuver=betterManeuver(candidate,winner,base);trial.maneuverExtra=maneuver.extra??null;trial.repeatedExtra=maneuver.repeated??null;trial.requiredGainMs=maneuver.minimumGainMs??null;
  if(!maneuver.ok){trial.status='steering-guard';trial.reason=maneuver.reason;continue;}
  if(!maneuver.accept){trial.status='not-faster';continue;}
  const audit=await auditPrintedSchedule(candidate,opts);
  if(!audit.checked||audit.maxDriftNM>.01||audit.marks!==opts.targets.length){trial.status='audit-failed';continue;}
  if(robust){let acceptable=true;for(const {s,r} of old){const t=await replay(candidate,opts,s);if(!t||t.eta>r.eta){acceptable=false;break;}}if(!acceptable){trial.status='adaptive-guard';continue;}}
  report.verified++;trial.status='verified';winner={...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(candidate)-eta(base)}};
 }
 if(opts.cancel?.())return base;
 report.elapsedMs=Date.now()-start;
 if(winner===base)return {...base,checkpointTactics:report};
 report.status='adopted';report.savedMs=eta(base)-eta(winner);report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);
 return {...winner,checkpointTactics:report,...(base.launchCheck?{previousLaunchCheck:base.launchCheck}:{}),...(base.endurance?{checkpointPreviousEndurance:base.endurance}:{})};
}

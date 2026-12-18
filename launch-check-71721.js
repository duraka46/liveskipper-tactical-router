import {maneuverAssessment,ISOLATED_GAIN_MS} from './maneuver-policy-71721.js';
import {challengeCheckpoints} from './checkpoint-tactics-71721.js';
// Final launch challenge of the executable plan. The isochrone search may
// discard a useful opposite-tack launch before it can exploit a wind shift.
// Test real short holds on both sides, reconnect to the existing track and
// replay to the finish. This does not change the primary solver or horizon.
import {integrateCommand,sailingBearing,speed,norm,diff,distance,bestVMG,targetPosition,R} from './core-71714.js';
import {displayedGroups,repairExecutablePlan,auditPrintedSchedule,verifyAndSelectPlan} from './commands-71715.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import {steeringMetrics} from './precision-716.js';
import {FINISH_POLICY} from './endurance-current-71718.js';
const M=60000,H=60*M,GAIN=5000;
const eta=r=>r.path.at(-1).time;
const round=h=>norm(Math.round(h));
const turnKey=p=>p.mode==='TWA'?'T'+p.signed:'H'+p.hdg;
export const launchPolicy=Object.freeze({holds:[5,10,15,20,30,45,60,90,120],rejoinHours:[.5,.75,1,1.5,2,2.5,3,4,5,6,8,10,12,13],replays:36,repairs:8});
export function launchHeadings(base,opts,w){
 const h=round(base.path[1].actualHdg??base.path[1].hdg),mirror=round(2*w.twd-h),vmg=bestVMG(w.tws,opts.boat),center=round(Math.round(h/5)*5);
 const set=new Set([h,center,round(h-8),round(h+8),round(h-4),round(h+4),round(center-10),round(center+10)]);
 const mirrored=round(Math.round(mirror/5)*5);
 for(const x of [mirror,mirrored,...[-10,-5,5,10].map(v=>round(mirrored+v)),...[-1,1].map(s=>round(w.twd+s*(diff(h,w.twd)<90?vmg.up.a:vmg.down.a)))])set.add(x);
 const v=speed(w.tws,diff(h,w.twd),opts.boat);
 return [...set].filter(x=>speed(w.tws,diff(x,w.twd),opts.boat)>=Math.max(.3,v*.45));
}
function legacySmoothEnough(r,b,currentPriority=false){
 const x=steeringMetrics(r.path),y=steeringMetrics(b.path),g=displayedGroups(r.path),first=g[0],second=g[1];
 const singleShort=currentPriority&&first&&second&&first.end.time-first.start.time>=5*M-1&&first.end.time-first.start.time<30*M&&second.end.time-second.start.time>=30*M?1:0;
 return rapidChanges(r.path)<=rapidChanges(b.path)+singleShort&&shortHolds(r.path)<=shortHolds(b.path)+singleShort&&x.alternating<=y.alternating&&g.length<=displayedGroups(b.path).length+1;
}
function launchManeuverGain(r,b,currentPriority=false){
 if(legacySmoothEnough(r,b,currentPriority))return GAIN;
 return maneuverAssessment(r,b).ok?ISOLATED_GAIN_MS:Infinity;
}
function smoothEnough(r,b,currentPriority=false){return Number.isFinite(launchManeuverGain(r,b,currentPriority));}
function makeCandidate(base,opts,z,h,v,hd,j){
 const a=base.path,aim=a[j],p=a[0],dt=v.time-aim.time,total=z.nm+v.nm-aim.total,g=opts.targets[0];
 function samples(run,heading,origin,offset){return run.samples.map((s,i)=>({...s,mode:'HDG',hdg:heading,actualHdg:heading,total:offset+s.nm,leg:0,finished:false,gateCrossed:false,buoy:false,vmg:s.bsp*Math.cos(diff(heading,sailingBearing(i?run.samples[i-1]:origin,targetPosition(i?run.samples[i-1]:origin,g)))*R)}));}
 const path=[p,...samples(z,h,p,0),...samples(v,hd,z,z.nm),...a.slice(j+1).map(s=>({...s,time:s.time+dt,total:s.total+total}))];
 let commands=0,last=null,lastTurn=p.time;
 for(let i=1;i<path.length;i++){const k=turnKey(path[i]);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}path[i]={...path[i],commands,lastTurn};}
 // Old tactical/score metadata describes another route. Keep only the
 // fields describing the actual search configuration, not stale claims.
 const {rawRoute,optimizationCandidates,searchAlternatives,precision,tacticalETA,stability,stabilityProgress,commandAudit,strategic,shortHorizon,stallRescue,endurance,enduranceAlternatives,risk,iso,...rest}=base;
 return {...rest,path,iso:[],partial:false,completedLegs:opts.targets.length,remaining:0};
}
async function replay(r,opts,scenario){
 const ref=makeRouteReference(r,opts.targets);if(!ref)return null;
 try{const x=await replayPreviousRoute(ref,{...opts,wind:scenario.wind,maxTime:Math.min(opts.maxTime,scenario.maxTime??Infinity)});
 return x.ok&&x.gateTimes?.length===opts.targets.length?x:null;}catch{return null;}
}
// Cheap early-time proxy is for allocating local trials only, not selecting
// the delivered route. Keep the best reconnect for every start/hold pair.
export async function buildLaunchProposals(base,opts,{progress=()=>{},currentPriority=false}={}){
 const p=base.path[0],a=base.path,w=opts.wind(p.lat,p.lon,p.time);
 if(!w)return {rows:[],tested:0,headings:[]};
 const headings=launchHeadings(base,opts,w),goals=opts.targets,joins=(currentPriority?launchPolicy.rejoinHours:launchPolicy.rejoinHours.filter(x=>x>=1)).map(hr=>a.findIndex(x=>x.time>=p.time+hr*H)).filter(j=>j>0&&a[j].leg===0&&!a[j].finished);
 const joinIds=[...new Set(joins)],rows=[];let tested=0;
 for(const h of headings){
  if(opts.cancel?.())break;
  for(const minutes of currentPriority?launchPolicy.holds:launchPolicy.holds.filter(x=>x>=30)){
   const z=integrateCommand(p,{mode:'HDG',h},minutes,opts.wind,opts.boat,opts.land,goals[0],true);
   if(!z?.samples.length||z.finish)continue;
   let best=null;
   for(const j of joinIds){
    const aim=a[j];if(aim.time<z.time+(currentPriority?15:30)*M)continue;
    tested++;
    const hd=sailingBearing(z,aim);
    const v=integrateCommand(z,{mode:'HDG',h:hd},Math.min((opts.maxTime-z.time)/M,(aim.time-z.time)/M+120),opts.wind,opts.boat,opts.land,aim,true);
    if(!v?.finish||!v.samples.length||v.time-z.time<(currentPriority?15:30)*M)continue;
    const gain=aim.time-v.time;
    if(gain<GAIN||best&&gain<=best.gain)continue;
    const r=makeCandidate(base,opts,z,h,v,hd,j);
    if(eta(r)>opts.maxTime||!smoothEnough(r,base,currentPriority))continue;
    best={h,minutes,j,gain,r};
   }
   if(best)rows.push(best);
  }
  progress({phase:'launch-scan',tested,headings:headings.length});await new Promise(r=>setTimeout(r,0));
 }
 return {rows:rows.sort((a,b)=>b.gain-a.gain),tested,headings};
}
export async function challengeLaunch(base,opts,scenarios=[],{progress=()=>{},currentPriority=opts.routeStrategy==='endurance'||base?.endurance?.finishPolicy?.mode==='current-gfs-first'}={}){
 if(!base?.commandAudit?.checked||base.partial||opts.steeringMode==='twa'||base.path.length<3||opts.cancel?.()||!makeRouteReference(base,opts.targets))return base;
 const first=base.path.find(p=>p.finished);
 if(!first||first.time-base.path[0].time<2*H)return base;
 const before=Date.now(),current={id:scenarios.at(-1)?.id??'current',wind:opts.wind,maxTime:opts.maxTime};
 const ref=await replay(base,opts,current);if(!ref&&!currentPriority)return base;
 const {rows,tested,headings}=await buildLaunchProposals(base,opts,{progress,currentPriority});
 const report={status:'retained',headings,tested,proposals:rows.length,replayed:0,repaired:0,verified:0,baselineHeading:base.path[1].hdg,baselineEta:eta(base),savedMs:0};
 if(opts.cancel?.())return base;
 // Include both mirrored and nearby headings in the shortlist, even if a
 // single direction occupies the top proxy scores.
 const chosen=[],keys=new Set(),add=x=>{if(x&&chosen.length<(currentPriority?launchPolicy.replays:24)&&!keys.has(x)){chosen.push(x);keys.add(x);}};
 if(currentPriority){
 const side=h=>Math.sign(Math.sin((h-opts.wind(base.path[0].lat,base.path[0].lon,base.path[0].time).twd)*R));
 const opposite=rows.filter(x=>side(x.h)!==side(base.path[1].hdg));
 for(const minutes of [5,10,15,20,30,45])add(opposite.find(x=>x.minutes===minutes));
 }
 rows.slice(0,12).forEach(add);
 for(const h of headings)add(rows.find(x=>x.h===h));
 rows.forEach(add);
 const replayed=[];
 for(const x of chosen){
  if(opts.cancel?.())return base;
  report.replayed++;progress({phase:'launch-replay',tested:report.replayed,total:chosen.length});
  const q=await replay(x.r,opts,current);
  if(q&&q.eta<(ref?.eta??eta(base))-GAIN)replayed.push({...x,estimatedEta:q.eta});
  else if(currentPriority&&x.gain>GAIN)replayed.push({...x,estimatedEta:eta(x.r)});
 }
 replayed.sort((a,b)=>a.estimatedEta-b.estimatedEta);
 // In current-first Endurance, older GFS is a diagnostic only, never a veto.
 // Preserve the original robust rules for other modes.
 const previous=[];
 if(replayed.length)for(const s of scenarios.slice(0,-1)){const old=await replay(base,opts,s);if(old||currentPriority)previous.push({s,old});else if(base.endurance)return {...base,launchCheck:{...report,status:'retained',reason:'Prethodna prognoza nije potvrđena.'}};}
 if(!currentPriority&&base.endurance&&(previous.length===0||base.endurance.scenarioIds?.join('|')!==scenarios.map(x=>x.id).join('|')))return {...base,launchCheck:{...report,status:'retained',reason:'Nedostaje potvrđena prethodna prognoza.'}};
 let winner=null;
 const repairs=replayed.slice(0,currentPriority?launchPolicy.repairs:4);
 if(currentPriority){const w=opts.wind(base.path[0].lat,base.path[0].lon,base.path[0].time),side=h=>Math.sign(Math.sin((h-w.twd)*R)),opposite=replayed.filter(x=>side(x.h)!==side(base.path[1].hdg));for(const minutes of [5,10,15,20,30]){const x=opposite.find(x=>x.minutes===minutes);if(x&&!repairs.includes(x))repairs.push(x);}}
 for(const x of repairs){
  if(opts.cancel?.())return base;
  report.repaired++;progress({phase:'launch-verify',tested:report.repaired,total:repairs.length});
  let r;try{r=await repairExecutablePlan(x.r,opts);}catch{if(opts.cancel?.())return base;continue;}
  if(!r||eta(r)>=eta(winner?.r??base)-launchManeuverGain(r,base,currentPriority))continue;
  let audit;try{audit=await auditPrintedSchedule(r,opts);}catch{if(opts.cancel?.())return base;continue;}
  if(!audit.checked||audit.maxDriftNM>.01)continue;
  const now=currentPriority?null:await replay(r,opts,current);
  if(!currentPriority&&(!now||now.eta>=ref.eta-GAIN||Math.abs((now.eta-ref.eta)-(eta(r)-eta(base)))>M))continue;
  const comparisons=[{id:current.id,baselineEta:currentPriority?eta(base):ref.eta,eta:currentPriority?eta(r):now.eta,gateTimes:currentPriority?r.path.filter(p=>p.finished).map(p=>p.time):now.gateTimes,savedMs:currentPriority?eta(base)-eta(r):ref.eta-now.eta}];let ok=true;
  for(const {s,old} of previous){
   const q=await replay(r,opts,s);
   if(!currentPriority&&(!q||q.eta>old.eta)){ok=false;break;}
   comparisons.unshift({id:s.id,ok:!!q&&!!old,baselineEta:old?.eta??null,eta:q?.eta??null,gateTimes:q?.gateTimes??null,savedMs:q&&old?old.eta-q.eta:null});
  }
  if(!ok)continue;
  report.verified++;
  if(!winner||eta(r)<eta(winner.r))winner={r,x,comparisons};
 }
 if(opts.cancel?.())return base;
 report.elapsedMs=Date.now()-before;
 if(!winner)return {...base,launchCheck:report};
 const {r,x,comparisons}=winner;
 report.status='adopted';report.savedMs=eta(base)-eta(r);report.heading=r.path[1].hdg;report.holdMinutes=(displayedGroups(r.path)[0].end.time-r.path[0].time)/M;report.seedHeading=x.h;report.scenarios=comparisons;report.baselineGateTimes=base.path.filter(p=>p.finished).map(p=>p.time);report.gateTimes=r.path.filter(p=>p.finished).map(p=>p.time);
 // Preserve diagnostic provenance, not a stale ranking for a changed path.
 // The final launch check is a separate selection on the executable ETA.
 return {...r,commandAudit:{...r.commandAudit,roundingDeltaMs:r.commandAudit.deltaMs,deltaMs:eta(r)-eta(base)},launchCheck:report,...(base.endurance?{launchPreviousEndurance:base.endurance}:{})};
}

// Always keep the already-confirmed baseline if this additive check fails.
export async function finalizeExecutablePlan(seed,opts,{alternatives=[],scenarios=[],progress=()=>{}}={}){
 const currentPriority=opts.routeStrategy==='endurance'||seed?.endurance?.finishPolicy?.mode==='current-gfs-first';
 const stored=currentPriority?(seed.enduranceAlternatives??[]):[];
 const {enduranceAlternatives,...cleanSeed}=seed;
 let base=await verifyAndSelectPlan(cleanSeed,opts,{alternatives:[...stored,...alternatives],scenarios});
 if(opts.cancel?.())return base;
 // Ranking is based on the simulated path. Whole-degree repair may change ETA.
 // Compare the most promising retained geometries again after exact command
 // verification; do not let repair undo the freshest-forecast finish guard.
 if(currentPriority&&base.commandAudit?.checked&&!base.partial){
  const valid=r=>r?.path?.length>1&&!r.partial&&makeRouteReference(r,opts.targets)&&distance(r.path[0],base.path[0])<.00001&&Math.abs(r.path[0].time-base.path[0].time)<1&&eta(r)<eta(base)-FINISH_POLICY.maxCurrentFinishDelayMs;
  const seen=new Set(),candidates=[...stored,...alternatives].filter(valid).sort((a,b)=>eta(a)-eta(b)).filter(r=>{const key=[Math.round(eta(r)/1000),r.path[1].hdg,r.path.length].join(':');if(seen.has(key))return false;seen.add(key);return true;});
  let tested=0,best=base;
  for(const candidate of candidates.slice(0,3)){
   if(opts.cancel?.())return base;
   progress({phase:'current-verify',tested:++tested,total:Math.min(3,candidates.length)});
   const {enduranceAlternatives:discard,...alt}=candidate;
   try{const r=await verifyAndSelectPlan(alt,opts,{scenarios});
   if(r.commandAudit?.checked&&eta(r)<eta(best)-FINISH_POLICY.maxCurrentFinishDelayMs)best=r;}catch(e){if(opts.cancel?.())return base;}
  }
  if(best!==base){
   const {endurance:discard,shortHorizon:discardShort,...r}=best;
   const riskChecks=[];for(const s of scenarios){const q=await replay(best,opts,s);riskChecks.push({id:s.id,ok:!!q,eta:q?.eta??null,gateTimes:q?.gateTimes??null});}
   base={...r,launchPreviousEndurance:cleanSeed.endurance,currentGuard:{status:'adopted',tested,baselineEta:eta(base),savedMs:eta(base)-eta(best),scenarios:riskChecks},commandAudit:{...r.commandAudit,adopted:true,deltaMs:eta(best)-eta(base)}};
  }else if(tested)base={...base,currentGuard:{status:'retained',tested,savedMs:0}};
 }
 try{base=await challengeLaunch(base,opts,scenarios,{progress,currentPriority});}
 catch(e){if(!opts.cancel?.())base={...base,launchCheck:{status:'failed',reason:'Dodatna početna provjera nije dovršena.'}};}
 try{return await challengeCheckpoints(base,opts,scenarios,{progress});}
 catch(e){return opts.cancel?.()?base:{...base,checkpointTactics:{status:'failed',reason:'Dodatna provjera okreta nije dovršena.'}};}
}

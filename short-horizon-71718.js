// Additive Endurance challenge. Re-optimize a real two-hour departure on
// both sides, rather than judging it by a direct-to-gate continuation.
// Never replace the selected route with a slower, partial or unverified one.
import {integrateCommand,routeAcrossGates,route,distance,diff,R,norm,sailingBearing,targetPosition,speed,gatePoint,gateFraction} from './core-71714.js';
import {stabilizeRoute,rapidChanges,shortHolds} from './stability-716.js';
import {refineSteering,steeringMetrics} from './precision-716.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {displayedGroups,displayedHeading,displayedTwa,replayDisplayedPlan,auditPrintedSchedule} from './commands-7177.js';
import {rankFinishFirst} from './endurance-current-71718.js';
const MIN=60000,H=60*MIN;
const eta=r=>r.path.at(-1).time;
export const TACTICAL_POLICY=Object.freeze({holdMinutes:120,offset:10,minFirstLegHours:4,minFinishGainMs:5000,maxBranches:2});
export function shortHorizonHeadings(seed){const p=seed?.path?.[1],h=p?.actualHdg??p?.hdg;if(!Number.isFinite(h))return [];const a=displayedHeading(h);const center=norm(Math.round(a/5)*5);return [norm(center-TACTICAL_POLICY.offset),norm(center+TACTICAL_POLICY.offset)];}
export function dominatesFinish(candidate,base){const a=candidate?.scenarios,b=base?.scenarios;return !!a?.length&&a.length===b?.length&&a.every((s,i)=>s.id===b[i].id)&&Number.isFinite(a.at(-1).eta)&&Number.isFinite(b.at(-1).eta)&&a.at(-1).eta<=b.at(-1).eta-TACTICAL_POLICY.minFinishGainMs;}
function geometryOK(r,opts){return !r?.partial&&r?.path?.length>1&&distance(r.path[0],opts.start)<.00001&&Math.abs(r.path[0].time-opts.departure)<1&&eta(r)<=opts.maxTime+1&&!!makeRouteReference(r,opts.targets);}
function noNewZigzag(r,b){const x=steeringMetrics(r.path),y=steeringMetrics(b.path);return rapidChanges(r.path)<=rapidChanges(b.path)&&x.alternating<=y.alternating&&shortHolds(r.path)<=shortHolds(b.path)+1&&displayedGroups(r.path).length<=displayedGroups(b.path).length+4;}
function prefixResult(base,opts,z,h,tail){const p={...opts.start,time:opts.departure,total:0},prefix=z.samples.map((s,i)=>({...s,mode:'HDG',hdg:h,actualHdg:h,total:s.nm,leg:0,finished:false,gateCrossed:false,buoy:false,commands:1,lastTurn:p.time,vmg:s.bsp*Math.cos(diff(h,sailingBearing(i?z.samples[i-1]:p,targetPosition(i?z.samples[i-1]:p,opts.targets[0])))*R)}));
 const suffix=tail.path.slice(1).map(s=>({...s,total:z.nm+s.total}));
 const path=[p,...prefix,...suffix];let commands=0,last=null,lastTurn=p.time;for(let i=1;i<path.length;i++){const s=path[i],key=s.mode==='TWA'?'T'+s.signed:'H'+s.hdg;if(key!==last){commands++;lastTurn=path[i-1].time;last=key;}path[i]={...s,commands,lastTurn};}
 return {path,partial:false,completedLegs:opts.targets.length,remaining:0,horizon:opts.maxTime,global:tail.global??base.global,variant:0,iso:[]};}
// Retiming a challenger uses whole-degree commands and actual gate crossings.
// Only the new alternative is adjusted; no gate or previous route is moved.
// Preserve all non-final holds and try nearby final headings if rounding
// would miss a finite gate. Replay the entire resulting schedule afterwards.
export async function repairTacticalGateSchedule(r,opts){
 if(!opts.targets.every(g=>g.type==='gate'))return null;
 const groups=displayedGroups(r.path),path=[{...opts.start,time:opts.departure,total:0}];let leg=0,p=path[0];
 for(const g of groups){
  if(opts.cancel?.()||g.leg!==leg||!opts.targets[leg])return null;
  const goal=opts.targets[leg],d=(g.end.time-g.start.time)/MIN,final=!!g.end.finished,w=opts.wind(p.lat,p.lon,p.time);
  if(!w||d<=0)return null;
  const seed=r.path[g.first],twa=g.mode==='TWA',signed=twa?displayedTwa(seed.signed):undefined;
  const h=twa?(p.mode==='TWA'&&p.signed===signed?p.actualHdg:displayedHeading(w.twd-signed)):displayedHeading(seed.hdg);
  const cmd={mode:twa?'TWA':'HDG',h,signed};let best=null;
  const commands=[cmd];
  if(final){
   for(const off of [-1,1,-2,2,-3,3]){if(twa){const a=displayedTwa(signed+off);commands.push({mode:'TWA',signed:a,h:displayedHeading(w.twd-a)});}else commands.push({mode:'HDG',h:displayedHeading(h+off)});}
   const fraction=gateFraction(g.end,goal),width=distance(goal.a,goal.b),margin=Math.min(.05,width*.1),f=Math.max(margin/width,Math.min(1-margin/width,fraction));
   for(const x of [f,.5,Math.min(.9,f+.05),Math.max(.1,f-.05)])commands.push({mode:'HDG',h:displayedHeading(sailingBearing(p,gatePoint(goal,x)))});
  }
  for(const c of commands){const allowed=Math.min((opts.maxTime-p.time)/MIN,d+(final?8:0));if(allowed<=0)continue;const z=integrateCommand(p,c,allowed,opts.wind,opts.boat,opts.land,goal,true);if(!z?.samples?.length||z.finish!==final)continue;
   if(final){const clearance=Math.min(distance(z,goal.a),distance(z,goal.b));if(clearance<Math.min(.02,distance(goal.a,goal.b)*.05))continue;}
   const score=final?distance(z,g.end)+Math.abs(z.time-(p.time+d*MIN))/H*.5:0;if(!best||score<best.score)best={z,c,score};}
  if(!best)return null;const {z,c}=best,startTotal=p.total??0;
  for(let i=0;i<z.samples.length;i++){const s=z.samples[i],done=final&&i===z.samples.length-1,previous=path.at(-1);path.push({...s,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:s.hdg,leg,total:startTotal+s.nm,finished:done,gateCrossed:done,buoy:false,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(previous,targetPosition(previous,goal)))*R)});}
  p=path.at(-1);if(final)leg++;
 }
 return leg===opts.targets.length?{...r,path,iso:[],risk:undefined}:null;
}
async function replayRow(r,id,opts,scenarios){
 if(!geometryOK(r,opts))return null;const ref=makeRouteReference(r,opts.targets),out=[];
 for(const s of scenarios){if(opts.cancel?.())return null;const x=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});if(!x.ok||x.gateTimes?.length!==opts.targets.length){if(s===scenarios.at(-1))return null;out.push({id:s.id,ok:false,eta:null,nextEta:null,reason:x.reason});}else out.push({id:s.id,ok:true,eta:x.eta,nextEta:x.gateTimes[0],gateTimes:x.gateTimes,distance:x.distance});}
 return Math.abs(out.at(-1).eta-eta(r))<=MIN?{id,scenarios:out}:null;
}
async function verifyCandidate(r,opts){
 // The first pass may repair a whole-degree rounding miss, but its output
 // must physically cross each gate again with the same exact schedule.
 const original=await replayDisplayedPlan(r,opts);
 let trial=original.candidate??await repairTacticalGateSchedule(r,opts);if(!trial)return null;
 const once=await replayDisplayedPlan(trial,opts);if(!once.report.checked||!once.candidate||once.report.maxDriftNM>.01||Math.abs(once.report.deltaMs)>5000)return null;
 const check=await auditPrintedSchedule(once.candidate,opts);
 // The former audit uses integration with a truncated fractional timestep
 // at a gate. Preserve its warning if that check differs; never relabel it
 // passed. Two independent rounded command replays must nevertheless agree.
 if(check.checked&&(check.maxDriftNM>.01||check.maxGateTimeErrorMs>5000))return null;
 if(!check.checked){const twice=await replayDisplayedPlan(once.candidate,opts);if(!twice.report.checked||!twice.candidate||twice.report.maxDriftNM>.001||Math.abs(twice.report.deltaMs)>1000)return null;}
 return {...once.candidate,commandAudit:{...check,adopted:false}};
}
// A complete branch is never abandoned because the CPU is slow. The only
// termination conditions are the user-selected forecast horizon, no legal
// path and explicit user cancellation. Local refinement has finite trials.
export async function solveLaunchTail(q){
 const solver=q.targets.slice(0,-1).some(g=>g.type==='gate')?routeAcrossGates:route;
 const raw=await solver(q);
 if(raw.partial||q.cancel?.())return {status:'partial',tails:[]};
 const stable=await stabilizeRoute(raw,q);
 let refined=stable;
 if(!q.cancel?.())try{refined=await refineSteering(stable,q);}catch{}
 if(q.tacticalOptimizer!==false&&!q.cancel?.())try{refined=await refineTacticalETA(refined,{...q,tacticalBudgetMs:Infinity},[]);}catch{}
 const tails=[refined,stable,raw].filter((r,i,a)=>r?.path?.length&&!r.partial&&a.findIndex(x=>x.path===r.path)===i).map(({iso,searchAlternatives,rawRoute,candidates,optimizationCandidates,...r})=>r);
 return {status:'complete',tails};
}
// Cheap additional probes: depart on a nearby whole-degree HDG, then aim at
// an already sailed point on the first long hold. Re-run the complete
// suffix in BOTH forecasts; never present the estimated geometry alone.
function rejoinProposals(base,opts){
 const path=base.path,group=displayedGroups(path)[0],p={...opts.start,time:opts.departure,total:0};
 if(!group||group.leg!==0||group.mode!=='HDG'||group.end.time-p.time<4*H)return [];
 const center=norm(Math.round(displayedHeading(path[1].actualHdg??path[1].hdg)/5)*5);
 const heads=[norm(center-10),norm(center-5),norm(center+5),norm(center+10)],out=[];
 const joins=[4,8,12].map(h=>path.findIndex(q=>q.time>=p.time+h*H)).filter(j=>j>0&&j<=group.last);
 joins.push(group.last);
 for(const h of heads)for(const minutes of [60,120]){
  if(opts.cancel?.())return [];
  const z=integrateCommand(p,{mode:'HDG',h},minutes,opts.wind,opts.boat,opts.land,opts.targets[0],true);
  if(!z?.samples?.length||z.finish)continue;
  for(const j of new Set(joins)){
   const aim=path[j];if(aim.finished||aim.time<=z.time+60*MIN)continue;
   const hd=sailingBearing(z,aim);
   const v=integrateCommand(z,{mode:'HDG',h:hd},Math.min((opts.maxTime-z.time)/MIN,(aim.time-z.time)/MIN+60),opts.wind,opts.boat,opts.land,{lat:aim.lat,lon:aim.lon},true);
   if(!v?.finish||!v.samples?.length)continue;
   const dt=v.time-aim.time,total=z.nm+v.nm,delta=total-aim.total;
   if(eta(base)+dt>eta(base)+MIN)continue;
   const prefix=[p,...z.samples.map((a,i)=>({...a,vmg:a.bsp*Math.cos(diff(h,sailingBearing(i?z.samples[i-1]:p,targetPosition(i?z.samples[i-1]:p,opts.targets[0])))*R),mode:'HDG',hdg:h,actualHdg:h,total:a.nm,leg:0,finished:false,gateCrossed:false,buoy:false,commands:1,lastTurn:p.time})),...v.samples.map((a,i)=>({...a,vmg:a.bsp*Math.cos(diff(hd,sailingBearing(i?v.samples[i-1]:z,targetPosition(i?v.samples[i-1]:z,opts.targets[0])))*R),mode:'HDG',hdg:hd,actualHdg:hd,total:z.nm+a.nm,leg:0,finished:false,gateCrossed:false,buoy:false,commands:2,lastTurn:z.time}))];
   const r={path:[...prefix,...path.slice(j+1).map(a=>({...a,time:a.time+dt,total:a.total+delta,commands:(a.commands??0)+1,lastTurn:(a.lastTurn??aim.time)+dt}))],partial:false,completedLegs:opts.targets.length,remaining:0,horizon:opts.maxTime,global:base.global,variant:0,iso:[]};
   out.push({heading:h,minutes,rejoin:j,r});
  }
 }
 return out;
}
export async function challengeShortHorizon(base,opts,scenarios,{onProgress=()=>{},solveBranches=null}={}){
 const e=base?.endurance,first=base?.path?.find(p=>p.finished),headings=shortHorizonHeadings(base);
 if(e?.mode!=='endurance'||e.adaptiveConfirmed||opts.steeringMode!=='auto'||opts.quality==='fast'||!geometryOK(base,opts)||!first||first.time-opts.departure<TACTICAL_POLICY.minFirstLegHours*H||!headings.length||!(base.path[1].bsp>=1)||!scenarios.length||scenarios.map(s=>s.id).join('|')!==e.scenarioIds?.join('|')||opts.cancel?.())return base;
 const baseline=await replayRow(base,e.selectedId,opts,scenarios);if(!baseline)return base;
 const report={status:'retained',holdMinutes:TACTICAL_POLICY.holdMinutes,headings,baselineHeading:displayedHeading(base.path[1].actualHdg??base.path[1].hdg),tested:0,completed:0,verified:0,rows:[],rejoinTested:0,rejoinVerified:0,savedMs:0};const qualified=new Map();
 async function evaluate(r,id,record){
  if(opts.cancel?.()||!geometryOK(r,opts)||eta(r)>eta(base)+MIN||!noNewZigzag(r,base))return;
  const rawRow=await replayRow(r,id,opts,scenarios);
  if(rawRow&&(!record.estimatedGfs||rawRow.scenarios.at(-1).eta<record.estimatedGfs.at(-1).eta))record.estimatedGfs=rawRow.scenarios.map(s=>({id:s.id,eta:s.eta,nextEta:s.nextEta}));
  if(!rawRow||!dominatesFinish(rawRow,baseline))return;
  if(record.status!=='verified')record.status='command-unverified';
  const verified=await verifyCandidate(r,opts);
  if(!verified||!noNewZigzag(verified,base)||eta(verified)>=eta(base)-TACTICAL_POLICY.minFinishGainMs)return;
  const row=await replayRow(verified,id,opts,scenarios);if(!row||!dominatesFinish(row,baseline))return;
  const worst=row.scenarios.at(-1).eta-baseline.scenarios.at(-1).eta,old=qualified.get(id);
  if(!old||worst<old.worst){qualified.set(id,{r:verified,row,worst,heading:record.heading,minutes:record.minutes,method:record.method});record.status='verified';record.verifiedEta=eta(verified);record.gfs=row.scenarios.map(s=>({id:s.id,eta:s.eta,nextEta:s.nextEta}));}
 }
 // No time cutoff in the cheap scan either. Try all relevant combinations.
 onProgress({phase:'short-rejoin',tested:0});
 for(const c of rejoinProposals(base,opts)){
  if(opts.cancel?.())return base;
  report.rejoinTested++;const record={heading:c.heading,minutes:c.minutes,method:'rejoin',status:'not-faster',estimatedEta:eta(c.r)};
  await evaluate(c.r,'rejoin-'+c.heading+'-'+c.minutes,record);
  if(record.status==='verified')report.rejoinVerified++;
  if(report.rejoinTested%8===0)onProgress({phase:'short-rejoin',tested:report.rejoinTested});
 }
 const tasks=[];
 for(const h of headings){
  if(opts.cancel?.())return base;
  const p={...opts.start,time:opts.departure,total:0},w=opts.wind(p.lat,p.lon,p.time);
  if(!w||speed(w.tws,diff(h,w.twd),opts.boat)*(opts.boat.simulationSpeed??1)<Math.max(.3,base.path[1].bsp*.45)){report.rows.push({heading:h,status:'slow'});continue;}
  const z=integrateCommand(p,{mode:'HDG',h},report.holdMinutes,opts.wind,opts.boat,opts.land,opts.targets[0],true);
  if(!z?.samples?.length||z.finish||z.time>=opts.maxTime){report.rows.push({heading:h,status:'blocked'});continue;}
  report.tested++;
  const progress=p=>onProgress({phase:'short-horizon',heading:h,tested:report.tested,total:headings.length,leg:p.leg,remaining:p.remaining,branch:p.branch,branches:p.branches});
  tasks.push({heading:h,z,q:{...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,smart:true,race:true,cancel:()=>!!opts.cancel?.(),onProgress:progress}});
 }
 const solve=async task=>{try{task.q.onProgress({});return await solveLaunchTail(task.q);}catch(e){return {status:opts.cancel?.()?'cancelled':'failed',tails:[],reason:String(e.message||e)};}};
 let answers=[];
 if(solveBranches&&tasks.length>1){
  try{answers=(await solveBranches(tasks,solve))??[];}catch{answers=[];}
 }
 for(let i=0;i<tasks.length;i++){
  if(opts.cancel?.())return base;
  const {heading:h,z}=tasks[i],answer=answers[i]??await solve(tasks[i]);
  if(answer.status!=='complete'){report.rows.push({heading:h,status:answer.status,reason:answer.reason});continue;}
  report.completed++;
  const record={heading:h,minutes:report.holdMinutes,method:'full',status:'not-faster',estimatedEta:Math.min(...answer.tails.map(eta))};
  for(const tail of answer.tails)await evaluate(prefixResult(base,opts,z,h,tail),'launch-'+h,record);
  report.rows.push(record);
 }
 if(opts.cancel?.())return base;
 report.verified=qualified.size;
 if(!qualified.size)return {...base,shortHorizon:report};
 // Compare the entire original matrix with all independently confirmed routes.
 const rank=rankFinishFirst([...e.rows,...Array.from(qualified.values(),x=>x.row)],{gateWeight:opts.targets.length>1?.15/.85:0,referenceId:e.selectedId});
 const best=rank.ok?qualified.get(rank.selectedId):null;
 if(!best)return {...base,shortHorizon:report};
 const {r,row}=best,selected=rank.ranked.find(q=>q.id===row.id),race=rank.ranked.find(q=>q.id==='race')??rank.ranked.find(q=>q.id===e.selectedId);
 report.status='adopted';report.selectedHeading=best.heading;report.selectedHoldMinutes=best.minutes;report.selectedMethod=best.method;report.savedMs=eta(base)-eta(r);report.scenarioDeltas=row.scenarios.map((s,i)=>({id:s.id,savedMs:Number.isFinite(s.eta)&&Number.isFinite(baseline.scenarios[i].eta)?baseline.scenarios[i].eta-s.eta:null}));
 const endurance={...e,originalSelectedId:e.selectedId,originalCandidateCount:e.candidateCount,candidateCount:rank.ranked.length,selectedId:row.id,score:selected.score,raceScore:race.score,currentEtaDeltaMs:r.path.at(-1).time-(eta(base)-e.currentEtaDeltaMs),rows:rank.ranked,finishPolicy:rank.finishPolicy};
 return {...r,endurance,shortHorizon:report,enduranceAlternatives:[base,...(base.enduranceAlternatives??[])].slice(0,3).map(({enduranceAlternatives,...a})=>a)};
}

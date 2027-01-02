// Additive Endurance challenge. Re-optimize a real two-hour departure on
// both sides, rather than judging it by a direct-to-gate continuation.
// Never replace the selected route with a slower, partial or unverified one.
import {integrateCommand,routeAcrossGates,route,distance,diff,R,norm,sailingBearing,targetPosition,speed,gatePoint,gateFraction} from './core-7165.js';
import {stabilizeRoute,rapidChanges,shortHolds} from './stability-716.js';
import {refineSteering,steeringMetrics} from './precision-716.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
import {displayedGroups,displayedHeading,displayedTwa,replayDisplayedPlan,auditPrintedSchedule} from './commands-7177.js';
import {rankFinishFirst} from './endurance-finish-7178.js';
const MIN=60000,H=60*MIN;
const eta=r=>r.path.at(-1).time;
export const TACTICAL_POLICY=Object.freeze({holdMinutes:120,offset:10,minFirstLegHours:4,minFinishGainMs:5000,branchBudgetMs:65000,maxBranches:2});
export function shortHorizonHeadings(seed){const p=seed?.path?.[1],h=p?.actualHdg??p?.hdg;if(!Number.isFinite(h))return [];const a=displayedHeading(h);const center=norm(Math.round(a/5)*5);return [norm(center-TACTICAL_POLICY.offset),norm(center+TACTICAL_POLICY.offset)];}
export function dominatesFinish(candidate,base){return candidate?.scenarios?.length===base?.scenarios?.length&&candidate.scenarios.length>=2&&candidate.scenarios.every((s,i)=>s.id===base.scenarios[i].id&&Number.isFinite(s.eta)&&Number.isFinite(base.scenarios[i].eta)&&s.eta<=base.scenarios[i].eta-TACTICAL_POLICY.minFinishGainMs);}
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
 for(const s of scenarios){if(opts.cancel?.())return null;const x=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});if(!x.ok||x.gateTimes?.length!==opts.targets.length)return null;out.push({id:s.id,eta:x.eta,nextEta:x.gateTimes[0],gateTimes:x.gateTimes,distance:x.distance});}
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
export async function challengeShortHorizon(base,opts,scenarios,{onProgress=()=>{},branchBudgetMs=TACTICAL_POLICY.branchBudgetMs}={}){
 const e=base?.endurance,first=base?.path?.find(p=>p.finished),headings=shortHorizonHeadings(base);
 // Scope: only confirmed normal Endurance, never Race, Adaptive, locked TWA,
 // fast mode, or a starting stall handled by the dedicated Naish rescue.
 if(e?.mode!=='endurance'||e.adaptiveConfirmed||opts.steeringMode!=='auto'||opts.quality==='fast'||!geometryOK(base,opts)||!first||first.time-opts.departure<TACTICAL_POLICY.minFirstLegHours*H||!headings.length||!(base.path[1].bsp>=1)||scenarios.length<2||scenarios.map(s=>s.id).join('|')!==e.scenarioIds?.join('|')||opts.cancel?.())return base;
 const baseline=await replayRow(base,e.selectedId,opts,scenarios);if(!baseline)return base;
 const report={status:'retained',holdMinutes:TACTICAL_POLICY.holdMinutes,headings,baselineHeading:displayedHeading(base.path[1].actualHdg??base.path[1].hdg),tested:0,completed:0,verified:0,rows:[],savedMs:0};const qualified=new Map();
 for(const h of headings){
  if(opts.cancel?.())return base;
  const p={...opts.start,time:opts.departure,total:0};const w=opts.wind(p.lat,p.lon,p.time);if(!w||speed(w.tws,diff(h,w.twd),opts.boat)*(opts.boat.simulationSpeed??1)<Math.max(.3,base.path[1].bsp*.45)){report.rows.push({heading:h,status:'slow'});continue;}
  const z=integrateCommand(p,{mode:'HDG',h},report.holdMinutes,opts.wind,opts.boat,opts.land,opts.targets[0],true);
  if(!z?.samples?.length||z.finish||z.time>=opts.maxTime){report.rows.push({heading:h,status:'blocked'});continue;}
  report.tested++;onProgress({phase:'short-horizon',heading:h,tested:report.tested,total:headings.length});
  const deadline=performance.now()+branchBudgetMs,cancel=()=>opts.cancel?.()||performance.now()>=deadline;
  const q={...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,smart:true,race:true,maxTime:Math.min(opts.maxTime,eta(base)+30*MIN),cancel,onProgress:()=>{}};
  try{
   const solver=opts.targets.slice(0,-1).some(g=>g.type==='gate')?routeAcrossGates:route;
   const raw=await solver(q);if(raw.partial||cancel()){report.rows.push({heading:h,status:cancel()?'budget':'partial'});continue;}
   report.completed++;
   const stable=await stabilizeRoute(raw,q);let refined=stable;
   if(!cancel())try{refined=await refineSteering(stable,q);}catch{}
   if(opts.tacticalOptimizer!==false&&!cancel())try{refined=await refineTacticalETA(refined,{...q,tacticalBudgetMs:Math.min(3500,Math.max(1,deadline-performance.now()))},[]);}catch{}
   const tails=[refined,stable,raw].filter((r,i,a)=>r?.path?.length&&!r.partial&&a.findIndex(x=>x.path===r.path)===i),record={heading:h,status:'not-faster',estimatedEta:Math.min(...tails.map(eta))};
   for(const tail of tails){
    if(opts.cancel?.())return base;
    const r=prefixResult(base,opts,z,h,tail);if(!geometryOK(r,opts)||eta(r)>eta(base)+MIN||!noNewZigzag(r,base))continue;
    const rawRow=await replayRow(r,'launch-'+h,opts,scenarios);if(rawRow&&(!record.estimatedGfs||rawRow.scenarios.at(-1).eta<record.estimatedGfs.at(-1).eta)){record.estimatedGfs=rawRow.scenarios.map(s=>({id:s.id,eta:s.eta,nextEta:s.nextEta}));}
    if(!rawRow||!dominatesFinish(rawRow,baseline))continue;
    if(record.status!=='verified')record.status='command-unverified';const verified=await verifyCandidate(r,opts);if(!verified||!noNewZigzag(verified,base)||eta(verified)>=eta(base)-TACTICAL_POLICY.minFinishGainMs)continue;
    const row=await replayRow(verified,'launch-'+h,opts,scenarios);if(!row||!dominatesFinish(row,baseline))continue;
    const worst=Math.max(...row.scenarios.map((s,i)=>s.eta-baseline.scenarios[i].eta)),old=qualified.get(row.id);
    if(!old||worst<old.worst){qualified.set(row.id,{r:verified,row,worst});record.status='verified';record.verifiedEta=eta(verified);record.gfs=row.scenarios.map(s=>({id:s.id,eta:s.eta,nextEta:s.nextEta}));}
   }
   report.rows.push(record);
  }catch(err){if(opts.cancel?.())return base;report.rows.push({heading:h,status:cancel()?'budget':'failed'});}
 }
 if(opts.cancel?.())return base;
 report.verified=qualified.size;
 // Rank the whole old matrix and all verified launch alternatives together.
 // Do not discard an old route, or substitute one that was not fully sailed.
 if(!qualified.size)return {...base,shortHorizon:report};
 const rank=rankFinishFirst([...e.rows,...Array.from(qualified.values(),x=>x.row)],{gateWeight:opts.targets.length>1?.15/.85:0,referenceId:e.selectedId});
 const best=rank.ok?qualified.get(rank.selectedId):null;
 if(!best)return {...base,shortHorizon:report};
 const {r,row}=best,selected=rank.ranked.find(q=>q.id===row.id),race=rank.ranked.find(q=>q.id==='race')??rank.ranked.find(q=>q.id===e.selectedId);
 report.status='adopted';report.selectedHeading=Number(row.id.split('-').at(-1));report.savedMs=eta(base)-eta(r);report.scenarioDeltas=row.scenarios.map((s,i)=>({id:s.id,savedMs:baseline.scenarios[i].eta-s.eta}));
 const endurance={...e,originalSelectedId:e.selectedId,originalCandidateCount:e.candidateCount,candidateCount:rank.ranked.length,selectedId:row.id,score:selected.score,raceScore:race.score,currentEtaDeltaMs:r.path.at(-1).time-(race.scenarios.at(-1).eta),rows:rank.ranked,finishPolicy:rank.finishPolicy};
 return {...r,endurance,shortHorizon:report};
}

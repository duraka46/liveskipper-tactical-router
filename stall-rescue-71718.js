// Additive, bounded safeguard. Preserve every normal route and all existing
// physics/strategy choices. Trigger only on a real sustained stall and accept
// only an independently re-sailed, strictly faster, no-more-zigzag alternative.
import {integrateCommand,bestVMG,norm,diff,R,sailingBearing,targetPosition,speed,distance} from './core-7165.js';
import {generateEnduranceDirect} from './endurance-candidates-7176.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
import {auditPrintedSchedule,displayedGroups} from './commands-7177.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import {rankFinishFirst} from './endurance-finish-7178.js';
import {rankFinishFirst as rankCurrentFirst} from './endurance-current-71718.js';
import {adaptiveRank,checkpointTimes,routeSections} from './adaptive-rank-7172.js';

const MIN=60000,H=60*MIN,STALL_SPEED=.05,STALL_MIN=30;
const eta=r=>r.path.at(-1).time;
const stopTime=r=>r.path.slice(1).reduce((n,p,i)=>n+(p.bsp<STALL_SPEED?p.time-r.path[i].time:0),0);
// The internal 65 NM / 10-hour strategic thresholds cannot exclude these
// actionable stalls. Inspect any leg, always the earliest first.
export function firstSustainedStall(result){
 const p=result?.path;if(!p?.length)return null;
 let first=-1,span=0,leg=-1;
 for(let i=1;i<p.length;i++){
  const q=p[i],ms=q.time-p[i-1].time;
  if(!Number.isFinite(q.bsp)||q.bsp>=STALL_SPEED||ms<=0||q.finished){if(span>=STALL_MIN*MIN)return {index:first-1,leg,minutes:span/MIN};first=-1;span=0;continue;}
  if(first<0||q.leg!==leg){if(span>=STALL_MIN*MIN)return {index:first-1,leg,minutes:span/MIN};first=i;span=0;leg=q.leg;}
  span+=ms;
 }
 return span>=STALL_MIN*MIN?{index:first-1,leg,minutes:span/MIN}:null;
}
// Naish's steep low-speed polar shoulder makes a nearly stalled launch
// worth challenging even when it lasts fewer than 30 minutes. Other classes
// still use the original sustained-stall definition.
export function firstRouteStall(result,boat){
 const sustained=firstSustainedStall(result),p=result?.path;
 if(boat?.name!=='Naish Windsurf'||!p?.[1]||p[1].finished||p[1].leg!==0||!Number.isFinite(p[1].bsp)||p[1].bsp>=1)return sustained;
 if(sustained?.index===0)return sustained;
 let minutes=0;for(let i=1;i<p.length&&p[i].leg===0&&p[i].bsp<STALL_SPEED&&!p[i].finished;i++)minutes+=(p[i].time-p[i-1].time)/MIN;
 return {index:0,leg:0,minutes,launch:true};
}
function hasGateMargin(r,targets){
 // A newly proposed alternative must avoid grazing endpoints when possible.
 // Only the challenger is restricted; existing valid routes/gates untouched.
 return r.path.filter(p=>p.finished).every((p,i)=>{
  const g=targets[i];if(g.type!=='gate')return true;
  const margin=Math.min(.05,distance(g.a,g.b)*.1);
  return Math.min(distance(p,g.a),distance(p,g.b))>=margin;
 });
}
function sameOrSimpler(r,base){
 return displayedGroups(r.path).length<=displayedGroups(base.path).length&&rapidChanges(r.path)<=rapidChanges(base.path)&&shortHolds(r.path)<=shortHolds(base.path);
}
function combine(base,opts,stall,z,cmd,tail){
 const origin=base.path[stall.index],g=opts.targets[stall.leg],startTotal=origin.total??0;
 const priorCommands=origin.commands??0,turn=origin.time;
 const prefix=base.path.slice(0,stall.index+1);
 const hold=z.samples.map((p,i)=>({...p,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:p.hdg,total:startTotal+p.nm,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(i?z.samples[i-1]:origin,targetPosition(i?z.samples[i-1]:origin,g)))*R),leg:stall.leg,finished:false,gateCrossed:false,buoy:false,commands:priorCommands+1,lastTurn:turn}));
 const suffix=tail.result.path.slice(1).map(p=>({...p,leg:p.leg+stall.leg,total:startTotal+z.nm+p.total,commands:priorCommands+1+(p.commands??0)}));
 return {...tail.result,path:[...prefix,...hold,...suffix],partial:false,completedLegs:opts.targets.length,remaining:0,horizon:opts.maxTime,searchQuality:base.searchQuality??opts.quality,smart:base.smart,race:base.race};
}
async function replayRows(result,id,opts,scenarios,sections,currentFirst=false){
 const ref=makeRouteReference(result,opts.targets);if(!ref)return null;
 const rows=[];
 for(const s of scenarios){
  if(opts.cancel?.())return null;
  const re=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});
  if(!re.ok||re.gateTimes?.length!==opts.targets.length){if(currentFirst&&s!==scenarios.at(-1)){rows.push({id:s.id,ok:false,eta:null,nextEta:null,reason:re.reason});continue;}return null;}
  rows.push({id:s.id,eta:re.eta,nextEta:re.gateTimes[0],distance:re.distance,gateTimes:re.gateTimes,...(sections?{checkpoints:checkpointTimes(re,sections,opts.departure)}:{})});
 }
 if(Math.abs(rows.at(-1).eta-eta(result))>MIN)return null;
 return {id,scenarios:rows};
}
function improves(a,b,adaptive,currentFirst=false){
 if(currentFirst){const x=a.scenarios.at(-1),y=b.scenarios.at(-1);return x.id===y.id&&Number.isFinite(x.eta)&&Number.isFinite(y.eta)&&x.eta<=y.eta-5000;}
 // Require physical finish improvement in *every* retained forecast. The
 // previous GFS is a fixed-geometry stress test, not a command forecast.
 return a.scenarios.every((s,i)=>{
  const o=b.scenarios[i];
  return s.id===o.id&&s.eta<=o.eta-5000&&(!adaptive||(
   s.gateTimes.every((t,j)=>t<=o.gateTimes[j]+5000)&&
   s.checkpoints.every((t,j)=>!Number.isFinite(o.checkpoints[j])||(Number.isFinite(t)&&t<=o.checkpoints[j]+5000))));
 });
}
export async function rescueStall(base,opts,scenarios=[],{onProgress=()=>{},budgetMs=12000}={}){
 const stall=firstRouteStall(base,opts.boat);
 if(!stall||base.partial||opts.steeringMode!=='auto'||!makeRouteReference(base,opts.targets)||opts.cancel?.())return base;
 const origin=base.path[stall.index],g=opts.targets[stall.leg];
 if(!g||opts.targets.length>12)return base;
 const w=opts.wind(origin.lat,origin.lon,origin.time);
 if(!w||!Number.isFinite(w.twd)||!Number.isFinite(w.tws))return base;
 const opt=bestVMG(w.tws,opts.boat);
 const launch=stall.launch===true,launchMin=launch?Math.max(1,base.path[1].bsp+.5):STALL_SPEED;
 const angles=[...new Set([opt.up.a,opt.down.a].flatMap((a,i)=>(launch&&i===0?[0,1,-1,2,-2,3,-3,5,-5,8,-8]:[0,1,-5,5]).map(x=>Math.round(a+x))).filter(a=>a>0&&a<180))];
 // No affordable sail speed at all -> real calm, not a steering failure.
 if(!angles.some(a=>speed(w.tws,a,opts.boat)*(opts.boat.simulationSpeed??1)>=.3))return base;
 const oldEnd=eta(base),legEnd=base.path.find((p,i)=>i>stall.index&&p.leg===stall.leg&&p.finished);
 if(!legEnd)return base;
 const legHours=(legEnd.time-origin.time)/H;
 const extra=opts.boat.name==='Naish Windsurf'?[5,5.25,5.5,5.75,6.25,6.5,6.75,7,...(launch?[.25,.5,.75,1.5,2.5,3,3.5,4.5,4.75,7.25,7.5]:[])]:[];
 const durations=[...new Set([1,2,4,6,8,Math.round(legHours*.4),...extra].filter(h=>h>0&&h<legHours&&h<=8))];
 if(!durations.length)return base;
 const robust=!!base.endurance,currentFirst=base.endurance?.finishPolicy?.mode==='current-gfs-first';
 // A confirmed robust plan may not be changed without the same scenarios.
 if(robust&&!currentFirst&&(scenarios.length<2||scenarios.map(s=>s.id).join('|')!==base.endurance.scenarioIds?.join('|')))return base;
 const adaptive=!!base.endurance?.adaptiveConfirmed;
 const sections=adaptive?routeSections(opts):null;
 const compare=robust&&scenarios.length?scenarios:[{id:scenarios.at(-1)?.id??'current',wind:opts.wind,maxTime:opts.maxTime}];
 const baseline=await replayRows(base,'previous-plan',opts,compare,sections,currentFirst);
 if(!baseline)return base;
 const deadline=performance.now()+Math.max(1,budgetMs),expired=()=>performance.now()>=deadline,cancel=()=>opts.cancel?.()||expired();
 const oldStop=stopTime(base);
 let tested=0,pool=[],confirmed=0,best=null;
 for(const a of angles)for(const sign of [1,-1])for(const hours of durations){
  if(cancel())break;
  const signed=sign*a,h=norm(Math.round(w.twd-signed)),cmd={mode:'TWA',signed,h};
  if(speed(w.tws,a,opts.boat)*(opts.boat.simulationSpeed??1)<(launch?launchMin:.3))continue;
  tested++;if(tested%8===0){onProgress({tested,confirmed,leg:stall.leg});await new Promise(r=>setTimeout(r,0));}
  const z=integrateCommand(origin,cmd,hours*60,opts.wind,opts.boat,opts.land,g,true);
  if(!z?.samples?.length||z.finish||z.nm<.01||z.samples[0].bsp<launchMin||cancel())continue;
  const tail=await generateEnduranceDirect({...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,targets:opts.targets.slice(stall.leg),maxTime:oldEnd-MIN,cancel},{width:12,limit:4,maxEvaluations:500});
  for(const t of tail){
   const r=combine(base,opts,stall,z,cmd,t);
   if(launch&&r.path.slice(1).some(p=>p.time<=origin.time+15*MIN&&p.bsp<launchMin))continue;
   if(eta(r)>oldEnd-MIN||!sameOrSimpler(r,base)||stopTime(r)>(launch?oldStop:oldStop-15*MIN)||!hasGateMargin(r,opts.targets)||!makeRouteReference(r,opts.targets))continue;
   pool.push({id:'stall-'+stall.leg+'-'+signed+'-'+hours+'-'+t.headings.join('-'),result:r,signed,hours});
  }
  pool.sort((a,b)=>eta(a.result)-eta(b.result));if(pool.length>24)pool.length=24;
 }
 // Budget bounds the expensive search; independently verify its best
 // completed candidates even if the search deadline has elapsed.
 for(const c of pool){
  if(opts.cancel?.())return base;
  const r=c.result,audit=await auditPrintedSchedule(r,opts);
  if(!audit.checked||audit.marks!==opts.targets.length||audit.maxDriftNM>.01||audit.maxGateTimeErrorMs>5000)continue;
  // No candidate may be adopted just because the theoretical curve is fast.
  // This checks the actual whole-degree schedule, all marks and coastline.
  const row=await replayRows(r,c.id,opts,compare,sections,currentFirst);
  if(!row||!improves(row,baseline,adaptive,currentFirst))continue;
  let ranking=null;
  if(robust){
   ranking=adaptive?adaptiveRank([baseline,row],[{id:baseline.id,result:base},c],opts,compare,sections,baseline.id):(currentFirst?rankCurrentFirst:rankFinishFirst)([baseline,row],{gateWeight:opts.targets.length>1?.15/.85:0,referenceId:baseline.id});
   if(!ranking?.ok||ranking.selectedId!==c.id)continue;
  }
  confirmed++;
  if(!best||eta(r)<eta(best.c.result))best={c,audit,row,ranking};
 }
 if(!best||opts.cancel?.())return base;
 const {c,audit,row,ranking}=best,r=c.result;
 const stallRescue={status:'adopted',...(launch?{trigger:'slow-launch',initialBsp:base.path[1].bsp,newInitialBsp:r.path[1].bsp}:{}),leg:stall.leg,stallMinutes:stall.minutes,remainingStationaryMinutes:stopTime(r)/MIN,tested,confirmed,searchLimited:expired(),savedMs:oldEnd-eta(r),signed:c.signed,hours:c.hours,scenarioDeltas:row.scenarios.map((s,i)=>({id:s.id,finishSavedMs:Number.isFinite(s.eta)&&Number.isFinite(baseline.scenarios[i].eta)?baseline.scenarios[i].eta-s.eta:null,nextSavedMs:Number.isFinite(s.nextEta)&&Number.isFinite(baseline.scenarios[i].nextEta)?baseline.scenarios[i].nextEta-s.nextEta:null})),gateMarginPolicy:{maxRequiredNM:.05,fraction:.1},comparison:'fixed-path'};
 // This is a new, explicit two-route robust challenge, not the old matrix
 // relabelled with another route. Preserve its provenance for diagnostics.
 let endurance;
 if(robust){
  const rk=ranking.ranked.find(q=>q.id===c.id),old=ranking.ranked.find(q=>q.id===baseline.id);
  endurance={mode:base.endurance.mode,adaptiveConfirmed:adaptive,...(adaptive?{stability:ranking.profile,checkpointCount:ranking.checkpointCount}:{}),scope:'stall-challenge',originalSelectedId:base.endurance.selectedId,originalCandidateCount:base.endurance.candidateCount,candidateCount:2,scenarioIds:ranking.scenarioIds,score:rk.score,baselineScore:old.score,currentEtaDeltaMs:eta(r)-oldEnd,selectedId:c.id,rows:ranking.ranked,...(ranking.finishPolicy?{finishPolicy:ranking.finishPolicy}:{})};
 }
 return {...r,stallRescue,commandAudit:{...audit,deltaMs:eta(r)-oldEnd,adopted:true,scheduleVerified:true},...(endurance?{endurance}:{}),...(currentFirst?{enduranceAlternatives:base.enduranceAlternatives??[]}:{}),risk:undefined};
}

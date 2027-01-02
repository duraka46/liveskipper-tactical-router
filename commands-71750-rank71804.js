import {selectRanked} from './repair-ranking-71754.js';
import {checkGateDirections,sideNM} from './gate-direction-71740.js';
// Final execution layer: verify actual whole-degree commands, not the
// fractional geometric optimizer's hypothetical track.
import {norm,lonNorm,diff,distance,integrateCommand,sailingBearing,sailingMove,targetPosition,R,gateFraction,gatePoint} from './core-71750.js';
import {displayedGroups,displayedHeading,displayedTwa,commandKey,replayDisplayedPlan} from './commands-7177.js';
import {rapidChanges} from './stability-716.js';
import {steeringMetrics} from './precision-716.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
export {displayedGroups,displayedHeading,displayedTwa,commandKey,compareBoatObservation,sameDisplayedCommand} from './commands-7177.js';
const MIN=60000, H=60*MIN, POINT=.01;
const valid=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Number.isFinite(p?.time)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
const eta=r=>r.path.at(-1).time;
const exactGate=(p,g)=>{const f=gateFraction(p,g);return f>=-1e-8&&f<=1+1e-8&&distance(p,gatePoint(g,Math.max(0,Math.min(1,f))))<.000002;};
function command(p,g,base,w){
 const a=base[g.first],twa=g.mode==='TWA',signed=twa?displayedTwa(a.signed):undefined;
 return {mode:twa?'TWA':'HDG',h:twa?(p.mode==='TWA'&&p.signed===signed?p.actualHdg:displayedHeading(w.twd-signed)):displayedHeading(a.hdg),signed};
}
function diagnosis(p,c,d,opts,goal){
 let reason='Naredba nije izvediva.',failure=null;
 const wind=(lat,lon,t)=>{const w=opts.wind(lat,lon,t);if(!w){reason='Nedostaje prognoza za naredbu.';failure={lat,lon,time:t};}return w;};
 const land=opts.land?{segment:(a,b)=>{const hit=opts.land.segment(a,b);if(hit){reason='Zaokružena naredba presijeca kopno.';failure={lat:b.lat,lon:b.lon};}return hit;}}:null;
 const z=integrateCommand(p,c,d,wind,opts.boat,land,goal,true);
 return {z,reason,failure};
}
// A real gate crossing terminates integration *within* its full integration
// step. Do not truncate the midpoint wind sample to the final fraction and
// then ask whether the shorter, differently integrated path crosses the gate.
// Independently verify the crossing time, with a 1 s numerical tolerance.
export async function auditPrintedSchedule(seed,opts){
 const base=seed?.path,targets=opts.targets||[],report={status:'unverified',checked:false,groups:0,expectedMarks:seed?.partial?(seed.completedLegs??0):targets.length,marks:0,maxDriftNM:0,deltaMs:0,pointRadiusNM:POINT,landChecked:!!opts.land};
 const fail=(reason,g,extra={})=>({...report,status:'warning',reason,...(g?{failedGroup:g.index+1,failedLeg:g.leg+1,failedTime:g.start.time}:{}),...extra});
 if(!base?.length||base.length<2||!valid(base[0])||!targets.length)return fail('Neispravni podaci rute.');
 if(opts.start&&distance(base[0],opts.start)>.00001||Number.isFinite(opts.departure)&&Math.abs(base[0].time-opts.departure)>1)return fail('Ruta ne počinje na zadanoj poziciji i vremenu.');
 if(base.some((p,i)=>!valid(p)||(i>0&&p.time<=base[i-1].time)))return fail('Neispravan slijed položaja ili vremena.');
 const groups=displayedGroups(base);report.groups=groups.length;
 const sailed=[{...base[0]}];
 let p={...base[0]},leg=0,gateErrorMs=0;
 for(let index=0;index<groups.length;index++){
  const g={...groups[index],index},target=targets[leg],final=!!g.end.finished,gate=target?.type==='gate',w=opts.wind(p.lat,p.lon,p.time);
  if(opts.cancel?.())return fail('Provjera zaustavljena.',g);
  if(index%16===15)await new Promise(r=>setTimeout(r,0));
  const d=(g.end.time-p.time)/MIN;
  if(!w||!target||g.leg!==leg||d<=0||!Number.isFinite(d))return fail('Nedostaju podaci za objavljeni raspored.',g);
  const c=command(p,g,base,w),cap=(opts.maxTime-p.time)/MIN;
  if(!Number.isFinite(c.h)||c.mode==='TWA'&&!Number.isFinite(c.signed)||cap<d-1e-8)return fail('Neispravna naredba ili horizont.',g);
  const trial=diagnosis(p,c,Math.min(cap,d+(final&&gate?5:0)),opts,gate?target:null),z=trial.z;
  if(!z?.samples?.length)return fail(trial.reason,g,{failure:trial.failure});
  if(gate&&z.finish!==final)return fail(final?'Naredba ne presijeca gate.':'Naredba presijeca gate prije planirane promjene.',g);
  if(final){
   if(gate){const err=Math.abs(z.time-g.end.time);if(!exactGate(z,target)||err>1000)return fail('Naredba ne presijeca gate u planirano vrijeme.',g,{gateTimeErrorMs:err});gateErrorMs=Math.max(gateErrorMs,err);}
   else if(distance(z,target)>POINT)return fail('Naredba promašuje točkastu oznaku (0,01 NM).',g);
   leg++;report.marks++;
  }
  report.maxDriftNM=Math.max(report.maxDriftNM,distance(z,g.end));
  for(let i=0;i<z.samples.length;i++)sailed.push({...z.samples[i],leg:g.leg,finished:final&&i===z.samples.length-1});
  p={...z,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:z.last.hdg};
 }
 if(leg!==report.expectedMarks)return fail('Nisu potvrđene sve planirane oznake.');
 if(report.maxDriftNM>.01)return fail('Odstupanje stvarne naredbe od nacrtane rute veće od 0,01 NM.');
 const gates=checkGateDirections({path:sailed},targets);
 if(!gates.ok)return fail(gates.reason,null,{gateAudit:gates});
 // User-confirmed Xmas Whale ordinary line gates count an actual geometric
 // touch. Still require real approach, exact segment intersection and all
 // physical command checks above. Other classes and directional gates
 // retain their former exit-side requirement.
 let crossings=0,touchAllowed=0;
 for(let i=1;i<sailed.length;i++){
  const n=sailed[i],g=targets[n.leg];
  if(!n.finished||g?.type!=='gate')continue;
  crossings++;
  let j=i-1;while(j>0&&Math.abs(sideNM(g,sailed[j]))<=1e-7)j--;
  const approach=Math.sign(sideNM(g,sailed[j]));
  if(!approach||Math.abs(sideNM(g,sailed[j]))<=1e-7)return fail('Gate '+(n.leg+1)+': nedostaje fizički prilaz.');
  const lineTouch=opts.boat?.name==='Xmas Whale'&&opts.boat.referenceOnly===true&&opts.markSettings?.[n.leg]?.passMode==='line'&&!g.approachSide;
  if(lineTouch){touchAllowed++;continue;}
  if(n.leg<targets.length-1&&!g.approachSide&&(!seed.partial||i<sailed.length-1)){
   let exit=false;
   for(let k=i+1;k<sailed.length;k++){
    const side=sideNM(g,sailed[k])*approach;
    if(side>1e-7)break;
    if(side< -1e-7){exit=true;break;}
    if(sailed[k].finished)break;
   }
   if(!exit)return fail('Gate '+(n.leg+1)+': dodir linije bez prolaska na drugu stranu.');
  }
 }
 report.gateAudit={...gates,crossings,touchAllowed};
 report.checked=true;report.status='passed';report.maxGateTimeErrorMs=gateErrorMs;report.finishDriftNM=distance(p,base.at(-1));return report;
}
function append(path,z,c,leg,final,target){
 const prev=path.at(-1),key=commandKey({mode:c.mode,hdg:c.h,signed:c.signed}),same=path.length>1&&commandKey(prev)===key,startTotal=prev.total??0;
 let nodes=z.samples.map((s,i)=>({...s,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:s.hdg,leg,total:startTotal+s.nm,finished:final&&i===z.samples.length-1,gateCrossed:final&&i===z.samples.length-1&&(target.type==='gate'||!!target.buoy),buoy:final&&i===z.samples.length-1&&!!target.buoy,commands:(prev.commands??0)+(same?0:1),lastTurn:same?prev.lastTurn:prev.time,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(i?z.samples[i-1]:prev,targetPosition(i?z.samples[i-1]:prev,target)))*R)}));
 return path.concat(nodes);
}
function optionsFor(p,g,base,w,goal,wide,locked){
 const c=command(p,g,base,w),a=g.end,hAim=sailingBearing(p,a),headings=new Map();
 const add=(mode,h,signed)=>{h=displayedHeading(h);if(mode==='TWA'){signed=displayedTwa(signed);h=p.mode==='TWA'&&p.signed===signed?p.actualHdg:displayedHeading(w.twd-signed);}const q={mode,h,signed};headings.set(commandKey({mode,hdg:h,signed}),q);};
 add(c.mode,c.h,c.signed);
 for(const off of wide?[-4,-3,-2,-1,1,2,3,4]:[-1,1,-2,2]){if(c.mode==='TWA')add('TWA',c.h,c.signed+off);else add('HDG',c.h+off);}
 if(c.mode==='HDG'||(wide&&!locked))for(const h of [Math.floor(hAim),Math.ceil(hAim),Math.floor(hAim)-1,Math.ceil(hAim)+1])add('HDG',h);
 if(g.end.finished&&goal.type==='gate'&&(c.mode==='HDG'||(wide&&!locked))){
  const width=distance(goal.a,goal.b),f=gateFraction(g.end,goal),m=Math.min(.1,.08/Math.max(.000001,width));
  for(const x of [Math.max(m,Math.min(1-m,f)),Math.max(m,Math.min(1-m,f-.03)),Math.max(m,Math.min(1-m,f+.03)),.5]){
    const h=sailingBearing(p,gatePoint(goal,x));for(const q of [Math.floor(h),Math.ceil(h)])add('HDG',q);
  }
 }
 return [...headings.values()];
}
// Sample a modest lateral corridor in addition to the exact coastline test.
// This is a preference (not a claim of continuous clearance or a new barrier).
function nearCoast(z,p,land,margin=.05){
 if(!land)return false;let a=p;
 for(const b of z.samples){const h=sailingBearing(a,b);for(const off of [-90,90]){if(land.segment(sailingMove(a,h+off,margin),sailingMove(b,h+off,margin)))return true;}a=b;}
 return false;
}
function candidateDurations(p,g,c,d,opts,goal,wide){
 const target=g.end,gate=goal.type==='gate',final=!!g.end.finished,cap=(opts.maxTime-p.time)/MIN;
 const limit=Math.min(cap,d+Math.max(8,Math.min(90,d*.16)));
 if(!(limit>0))return [];
 if(final&&gate){const z=integrateCommand(p,c,limit,opts.wind,opts.boat,opts.land,goal,true);return z?.finish&&z.samples?.length?[z]:[];}
 const out=[],seen=new Set(),tryAt=t=>{t=Math.min(limit,t);if(t<=.00001||seen.has(Math.round(t*60000)))return null;seen.add(Math.round(t*60000));const z=integrateCommand(p,c,t,opts.wind,opts.boat,opts.land,gate?goal:null,true);if(z?.samples?.length&&!z.finish){if(!final||distance(z,goal)<=POINT)out.push(z);return z;}return null;};
 // Preserve the original duration where possible. Retiming projects the
 // observed endpoint error along the actual course, never snaps a position.
 let z=tryAt(d);
 if(!z){for(const factor of [ .98,.95,.90,.80]){z=tryAt(d*factor);if(z)break;}}
 if(z){
  for(let i=0;i<2;i++){const along=distance(z,target)*Math.cos(diff(z.last.hdg,sailingBearing(z,target))*R),dt=along/Math.max(.1,z.last.bsp)*60;const n=tryAt((z.time-p.time)/MIN+dt);if(!n)break;z=n;}
 }
 return out;
}
// Keep the previous tactical topology: one integer command per original
// hold. Small adjustments to bearing and timing are searched jointly, with
// a finite beam to avoid a greedy rounding error accumulating over days.
export async function repairExecutablePlan(seed,opts,{wide=false}={}){
 const base=seed.path,groups=displayedGroups(base);let beam=[{path:[{...base[0]}],score:0,coast:0}],leg=0;
 for(const [index,g] of groups.entries()){
  if(opts.cancel?.())return null;
  if(index%4===0)await new Promise(r=>setTimeout(r,0));
  const goal=opts.targets[leg],d=(g.end.time-g.start.time)/MIN,final=!!g.end.finished;
  if(!goal||g.leg!==leg||d<=0)return null;
  const pool=[];
  for(const state of beam){
   const p=state.path.at(-1),w=opts.wind(p.lat,p.lon,p.time);if(!w)continue;
   for(const c of optionsFor(p,g,base,w,goal,wide,opts.steeringMode==='twa')){
    for(const z of candidateDurations(p,g,c,d,opts,goal,wide)){
     if(final&&goal.type==='gate'&&!exactGate(z,goal))continue;
     const drift=distance(z,g.end),etaErr=(z.time-g.end.time)/H;
     const edge=final&&goal.type==='gate'?Math.min(distance(z,goal.a),distance(z,goal.b)):Infinity;
     const edgePenalty=Math.max(0,.05-edge)*4;
     const adjust=c.mode===g.mode?diff(c.mode==='TWA'?c.signed:c.h,c.mode==='TWA'?base[g.first].signed:base[g.first].hdg):6;
     const baseScore=drift+Math.abs(etaErr)*.7+state.score*.18;
     const score=baseScore+edgePenalty+adjust*.012;
     pool.push({state,z,c,score,baseScore,edgePenalty,adjust});
    }
   }
  }
  if(!pool.length)return null;
  const next=selectRanked(pool,wide?9:5,q=>{
   const coast=nearCoast(q.z,q.state.path.at(-1),opts.land)?1:0;
   q.score=q.baseScore+coast*.28+q.edgePenalty+q.adjust*.012;
   q.coast=q.state.coast+coast;
  },(n,q)=>!(distance(n.z,q.z)<.025&&Math.abs(n.z.time-q.z.time)<3000));
  beam=next.map(q=>({score:q.score,coast:q.coast,path:append(q.state.path,q.z,q.c,leg,final,goal)}));
  if(final)leg++;
 }
 const expected=seed.partial?seed.completedLegs:opts.targets.length;if(leg!==expected)return null;
 for(const state of beam.sort((a,b)=>opts.etaFirst?eta(a)-eta(b)||a.score-b.score:a.score-b.score)){
  const path=state.path;
  if(!opts.etaFirst&&((base[1].bsp>=1&&path[1].bsp<1)||rapidChanges(path)>rapidChanges(base)||steeringMetrics(path).alternating>steeringMetrics(base).alternating||displayedGroups(path).length>groups.length))continue;
  const candidate={...seed,path,iso:[],risk:undefined,completedLegs:leg,remaining:seed.partial?distance(path.at(-1),targetPosition(path.at(-1),opts.targets[leg])):0};
  const a=await auditPrintedSchedule(candidate,opts);
  if(a.checked&&a.maxDriftNM<=.01)return {...candidate,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(candidate)-eta(seed),repaired:true,coastalHolds:state.coast}};
 }
 return null;
}
async function verifyOne(seed,opts){
 const prior=await auditPrintedSchedule(seed,opts),integer=seed.path.slice(1).every(p=>Number.isInteger(p.hdg)&& (p.mode!=='TWA'||Number.isInteger(p.signed)));
 if(prior.checked&&integer&&prior.maxDriftNM<.01)return {...seed,commandAudit:{...prior,adopted:false}};
 if(opts.cancel?.())return {...seed,commandAudit:prior};
 // Try the exact existing commands first, with real crossing times.
 const replay=await replayDisplayedPlan(seed,opts);
 if(replay.candidate&&replay.report.checked&&(opts.etaFirst||((seed.path[1].bsp<1||replay.candidate.path[1].bsp>=1)&&replay.report.rapidChanges<=rapidChanges(seed.path)&&steeringMetrics(replay.candidate.path).alternating<=steeringMetrics(seed.path).alternating))){
  const candidate=replay.candidate,a=await auditPrintedSchedule(candidate,opts);
  if(a.checked&&a.maxDriftNM<.01&&Math.abs(eta(candidate)-eta(seed))<=MIN&&replay.report.maxDriftNM<.1)return {...candidate,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(candidate)-eta(seed),repaired:false}};
 }
 const repaired=await repairExecutablePlan(seed,opts)??await repairExecutablePlan(seed,opts,{wide:true});
 if(repaired)return repaired;
 // Never label an unverified fractional route executable, even when the
 // original geometric track passed all the gates.
 return {...seed,commandAudit:{...prior,checked:false,status:'warning',reason:prior.checked?'Cijeli stupnjevi nisu potvrđeni bez promjene geometrije.':prior.reason,adopted:false,repairAttempted:true}};
}

// Preserve old forecast-ranking provenance; a repair is not itself a new
// Endurance/Adaptive winner. Re-evaluate the adopted geometry in both
// available cycles and report the separately measured execution correction.
async function reportForecasts(result,seed,opts,scenarios){
 if(!result.commandAudit?.adopted||!seed.endurance||result.partial)return result;
 const e=seed.endurance,ref=makeRouteReference(result,opts.targets),rows=[];
 if(ref)for(const s of scenarios||[]){
  const r=await replayPreviousRoute(ref,{...opts,wind:s.wind,maxTime:Math.min(opts.maxTime,s.maxTime??Infinity)});
  rows.push({id:s.id,ok:r.ok,...(r.ok?{eta:r.eta,gateTimes:r.gateTimes}:{reason:r.reason})});
 }
 const before=e.rows?.find(x=>x.id===e.selectedId)?.scenarios??[];
 const comparison=rows.map(r=>({...r,deltaMs:r.ok&&Number.isFinite(before.find(x=>x.id===r.id)?.eta)?r.eta-before.find(x=>x.id===r.id).eta:null}));
 return {...result,endurance:{...e,executionCorrection:{scope:'fixed-geometry-replay-after-command-repair',originalEta:eta(seed),actualEta:eta(result),deltaMs:eta(result)-eta(seed),scenarioComparison:comparison,allScenariosReplayed:comparison.length===e.scenarioIds?.length&&comparison.every(x=>x.ok)}}};
}
export async function verifyAndSelectPlan(seed,opts,{alternatives=[],scenarios=[]}={}){
 const result=await verifyOne(seed,opts);
 if(result.commandAudit.checked)return reportForecasts(result,seed,opts,scenarios);
 if(opts.cancel?.())return result;
 // If the chosen geometry cannot be repaired, prefer an actual executable
 // existing search alternative to an unsafe nominally faster result.
 const eligible=alternatives.filter(r=>r?.path?.length>1&&r!==seed&&!r.partial&&r.path.filter(p=>p.finished).length===opts.targets.length&&distance(r.path[0],seed.path[0])<.00001&&Math.abs(r.path[0].time-seed.path[0].time)<1&&eta(r)<=opts.maxTime+1).sort((a,b)=>eta(a)-eta(b));
 for(const alt of eligible){
  if(opts.cancel?.())return result;
  const r=await verifyOne(alt,opts);
  if(!r.commandAudit.checked)continue;
  const {endurance,shortHorizon,...clean}=r;
  return {...clean,commandAudit:{...r.commandAudit,adopted:true,fallback:true,deltaMs:eta(r)-eta(seed),originalFailure:result.commandAudit.reason}};
 }
 return result;
}

// Final deterministic whole-course refinement. Changes integer commands and
// their clock by seconds, not the integration physics. Never trade ETA for
// extra maneuvers, gate clearance, or invalid previous-forecast replay.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {referenceAvailable} from './reference-classes-71798.js';
import {distance,norm,gateFraction,routeRisk,diff,sailingBearing,targetPosition,R} from './core-71750.js';
import {galapagosSide,whaleCourseTargets} from './whale-north-gate-71813.js';
import {longHoldScope,crossesRemovedGate} from './whale-long-hold-71840.js';

const M=60000,eta=r=>r.path.at(-1).time, key=a=>a.mode==='TWA'?'T'+a.signed:'H'+a.h;
const isWhale=o=>o.boat?.name==='Xmas Whale';
const planOf=r=>displayedGroups(r.path).map(g=>({mode:g.mode,h:r.path[g.first].hdg,signed:r.path[g.first].signed,mins:(g.end.time-g.start.time)/M,leg:g.leg,final:!!g.end.finished}));
export const microSignature=r=>r?.path?.length>1?[r.path[0].lat,r.path[0].lon,r.path[0].time,...displayedGroups(r.path).map(g=>g.leg+':'+g.key+':'+g.end.time)].join('|'):'';
export const microAlreadyChecked=r=>r?.microTactics?.signature===microSignature(r)&&r?.microTactics?.selectedEta===r.path.at(-1).time;
function angle(a,n){if(a.mode==='HDG')return {...a,h:norm(a.h+n)};const s=a.signed+n;return Math.sign(s)===Math.sign(a.signed)&&Math.abs(s)<=180?{...a,signed:s}:null;}
function merge(plan){const out=[];for(const x of plan){const a=out.at(-1);if(a&&!a.final&&a.leg===x.leg&&key(a)===key(x)){a.mins+=x.mins;a.final=x.final;}else out.push({...x});}return out;}
export function microEligible(base,o){
 if(!base?.commandAudit?.checked||base.partial||!base.path?.length||base.path.length<2||o.cancel?.()||o.tacticalOptimizer===false||!referenceAvailable(o.boat)||!o.wind||o.avoid&&!o.land||!Number.isFinite(o.maxTime)||!o.targets?.length||o.targets.some(g=>g.type!=='gate')||base.path.filter(p=>p.finished).length!==o.targets.length)return false;
 const gs=displayedGroups(base.path);
 if(!gs.length||gs.length>100||gs.some(g=>!Number.isFinite(g.end.time-g.start.time)||g.end.time<=g.start.time))return false;
 if((isWhale(o)||o.steeringMode==='twa')&&gs.some(g=>g.mode!=='TWA')||['heading','hdg'].includes(o.steeringMode)&&gs.some(g=>g.mode!=='HDG'))return false;
 // The north-gate solver has a separate gate/continuation objective. Do not
 // overwrite its chosen lane or a separately pinned first crossing.
 if(isWhale(o)&&(o.whaleFollow||o.targets.length!==1||o.targets[0].role!=='finish'||galapagosSide(o.targets[0])))return false;
 return ['auto','twa','heading','hdg'].includes(o.steeringMode);
}
export function microGateMargins(base,o){
 const marks=base.path.filter(x=>x.finished);
 return o.targets.map((g,i)=>{const width=distance(g.a,g.b),p=marks[i],prior=Math.min(distance(p,g.a),distance(p,g.b));return Math.max(Math.min(.02,width*.05),Math.min(isWhale(o)?.35:.25,width*.08,prior));});
}
async function previousGuard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const ref=makeRouteReference(base,o.targets),old=[];if(!ref)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},r=await replayPreviousRoute(ref,q);if(!r?.ok)return null;old.push({q,eta:r.eta});}
 return async r=>{const ref=makeRouteReference(r,o.targets);if(!ref)return false;for(const p of old){const t=await replayPreviousRoute(ref,p.q);if(!t?.ok||t.eta>p.eta+1)return false;}return true;};
}
function shifted(plan,i,sec){
 const a=plan[i],b=plan[i+1],d=sec/60;
 if(a.final||!b||a.leg!==b.leg||a.mins+d<.25||(!b.final&&b.mins-d<.25))return null;
 return plan.map((x,j)=>j===i?{...x,mins:x.mins+d}:j===i+1?{...x,mins:Math.max(.25,x.mins-d)}:x);
}
function clockShift(plan,i,sec){const a=plan[i],n=a.mins+sec/60;return !a.final&&n>=.25?plan.map((x,j)=>j===i?{...x,mins:n}:x):null;}
function turned(plan,i,d){const a=angle(plan[i],d);return a?plan.map((x,j)=>j===i?a:x):null;}
export async function refineMicroTactics(base,options,{scenarios=[],progress=()=>{},maxTrials=520}={}){
 if(!microEligible(base,options)||microAlreadyChecked(base))return base;
 const begun=performance.now(),o=isWhale(options)?{...options,targets:whaleCourseTargets(options.targets,options.boat)}:options,oldEta=eta(base),origin=base.path[0],marks=base.path.filter(x=>x.finished),margins=microGateMargins(base,o),maxGroups=planOf(base).length;
 const guard=await previousGuard(base,o,scenarios);if(!guard||o.cancel?.())return base;
 const {run:integral,stats}=createIntegralCache(o.wind,o.boat,o.avoid?o.land:null,o.targets);
 const report={status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,tests:0,valid:0,verified:0,maxTrials,minimumGateMargins:margins,changes:[],seconds:[5,15,30,60,120],groups:maxGroups};
 const cap=Math.min(o.maxTime,oldEta+20*M),seen=new Set();
 const okMargin=(p,i)=>{const g=o.targets[i];return Math.min(distance(p,g.a),distance(p,g.b))+1e-8>=margins[i];};
 function sail(orders,trace=false,fixed=null){
  let p={...origin},path=trace?[p]:null,leg=0,total=0,commands=0,executed=[];
  for(const a of orders){
   if(o.cancel?.()||a.leg!==leg||!Number.isFinite(a.mins)||a.mins<=0||p.time>=cap)return null;
   const w=o.wind(p.lat,p.lon,p.time),goal=o.targets[leg];if(!w||!goal)return null;
   const make=b=>b.mode==='TWA'?{mode:'TWA',signed:b.signed,h:p.mode==='TWA'&&p.signed===b.signed?p.actualHdg:norm(Math.round(w.twd-b.signed))}:{mode:'HDG',h:b.h};
   const min=Math.min((cap-p.time)/M,a.mins+(a.final?90:0));
   let chosen=fixed?.[commands]??a,c=make(chosen),z=integral(p,c,min,goal,trace);
   // Only if a command misses the gate or clearance: repair at a nearby
   // whole-degree angle. Intermediate gate repair stays within 0.25 NM
   // of the incumbent crossing; the final gate can use its full safe width.
   if(!fixed&&a.final&&(!z?.finish||!okMargin(z,leg))){
    let best=null;
    for(const delta of [-1,1,-2,2,-3,3]){
     const b=angle(a,delta);if(!b)continue;const cc=make(b),r=integral(p,cc,min,goal,false);
     if(r?.finish&&okMargin(r,leg)&&(leg===o.targets.length-1||distance(r,marks[leg])<=.25)&&(!best||r.time<best.r.time))best={r,b,cc};
    }
    if(!best)return null;chosen=best.b;c=best.cc;z=trace?integral(p,c,min,goal,true):best.r;
   }
   if(!z?.last||!!z.finish!==a.final||a.final&&!okMargin(z,leg))return null;
   executed.push(chosen);commands++;
   if(trace)for(const [i,n] of z.samples.entries()){
    const done=z.finish&&i===z.samples.length-1,last=path.at(-1);path.push({...n,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,commands,lastTurn:p.time,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,goal)))*R)});
   }
   total+=z.nm;p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg};if(z.finish)leg++;
  }
  return leg===marks.length?{time:p.time,path,orders:executed}:null;
 }
 function trial(plan,desc,ranked,limit=maxTrials){
  if(!plan||report.tests>=limit||o.cancel?.())return;plan=merge(plan);
  if(plan.length>maxGroups)return;
  const k=plan.map(a=>[a.leg,key(a),a.mins,a.final].join(':')).join('|');if(seen.has(k))return;seen.add(k);report.tests++;
  const r=sail(plan);if(!r)return;report.valid++;ranked.push({...r,plan,desc});
 }
 const pause=async()=>{progress({phase:'micro-tactics',tested:report.tests,total:maxTrials});await new Promise(r=>setTimeout(r,0));};
 let incumbent=base,plan=planOf(base);
 // At least the nearest +/-1 degree and +/-15 s proposals on each group;
 // deterministic round-robin rather than burning the budget at one gate.
 for(let pass=0;pass<2&&report.tests<maxTrials;pass++){
  const ranked=[],quota=pass===0?Math.floor(maxTrials*.75):maxTrials;
  const priority=plan.map((a,i)=>({i,score:(a.final?4:0)+(i===0?5:0)+(plan[i+1]?.final?3:0)})).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.i);
  const variants=[['a',-1],['a',1],['t',-15],['t',15],['c',-15],['c',15],['t',-60],['t',60],['c',-60],['c',60],['t',-30],['t',30],['t',-5],['t',5],['c',-5],['c',5],['t',-120],['t',120],['a',-2],['a',2]];
  const limit=Math.min(quota,report.tests+Math.floor((quota-report.tests)*.76));
  for(const [type,step] of variants){
   for(const i of priority){
    if(report.tests>=limit||o.cancel?.())break;
    trial(type==='a'?turned(plan,i,step):type==='c'?clockShift(plan,i,step):shifted(plan,i,step),{group:i,type,step},ranked,limit);
    if(report.tests%16===0)await pause();
   }
   if(report.tests>=limit||o.cancel?.())break;
  }
  // Joint time/angle moves matter even when neither isolated move wins.
  ranked.sort((a,b)=>a.time-b.time);const sources=[],indices=new Set();
  for(const x of ranked){if(indices.has(x.desc.group))continue;indices.add(x.desc.group);sources.push(x);if(sources.length>=8)break;}
  for(const [type,d] of [['t',-5],['t',5],['c',-5],['c',5],['a',-1],['a',1],['t',-30],['t',30],['c',-30],['c',30],['t',-120],['t',120]]){
   for(const x of sources){
    if(report.tests>=quota||o.cancel?.())break;
    const i=x.desc.group;if(x.plan.length!==plan.length)continue;
    trial(type==='t'?shifted(x.plan,i,d):type==='c'?clockShift(x.plan,i,d):turned(x.plan,i,d),{group:i,type:'joint',step:d,previous:x.desc},ranked,quota);
    // Opposite adjustment on the next heading, for a lateral compensation.
    if(type==='a'&&i+1<x.plan.length&&x.plan[i].leg===x.plan[i+1].leg)trial(turned(x.plan,i+1,-d),{group:i+1,type:'joint-angle',step:-d,previous:x.desc},ranked,quota);
    if(report.tests%16===0)await pause();
   }
   if(report.tests>=quota||o.cancel?.())break;
  }
  if(o.cancel?.())return base;
  ranked.sort((a,b)=>a.time-b.time||a.plan.length-b.plan.length);
  let adopted=false;
  for(const x of ranked.filter(r=>r.time<eta(incumbent)-1).slice(0,20)){
   const r=sail(x.plan,true,x.orders);if(!r?.path||r.time>=eta(incumbent)-1||displayedGroups(r.path).length>maxGroups)continue;
   if(isWhale(o)&&longHoldScope(o)&&!crossesRemovedGate(r.path,o))continue;
   const candidate={...incumbent,path:r.path,iso:[],partial:false,completedLegs:marks.length,remaining:0};
   const audit=await verifyFinal(candidate,o);
   if(!audit.checked||!await guard(candidate))continue;
   if(o.cancel?.())return base;
   incumbent={...candidate,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:r.time-oldEta}};
   delete incumbent.stability;delete incumbent.precision;
   // Refresh the actual executed clocks after any gate/heading repair.
   plan=planOf(incumbent);report.verified++;report.changes.push({...x.desc,eta:r.time});adopted=true;break;
  }
  if(!adopted)break;
  await pause();
 }
 if(o.cancel?.())return base;
 report.status=incumbent===base?'retained':'adopted';report.selectedEta=eta(incumbent);report.savedMs=oldEta-eta(incumbent);report.signature=microSignature(incumbent);report.elapsedMs=Math.round(performance.now()-begun);report.cacheHits=stats.hits;report.cacheMisses=stats.misses;
 if(isWhale(o)&&incumbent!==base)incumbent={...incumbent,whalePureTwa:{...incumbent.whalePureTwa,eta:eta(incumbent),groups:displayedGroups(incumbent.path).length,hdg:0,status:'verified'}};
 return {...incumbent,microTactics:report};
}
export async function safeMicroTactics(base,o,c={}){
 try{return await refineMicroTactics(base,o,c);}catch(e){return o.cancel?.()?base:{...base,microTactics:{status:'retained-error',reason:String(e?.message??e),baselineEta:base?.path?.at(-1)?.time,selectedEta:base?.path?.at(-1)?.time,signature:microSignature(base),savedMs:0}};}
}

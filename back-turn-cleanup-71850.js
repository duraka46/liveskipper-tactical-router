// 7.18.50: strictly ETA-nonregressing cleanup of short backward commands.
// Independent final-stage challenger; primary search, physics and forecast stay unchanged.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {microEligible,microGateMargins,microSignature} from './micro-tactics-71849.js';
import {distance,norm,gateFraction,routeRisk,diff,sailingBearing,targetPosition,R,integrateCommand} from './core-71750.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
import {longHoldScope,crossesRemovedGate} from './whale-long-hold-71840.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
const key=x=>x.mode==='TWA'?'T'+x.signed:'H'+x.h;
const orders=r=>displayedGroups(r.path).map(g=>({mode:g.mode,h:r.path[g.first].hdg,signed:r.path[g.first].signed,end:g.end.time,leg:g.leg,final:!!g.end.finished}));
const isWhale=o=>o.boat?.name==='Xmas Whale';
// Production policy: no ETA sacrifice, regardless of race duration.
export function toleranceMs(){return 0;}
export function backwardGroups(base,o){
 if(!base?.path?.length||!o.targets?.length)return [];
 const gs=displayedGroups(base.path),out=[];
 for(let i=0;i<gs.length-1;i++){
  const g=gs[i],next=gs[i+1],goal=o.targets[g.leg],mins=(g.end.time-g.start.time)/M;
  if(!goal||g.end.finished||g.leg!==next.leg||mins<.5||mins>30)continue;
  const startDist=distance(g.start,targetPosition(g.start,goal)),endDist=distance(g.end,targetPosition(g.end,goal)),back=endDist-startDist,travel=(g.end.total??0)-(g.start.total??0);
  if(back>=.06&&back/Math.max(.05,travel)>=.15&&back/(mins/60)>=.3)out.push({i,mins,back,mode:g.mode,key:g.key,start:g.start.time,end:g.end.time,leg:g.leg});
 }
 return out;
}
function merge(plan){const a=[];for(const x of plan){const p=a.at(-1);if(p&&!p.final&&p.leg===x.leg&&key(p)===key(x)){p.end=x.end;p.final=x.final;}else a.push({...x});}return a;}
function rotate(a,delta){if(a.mode==='HDG')return {...a,h:norm(a.h+delta)};const s=a.signed+delta;return Math.abs(s)<=180&&Math.sign(s)===Math.sign(a.signed)?{...a,signed:s}:null;}
async function guard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const ref=makeRouteReference(base,o.targets),old=[];if(!ref)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},z=await replayPreviousRoute(ref,q);if(!z?.ok)return null;old.push({q,eta:z.eta});}
 return async r=>{const ref=makeRouteReference(r,o.targets);if(!ref)return false;for(const p of old){const t=await replayPreviousRoute(ref,p.q);if(!t?.ok||t.eta>p.eta+1)return false;}return true;};
}
export function etaWithin(baseEta,testEta,tolerance){return Number.isFinite(testEta)&&testEta<=baseEta+tolerance;}
export async function simplifyBackTurns(base,options,{scenarios=[],progress=()=>{},maxTrials=360}={}){
 maxTrials=Math.max(0,Math.min(360,Number.isFinite(maxTrials)?Math.floor(maxTrials):360));
 if(base?.backTurnCleanup?.signature===microSignature(base)&&base.backTurnCleanup.forecastRunKey===options.forecastRunKey)return base;
 const begun=performance.now(),report={status:'retained',tests:0,valid:0,verified:0,originalETA:eta(base),selectedETA:eta(base),removed:0,toleranceMs:0};
 const done=(r=base)=>({...r,backTurnCleanup:{...report,signature:microSignature(r),forecastRunKey:options.forecastRunKey,elapsedMs:Math.round(performance.now()-begun)}});
 if(!microEligible(base,options)||options.whaleFollow)return base;
 // Keep the entire original incumbent, including its exact ETA. An
 // alternative within tolerance must be explicitly classified as simplified.
 const o=isWhale(options)?{...options,targets:whaleCourseTargets(options.targets,options.boat)}:options;
 const hazards=backwardGroups(base,o);report.detected=hazards;
 if(!hazards.length)return done();
 // A stale or corrupted saved audit must not authorize geometry changes.
 const baseAudit=await verifyFinal(base,o);if(!baseAudit.checked||o.cancel?.())return done();
 const previous=await guard(base,o,scenarios);if(!previous||o.cancel?.())return done();
 const old=orders(base),marks=base.path.filter(p=>p.finished),margins=microGateMargins(base,o),origin=base.path[0],maxGroups=old.length,limit=Math.min(o.maxTime,eta(base)+30*M);
 const {run:integral,stats}=createIntegralCache(o.wind,o.boat,o.avoid?o.land:null,o.targets);
 const seen=new Set(),ranked=[],accepted=[];
 function sail(a,trace=false){
  let p={...origin},path=trace?[p]:null,leg=0,total=0,crossings=[];
  for(const x of a){
   if(o.cancel?.()||x.leg!==leg||!Number.isFinite(x.end)||p.time>=limit)return null;
   const w=o.wind(p.lat,p.lon,p.time),goal=o.targets[leg];if(!w||!goal||x.mode==='TWA'&&(!Number.isInteger(x.signed)||Math.abs(x.signed)>180)||x.mode==='HDG'&&!Number.isInteger(x.h))return null;
   const c=x.mode==='TWA'?{mode:'TWA',signed:x.signed,h:p.mode==='TWA'&&p.signed===x.signed?p.actualHdg:norm(Math.round(w.twd-x.signed))}:{mode:'HDG',h:x.h};
   const end=x.final?(leg===marks.length-1?limit:Math.min(limit,marks[leg].time+report.toleranceMs)):x.end,mins=(Math.min(limit,end)-p.time)/M;
   if(mins<=0)return null;
   const z=integral(p,c,mins,goal,trace);if(!z?.last||!!z.finish!==x.final)return null;
   if(z.finish){
    if(Math.min(distance(z,goal.a),distance(z,goal.b))+1e-8<margins[leg])return null;
    // Do not change the intermediate gate position deliberately or trade
    // a slower gate for a faster finish in this cleanup stage.
    if(leg<marks.length-1&&(z.time>marks[leg].time+report.toleranceMs||distance(z,marks[leg])>.25))return null;
    crossings.push({lat:z.lat,lon:z.lon,time:z.time});
   }
   if(trace)for(const [i,n] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1,last=path.at(-1);path.push({...n,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,goal)))*R)});}
   total+=z.nm;p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg};if(z.finish)leg++;
  }
  return leg===marks.length?{time:p.time,path,a,crossings}:null;
 }
 function tryPlan(a,description){
  if(!a||report.tests>=maxTrials||o.cancel?.())return null;
  a=merge(a);if(a.length>maxGroups||a.some((x,i)=>i>0&&x.end<=a[i-1].end))return null;
  const k=a.map(x=>[x.leg,key(x),x.end,x.final].join(':')).join('|');if(seen.has(k))return null;seen.add(k);report.tests++;
  const r=sail(a);if(!r)return null;report.valid++;const z={...r,description};ranked.push(z);return z;
 }
 const pause=async()=>{progress({phase:'back-turn-cleanup',tested:report.tests,total:maxTrials});await new Promise(r=>setTimeout(r,0));};
 const seeds=[];
 // At most two suspect turns, not a global pruning rule.
 for(const h of hazards.slice().sort((a,b)=>a.i-b.i).slice(0,2)){
  const i=h.i;
  // Drop the short negative maneuver and let the following command begin
  // earlier. Or extend the previous command into it, if same leg.
  const forward=old.filter((_,j)=>j!==i).map(x=>({...x}));seeds.push({a:forward,idx:i,id:'next@'+i});
  if(i>0&&old[i-1].leg===old[i].leg&&!old[i-1].final){const back=old.filter((_,j)=>j!==i).map(x=>({...x}));back[i-1].end=old[i].end;seeds.push({a:back,idx:Math.max(0,i-1),id:'previous@'+i});}
 }
 // Preserve no-new-turn geometry. First run the direct simplifications.
 for(const s of seeds)tryPlan(s.a,s.id);
 await pause();if(o.cancel?.())return base;
 // Re-optimize two following turn clocks, progressively finer. Test full
 // route; final angle/time repair is independent of the opening geometry.
 for(const seed of seeds){
  const aa=merge(seed.a),idx=Math.min(seed.idx,aa.length-1);
  for(const da of [-30,-15,-5,-2,0,2,5,15,30])for(const db of [-30,-15,-5,0,5,15,30]){
   if(report.tests>=Math.floor(maxTrials*.55))break;
   const a=aa.map(x=>({...x}));if(a[idx]&&!a[idx].final)a[idx].end+=da*M;if(a[idx+1]&&!a[idx+1].final&&a[idx+1].leg===a[idx].leg)a[idx+1].end+=db*M;
   tryPlan(a,seed.id+' clock '+da+'/'+db);if(report.tests%16===0)await pause();
  }
 }
 // Also challenge final angle and last turns from promising clocks.
 // Include original seeds even when they missed the finish.
 ranked.sort((a,b)=>a.time-b.time);const finalists=[...ranked.slice(0,5).map(x=>({a:x.a,id:x.description})),...seeds];
 for(const row of finalists){
  const a=merge(row.a);
  for(let i=Math.max(0,a.length-4);i<a.length;i++){
   for(const d of [-3,-2,-1,1,2,3]){const x=rotate(a[i],d);if(!x)continue;const b=a.map(z=>({...z}));b[i]=x;tryPlan(b,row.id+' angle '+i+' '+d);}
   if(!a[i].final)for(const d of [-10,-5,-2,-.5,.5,2,5,10]){const b=a.map(z=>({...z}));b[i].end+=d*M;tryPlan(b,row.id+' time '+i+' '+d);}
   if(report.tests%12===0)await pause();
   if(report.tests>=maxTrials||o.cancel?.())break;
  }
  if(report.tests>=maxTrials||o.cancel?.())break;
 }
 // Fastest audited candidate among those that actually reduce negative
 // maneuver count. No threshold applied before search.
 ranked.sort((a,b)=>a.time-b.time||a.a.length-b.a.length);
 for(const x of ranked){
  if(o.cancel?.())return base;
  if(!etaWithin(eta(base),x.time,report.toleranceMs))break;
  if(accepted.length>=6)break;
  const z=sail(x.a,true);if(!z?.path||!etaWithin(eta(base),z.time,report.toleranceMs))continue;
  const r={...base,path:z.path,iso:[],partial:false,completedLegs:marks.length,remaining:0};
  const removed=hazards.length-backwardGroups(r,o).length;
  if(removed<=0||displayedGroups(r.path).length>=maxGroups)continue;
  if(isWhale(o)&&longHoldScope(o)&&!crossesRemovedGate(r.path,o))continue;
  const audit=await verifyFinal(r,o);if(!audit.checked||!await previous(r))continue;
  report.verified++;accepted.push({r,audit,removed,description:x.description});break;
 }
 report.cache={...stats};report.bestUnverifiedEta=ranked[0]?.time??null;
 if(o.cancel?.())return base;
 if(!accepted.length)return done();
 const {r,audit,removed,description}=accepted[0];report.status='simplified';report.selectedETA=eta(r);report.removed=removed;report.description=description;report.deltaMs=eta(r)-eta(base);report.groupsBefore=maxGroups;report.groupsAfter=displayedGroups(r.path).length;
 const out={...r,iso:[],risk:routeRisk(r.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,scheduleVerified:true,adopted:true,deltaMs:report.deltaMs},backTurnOriginalETA:eta(base)};
 // Do not let stale optimization metadata masquerade as an audit of this
 // geometry. The original verified fastest route stays separate in caller.
 delete out.stability;delete out.precision;
 // Preserve the actual earlier micro stage as provenance, and associate
 // its aggregate selected ETA with this independently re-audited route.
 if(base.microTactics){const m=base.microTactics;out.microTactics={...m,preCleanupEta:eta(base),selectedEta:eta(r),signature:microSignature(r),savedMs:Number.isFinite(m.baselineEta)?m.baselineEta-eta(r):eta(base)-eta(r),status:'adopted',postCleanup:true};}
 if(isWhale(o))out.whalePureTwa={...out.whalePureTwa,eta:eta(r),groups:report.groupsAfter,hdg:0,status:'verified'};
 return done(out);
}

export function backTurnAlreadyChecked(r){return !!r?.backTurnCleanup&&r.backTurnCleanup.signature===microSignature(r)&&r.backTurnCleanup.selectedETA===eta(r);}
export async function safeBackTurns(base,o,c={}){
 try{return await simplifyBackTurns(base,o,c);}
 catch(e){return base;}
}

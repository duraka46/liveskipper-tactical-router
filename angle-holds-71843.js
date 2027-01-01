// Bounded deterministic same-mode course compression. The original, audited
// incumbent is never discarded for a slower or invalid schedule. No change to
// the beam search, polar, wind, coastal geometry or explicit steering mode.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {distance,norm,lonNorm,gateFraction,routeRisk,diff,sailingBearing,targetPosition,R} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time;
const key=a=>a.mode==='TWA'?`T${a.signed}`:`H${a.h}`;
const angle=a=>a.mode==='TWA'?a.signed:a.h;
const withAngle=(a,h)=>a.mode==='TWA'?{...a,signed:Math.round(h)}:{...a,h:norm(Math.round(h))};
const angleDiff=(a,b)=>a.mode==='TWA'?angle(a)-angle(b):lonNorm(angle(a)-angle(b));
function compact(p){const a=[];for(const x of p){const prev=a.at(-1);if(prev&&prev.leg===x.leg&&!prev.final&&key(prev)===key(x)){prev.mins+=x.mins;prev.final=x.final;}else a.push({...x});}return a;}
export function angleWindows(plan){
 const windows=[];
 for(let i=0;i<plan.length-1;i++){
  const a=plan[i];if(a.final)continue;
  let minutes=a.mins,values=[0];
  for(let j=i+1;j<Math.min(plan.length,i+5);j++){
   const b=plan[j];if(b.final||b.leg!==a.leg||b.mode!==a.mode)break;
   if(a.mode==='TWA'&&Math.sign(a.signed)!==Math.sign(b.signed))break;
   values.push(angleDiff(b,a));minutes+=b.mins;
   const spread=Math.max(...values)-Math.min(...values);if(spread>8||minutes>240)break;
   if(spread<.01||minutes<10)continue;
   const center=angle(a)+plan.slice(i,j+1).reduce((s,x)=>s+angleDiff(x,a)*x.mins,0)/minutes;
   // Prefer long coherent windows with several eliminated orders; interleave
   // different starts, including later legs, instead of exhaustively searching one.
   windows.push({i,j,minutes,center,min:angle(a)+Math.min(...values),max:angle(a)+Math.max(...values),gain:j-i,spread});
  }
 }
 return windows.sort((a,b)=>b.gain-a.gain||a.i-b.i||a.minutes-b.minutes);
}
async function scenarioGuard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const ref=makeRouteReference(base,o.targets),old=[];if(!ref)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},r=await replayPreviousRoute(ref,q);if(!r?.ok)return null;old.push({q,eta:r.eta});}
 return async candidate=>{const ref=makeRouteReference(candidate,o.targets);if(!ref)return false;for(const x of old){const r=await replayPreviousRoute(ref,x.q);if(!r?.ok||r.eta>x.eta+1)return false;}return true;};
}
export async function simplifyAngleHolds(base,o,{scenarios=[],progress=()=>{},maxAngleTrials=420}={}){
 if(!base?.commandAudit?.checked||base.partial||o.boat?.name==='Xmas Whale'||o.tacticalOptimizer===false||o.cancel?.()||!o.targets?.length||o.targets.some(g=>g.type!=='gate')||o.avoid&&!o.land)return base;
 if(!['auto','heading','twa'].includes(o.steeringMode))return base;
 const groups=displayedGroups(base.path),marks=base.path.filter(p=>p.finished);
 if(groups.length>100||marks.length!==o.targets.length)return base;
 if(o.steeringMode==='heading'&&groups.some(g=>g.mode==='TWA')||o.steeringMode==='twa'&&groups.some(g=>g.mode!=='TWA'))return base;
 let plan=groups.map(g=>({mode:g.mode,h:Math.round(base.path[g.first].hdg),signed:g.mode==='TWA'?Math.round(base.path[g.first].signed):undefined,mins:(g.end.time-g.start.time)/M,leg:g.leg,final:!!g.end.finished}));
 if(!angleWindows(plan).length)return base;
 const guard=await scenarioGuard(base,o,scenarios);if(!guard)return base;
 const begun=performance.now(),widths=o.targets.map(g=>distance(g.a,g.b));if(widths.some(w=>w<=0))return base;
 const margins=gateMarginRequirements(base,o),{run:integral,stats}=createIntegralCache(o.wind,o.boat,o.avoid?o.land:null,o.targets);
 const report={status:'retained',before:groups.length,after:groups.length,tested:0,valid:0,verified:0,baselineEta:eta(base),selectedEta:eta(base),savedMs:0};
 const seen=new Set(), signature=p=>p.map(x=>`${x.leg}:${key(x)}:${x.mins}:${x.final}`).join('|');
 function replay(orders,trace=false){
  let p={...base.path[0]},path=trace?[p]:null,leg=0,total=0,commands=0;
  for(const a of orders){
   if(o.cancel?.()||a.leg!==leg||!Number.isFinite(a.mins)||a.mins<=.001)return null;
   const w=o.wind(p.lat,p.lon,p.time),goal=o.targets[leg];if(!w||!goal)return null;
   const c=a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:norm(Math.round(w.twd-a.signed))}:{mode:'HDG',h:a.h};
   const cap=(Math.min(o.maxTime,eta(base)+120*M)-p.time)/M;
   if(cap<=0||!a.final&&a.mins>cap+1e-8)return null;
   const z=integral(p,c,Math.min(cap,a.mins+(a.final?120:0)),goal,trace);
   if(!z?.last||!!z.finish!==a.final)return null;
   if(a.final){const f=gateFraction(z,goal);if(Math.min(f,1-f)*widths[leg]+1e-8<margins[leg])return null;}
   commands++;
   if(trace)for(const [i,n] of z.samples.entries()){
    const done=z.finish&&i===z.samples.length-1,last=path.at(-1);
    path.push({...n,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,commands,lastTurn:p.time,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,goal)))*R)});
   }
   total+=z.nm;p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg};if(z.finish)leg++;
  }
  if(leg!==o.targets.length)return null;
  return {eta:p.time,path,plan:orders};
 }
 function trial(p,current,incumbent,ranked){
  if(report.tested>=maxAngleTrials||o.cancel?.())return;
  p=compact(p);if(p.length>=current.length)return;
  const k=signature(p);if(seen.has(k))return;seen.add(k);report.tested++;
  const r=replay(p);if(!r)return;report.valid++;
  if(r.eta<=eta(incumbent))ranked.push(r);
 }
 let incumbent=base;
 // A first sweep samples compromise + timing from every eligible neighborhood.
 // A second sweep explores a small compensation in the following same-mode
 // holds, and only then another pass uses the verified winner as its input.
 for(let pass=0;pass<3&&report.tested<maxAngleTrials;pass++){
  const windows=angleWindows(plan),ranked=[];if(!windows.length)break;
  const quota=Math.min(maxAngleTrials,report.tested+(pass===0?Math.ceil(maxAngleTrials*.78):Math.ceil(maxAngleTrials*.16)));
  const selected=windows.slice(0,20);
  const proposals=selected.map(v=>{
   const a=plan[v.i],next=plan[v.j+1],shiftable=next&&!next.final&&next.leg===a.leg&&next.mode===a.mode&&Math.abs(angleDiff(next,a))<=10;
   const mean=Math.round(v.center),angles=[...new Set([mean,Math.floor(v.center),Math.ceil(v.center),mean-1,mean+1,Math.round(v.min),Math.round(v.max)])];
   const rows=[];
   // Center candidate and exact +/- 1,2 minute turn-time compensation first.
   for(const dt of [0,2,-2,1,-1,3,-3,5,-5,10,-10])for(const h of angles){
    if(dt&&(!shiftable||next.mins-dt<2||v.minutes+dt<5))continue;
    if(a.mode==='TWA'&&(Math.sign(h)!==Math.sign(a.signed)||Math.abs(h)>179))continue;
    const merge={...withAngle(a,h),mins:v.minutes+dt};
    const p=[...plan.slice(0,v.i),merge,...plan.slice(v.j+1).map((x,i)=>i===0&&dt?{...x,mins:x.mins-dt}:x)];
    rows.push({p,v,h,dt});
   }
   return rows;
  });
  // Deterministic round-robin across windows, with small prefix priority.
  const budget1=Math.min(quota,report.tested+Math.floor((quota-report.tested)*.78));
  for(let k=0;k<Math.max(...proposals.map(p=>p.length));k++){
   for(const rows of proposals){if(report.tested>=budget1||o.cancel?.())break;const x=rows[k];if(x)trial(x.p,plan,incumbent,ranked);}
   if(k%3===0){progress({phase:'angle-holds',tested:report.tested,total:maxAngleTrials});await new Promise(r=>setTimeout(r,0));}
   if(report.tested>=budget1||o.cancel?.())break;
  }
  // Always explore the most promising early windows around the weighted mean
  // with a finer timing offset (including the Friday Race 158°/72 min case).
  for(const v of selected.slice(0,7)){
   const a=plan[v.i],next=plan[v.j+1];if(!next||next.final||next.leg!==a.leg||next.mode!==a.mode||Math.abs(angleDiff(next,a))>10)continue;
   for(const dt of [0,2,-2,1,-1,3,-3,4,-4,5,-5]){
    if(report.tested>=quota||o.cancel?.())break;
    if(next.mins-dt<2)continue;
    const p=[...plan.slice(0,v.i),{...withAngle(a,Math.round(v.center)),mins:v.minutes+dt},{...next,mins:next.mins-dt},...plan.slice(v.j+2)];
    trial(p,plan,incumbent,ranked);
    for(let j=v.i+1;j<Math.min(p.length,v.i+5);j++){
     const x=p[j];if(x.final||x.leg!==a.leg||x.mode!==a.mode||Math.abs(angleDiff(x,a))>10)break;
     for(const delta of [-1,1]){if(report.tested>=quota||o.cancel?.())break;const h=angle(x)+delta;if(x.mode==='TWA'&&(Math.sign(h)!==Math.sign(x.signed)||Math.abs(h)>179))continue;trial(p.map((y,i)=>i===j?withAngle(y,h):y),plan,incumbent,ranked);}
    }
   }
   if(report.tested>=quota||o.cancel?.())break;
  }
  if(o.cancel?.())return base;
  ranked.sort((a,b)=>a.eta-b.eta||a.plan.length-b.plan.length);
  let accepted=false;
  for(const x of ranked.slice(0,12)){
   const z=replay(x.plan,true);if(!z?.path||z.eta>eta(incumbent)||displayedGroups(z.path).length>=displayedGroups(incumbent.path).length)continue;
   const candidate={...incumbent,path:z.path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
   const audit=await verifyFinal(candidate,o);if(!audit.checked||!await guard(candidate))continue;
   if(o.cancel?.())return base;
   report.verified++;incumbent={...candidate,risk:routeRisk(z.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-eta(base)}};plan=x.plan;accepted=true;break;
  }
  if(!accepted)break;
 }
 if(o.cancel?.())return base;
 report.status=incumbent===base?'retained':'adopted';report.after=displayedGroups(incumbent.path).length;report.selectedEta=eta(incumbent);report.savedMs=eta(base)-eta(incumbent);report.elapsedMs=Math.round(performance.now()-begun);report.cacheHits=stats.hits;
 return {...incumbent,angleHolds:report};
}

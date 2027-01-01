// Bounded cross-mode hold compression with downstream gate-clock repair.
// Independent challenger: retain the audited incumbent unless the entire
// executable route is at least as fast, with no reduction of the established minimum gate clearance.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {angleWindows} from './angle-holds-71843.js';
import {microEligible,microSignature,microGateMargins} from './micro-tactics-71849.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {distance,norm,routeRisk,diff,sailingBearing,targetPosition,R} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time;
const angle=a=>a.mode==='TWA'?a.signed:a.h;
const withAngle=(a,h)=>a.mode==='TWA'?(Math.sign(h)===Math.sign(a.signed)&&Math.abs(h)<=180?{...a,signed:h}:null):{...a,h:norm(h)};
const planOf=r=>displayedGroups(r.path).map(g=>({mode:g.mode,h:r.path[g.first].hdg,signed:r.path[g.first].signed,mins:(g.end.time-g.start.time)/M,leg:g.leg,final:!!g.end.finished}));
const signature=p=>p.map(a=>[a.mode,angle(a),a.mins,a.leg,a.final].join(':')).join('|');
export const mixedEligible=(r,o)=>o.boat?.name!=='Xmas Whale'&&o.steeringMode==='auto'&&microEligible(r,o)&&mixedWindows(planOf(r)).length>0;
export const mixedAlreadyChecked=(r,o)=>!mixedEligible(r,o)||r?.mixedHolds?.revision===71853&&r.mixedHolds.signature===microSignature(r);
export function mixedWindows(p){return angleWindows(p).filter(v=>{const a=p[v.i],n=p[v.j+1];return n&&n.leg===a.leg&&n.mode!==a.mode;}).sort((a,b)=>a.i-b.i||b.gain-a.gain||a.j-b.j);}
async function historicalGuard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const old=makeRouteReference(base,o.targets),checks=[];if(!old)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},r=await replayPreviousRoute(old,q);if(!r?.ok)return null;checks.push({q,eta:r.eta});}
 return async candidate=>{const ref=makeRouteReference(candidate,o.targets);if(!ref)return false;for(const x of checks){const r=await replayPreviousRoute(ref,x.q);if(!r?.ok||r.eta>x.eta+1)return false;}return true;};
}
export async function refineMixedHolds(base,o,{scenarios=[],progress=()=>{},maxLocalTrials=320,maxFullTrials=40}={}){
 if(mixedAlreadyChecked(base,o)||o.cancel?.())return base;
 const started=performance.now(),guard=await historicalGuard(base,o,scenarios);if(!guard||o.cancel?.())return base;
 const p=planOf(base),g=displayedGroups(base.path),marks=base.path.filter(x=>x.finished),margins=microGateMargins(base,o),oldEta=eta(base),cap=Math.min(o.maxTime,oldEta+20*M),windows=mixedWindows(p).slice(0,6);
 const {run:integral,stats}=createIntegralCache(o.wind,o.boat,o.avoid?o.land:null,o.targets);
 const rep={revision:71853,status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,localTrials:0,validLocal:0,fullTrials:0,validFull:0,verified:0,historicalRejected:0,markRejected:0,etaCandidates:0,before:p.length,after:p.length,minimumGateMargins:margins};
 const within=(z,i)=>{const a=o.targets[i];return Math.min(distance(z,a.a),distance(z,a.b))+1e-8>=margins[i];};
 function step(s,a,trace=false){
  if(o.cancel?.()||!Number.isFinite(a.mins)||a.mins<=0||s.time>=cap)return null;
  const w=o.wind(s.lat,s.lon,s.time),goal=o.targets[a.leg];if(!w||!goal)return null;
  const c=a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:s.mode==='TWA'&&s.signed===a.signed?s.actualHdg:norm(Math.round(w.twd-a.signed))}:{mode:'HDG',h:a.h};
  const z=integral(s,c,Math.min((cap-s.time)/M,a.mins+(a.final?90:0)),goal,trace);
  return z?.last&&!!z.finish===a.final?{z,c,next:{...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg}}:null;
 }
 function local(s,orders){for(const a of orders){const x=step(s,a);if(!x)return null;if(a.final&&!within(x.z,a.leg))return null;s=x.next;}return s;}
 // Re-time the last transition of an affected later leg if the unchanged
 // suffix misses the established clearance by even a tiny amount. Keep the
 // repair within a narrow neighborhood of the original crossing point.
 function finishPair(s,a,b){
  let best=null;
  for(const d of [0,-.25,.25,-.5,.5,-1,1,-2,2,-5,5,-10,10,-20,20,-40,40,-60,60,-120,120]){
   const aa={...a,mins:a.mins+d/60};if(aa.mins<.25)continue;
   const x=step(s,aa);if(!x)continue;
   const y=step(x.next,b);if(!y||!within(y.z,b.leg)||distance(y.z,marks[b.leg])>.025)continue;
   const drift=distance(y.z,marks[b.leg]);
   if(!best||y.z.time<best.time||(y.z.time===best.time&&drift<best.drift))best={a:aa,b,time:y.z.time,drift};
   if(d===0&&drift<.001)return best;
  }
  return best;
 }
 function replay(orders,trace=false,repairAfter=Infinity){
  let s={...base.path[0]},path=trace?[s]:null,leg=0,total=0,actual=[],commands=0;
  for(let i=0;i<orders.length;i++){
   let a=orders[i];if(a.leg!==leg)return null;
   // Only repair later legs, not the candidate's explicitly chosen crossing.
   if(!trace&&a.leg>repairAfter&&!a.final&&orders[i+1]?.final&&orders[i+1].leg===a.leg){
    const pair=finishPair(s,a,orders[i+1]);if(!pair)return null;a=pair.a;
   }
   const x=step(s,a,trace);if(!x||a.final&&!within(x.z,leg))return null;
   const {z,c}=x;
   if(trace)for(const [j,n] of z.samples.entries()){
    const done=z.finish&&j===z.samples.length-1,last=path.at(-1);
    path.push({...n,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!o.targets[leg].buoy,commands:commands+1,lastTurn:s.time,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,o.targets[leg])))*R)});
   }
   total+=z.nm;commands++;actual.push(a);s=x.next;if(z.finish)leg++;
  }
  return leg===marks.length?{time:s.time,path,actual}:null;
 }
 const candidates=[],seen=new Set();
 const pause=async()=>{progress({phase:'angle-holds',tested:rep.localTrials,total:maxLocalTrials});await new Promise(r=>setTimeout(r,0));};
 // Nearby second-level clocks are tested before large offsets. Each source
 // window gets a bounded deterministic allocation; early maneuvers first.
 for(const v of windows){
  const a=p[v.i],n=p[v.j+1],state=g[v.i].start,leg=a.leg,originalEnd=n.final?marks[leg]:g[v.j+1].end,oldEnd=originalEnd.time;
  const avg=Math.round(v.center),angles=[...new Set([avg,avg-1,avg+1,Math.round(v.min),Math.round(v.max)])];
  const rows=[];const budget=Math.max(12,Math.floor(maxLocalTrials/windows.length));let count=0;
  for(const [delta,sec] of [[0,0],[0,-1],[0,1],[0,-2],[0,2],[0,-.5],[0,.5],[0,-.75],[0,.75],[0,-1.25],[0,1.25],[0,-1.5],[0,1.5],[0,-1.75],[0,1.75],[0,-5],[0,5],[0,-15],[0,15],[-1,0],[1,0],[-1,-15],[1,15],[0,-30],[0,30],[0,-60],[0,60],[-1,-60],[1,60],[-2,0],[2,0],[0,-120],[0,120],[-1,-120],[1,120]]){
   for(const h of angles){
    if(rep.localTrials>=maxLocalTrials||count>=budget||o.cancel?.())break;
    const merged=withAngle(a,h),next=withAngle(n,angle(n)+delta);if(!merged||!next)continue;
    merged.mins=v.minutes+sec/60;next.mins=n.mins-sec/60;
    if(merged.mins<.25||next.mins<.25)continue;
    rep.localTrials++;count++;
    const s=local(state,[merged,next]);if(!s)continue;
    const drift=distance(s,originalEnd),dt=s.time-oldEnd;
    // Avoid large lateral changes in a local compressor; those belong to
    // the existing global strategy search. Preserve the mark order/side.
    if(drift>(n.final ? .25 : .12))continue;
    rep.validLocal++;const orders=[...p.slice(0,v.i),merged,next,...p.slice(v.j+2)],key=signature(orders);if(seen.has(key))continue;seen.add(key);
    rows.push({orders,leg,dt,drift,v,h,delta,sec});
   }
   if(count>=budget||rep.localTrials>=maxLocalTrials||o.cancel?.())break;
  }
  // Retain both fastest local passages and the closest endpoint matches.
  const fastest=rows.slice().sort((x,y)=>x.dt-y.dt||x.drift-y.drift),nearest=rows.slice().sort((x,y)=>x.drift-y.drift||x.dt-y.dt);
  for(let i=0;i<12;i++)for(const x of [fastest[i],nearest[i]])if(x&&!candidates.includes(x))candidates.push(x);
  await pause();
 }
 const winners=[];
 for(const x of candidates){if(rep.fullTrials>=maxFullTrials||o.cancel?.())break;rep.fullTrials++;
  const t=replay(x.orders,false,x.leg);if(t){rep.validFull++;if(t.time<=oldEta){winners.push({...x,...t});rep.etaCandidates++;}}if(rep.fullTrials%4===0)await pause();
 }
 winners.sort((a,b)=>a.time-b.time||a.orders.length-b.orders.length||a.dt-b.dt);
 let result=base;
 for(const x of winners.slice(0,16)){
  const z=replay(x.actual,true);if(!z?.path||z.time>oldEta||displayedGroups(z.path).length>=p.length)continue;
  const crossings=z.path.filter(y=>y.finished);
  if(crossings.some((y,i)=>y.time>marks[i].time+1)){rep.markRejected++;continue;}
  const candidate={...base,path:z.path,iso:[],partial:false,completedLegs:marks.length,remaining:0};
  const audit=await verifyFinal(candidate,o);if(!audit.checked||o.cancel?.())continue;if(!await guard(candidate)){rep.historicalRejected++;continue;}
  result={...candidate,risk:routeRisk(z.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.time-oldEta}};
  delete result.stability;delete result.precision;
  rep.verified++;rep.change={group:x.v.i,through:x.v.j,angle:x.h,nextAngleDelta:x.delta,clockSeconds:x.sec,localGateDeltaMs:x.dt};break;
 }
 if(o.cancel?.())return base;
 rep.status=result===base?'retained':'adopted';rep.selectedEta=eta(result);rep.savedMs=oldEta-eta(result);rep.after=displayedGroups(result.path).length;rep.signature=microSignature(result);rep.elapsedMs=Math.round(performance.now()-started);rep.cacheHits=stats.hits;rep.cacheMisses=stats.misses;
 return {...result,mixedHolds:rep};
}
export async function safeMixedHolds(base,o,c={}){try{return await refineMixedHolds(base,o,c);}catch(e){return o.cancel?.()?base:{...base,mixedHolds:{revision:71853,status:'retained-error',reason:String(e?.message??e),baselineEta:base?.path?.at(-1)?.time,selectedEta:base?.path?.at(-1)?.time,signature:microSignature(base),savedMs:0}};}}

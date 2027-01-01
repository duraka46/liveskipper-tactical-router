// Independent bounded opening search. Neither a faster opening nor an earlier
// gate alone can replace a verified complete race schedule.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {hasReference} from './reference-714.js';
import {distance,norm,lonNorm,gatePoint,gateFraction,routeRisk,diff,sailingBearing,targetPosition,R,speed} from './core-71750.js';

const M=60000,eta=r=>r.path.at(-1).time, key=a=>a.mode==='TWA'?'T'+a.signed:'H'+a.h;
const order=(mode,h,mins,leg=0,final=false)=>({mode,h:mode==='HDG'?norm(Math.round(h)):0,signed:mode==='TWA'?Math.round(h):undefined,mins,leg,final});
function compact(plan){const out=[];for(const a of plan){if(a.mins<1e-7)continue;const b=out.at(-1);if(b&&!b.final&&b.leg===a.leg&&key(a)===key(b)){b.mins+=a.mins;b.final=a.final;}else out.push({...a});}return out;}
function command(p,a,wind){const w=wind(p.lat,p.lon,p.time);if(!w)return null;return a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:norm(Math.round(w.twd-a.signed))}:{mode:'HDG',h:a.h};}
function groupPlan(base){return displayedGroups(base.path).map(g=>order(g.mode,g.mode==='TWA'?base.path[g.first].signed:base.path[g.first].hdg,(g.end.time-g.start.time)/M,g.leg,!!g.end.finished));}
function replaceOpening(plan,prefix,minutes){let left=minutes,out=[...prefix];for(const a of plan){if(a.leg===0&&left>1e-7){if(a.mins<=left+1e-7){if(a.final)return null;left-=a.mins;continue;}out.push({...a,mins:a.mins-left});left=0;}else out.push(a);}return left>1e-6?null:compact(out);}
function pointAt(path,t){let lo=0,hi=path.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(path[m].time<=t)lo=m;else hi=m;}const a=path[lo],b=path[hi],f=Math.max(0,Math.min(1,(t-a.time)/Math.max(1,b.time-a.time)));return {lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f),time:t,hdg:b.actualHdg??b.hdg,signed:b.signed,mode:b.mode};}
async function scenarioGuard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const ref=makeRouteReference(base,o.targets),past=[];if(!ref)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},r=await replayPreviousRoute(ref,q);if(!r?.ok)return null;past.push({q,eta:r.eta});}
 return async candidate=>{const ref=makeRouteReference(candidate,o.targets);if(!ref)return false;for(const {q,eta} of past){const r=await replayPreviousRoute(ref,q);if(!r?.ok||r.eta>eta+1)return false;}return true;};
}
export function openingEligible(base,o){
 return !!(base?.commandAudit?.checked&&!base.partial&&base.path?.length>2&&o.boat?.name!=='Xmas Whale'&&hasReference()&&o.tacticalOptimizer!==false&&!o.cancel?.()&&o.targets?.length&&o.targets.every(g=>g.type==='gate')&&(!o.avoid||o.land)&&['auto','heading','hdg','twa'].includes(o.steeringMode)&&Number.isFinite(o.maxTime)&&base.path.filter(p=>p.finished).length===o.targets.length);
}
export async function challengeOpeningTactics(base,o,{scenarios=[],progress=()=>{},maxLocal=12000,maxReplay=400}={}){
 if(!openingEligible(base,o))return base;
 const begun=performance.now(),origin=base.path[0],marks=base.path.filter(p=>p.finished),plan=groupPlan(base),oldEta=eta(base),firstMinutes=(marks[0].time-origin.time)/M;
 if(plan.length>120||firstMinutes<20||plan.some(a=>!Number.isFinite(a.mins)||a.mins<=0)||o.steeringMode==='twa'&&plan.some(a=>a.mode!=='TWA')||['heading','hdg'].includes(o.steeringMode)&&plan.some(a=>a.mode!=='HDG'))return base;
 const guard=await scenarioGuard(base,o,scenarios);if(!guard||o.cancel?.())return base;
 const widths=o.targets.map(g=>distance(g.a,g.b)),margins=gateMarginRequirements(base,o);
 if(widths.some(x=>!(x>0)))return base;
 const wind=o.wind,land=o.avoid?o.land:null,goal=o.targets[0],{run:integral,stats}=createIntegralCache(wind,o.boat,land,o.targets);
 const report={status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,localTrials:0,localValid:0,replays:0,valid:0,verified:0,beforeGroups:plan.length,afterGroups:plan.length,windows:[],maxLocal,maxReplay};
 const allowed=mode=>o.steeringMode==='auto'||mode==='TWA'&&o.steeringMode==='twa'||mode==='HDG'&&['heading','hdg'].includes(o.steeringMode);
 const caps=Math.min(o.maxTime,oldEta+120*M);
 const checkMargin=(p,leg)=>{const f=gateFraction(p,o.targets[leg]);return Math.min(f,1-f)*widths[leg]+1e-8>=margins[leg];};
 function move(p,a,trace=false,minutes=a.mins){const c=command(p,a,wind);if(!c||minutes<=0)return null;const z=integral(p,c,Math.min(minutes,(caps-p.time)/M),o.targets[a.leg],trace);return z?.last?{...z,mode:c.mode,h:c.h,signed:c.signed,actualHdg:z.last.hdg,cmd:c}:null;}
 // Every new opening is sailed in two commands, including the real integer
 // TWA adjustment/hysteresis; the approximate ranking uses no speed proxy.
 const initial=pointAt(base.path,origin.time),w0=wind(origin.lat,origin.lon,origin.time);
 if(!w0)return base;
 const windows=[30,60,90,120,180,240,360].filter(t=>t<=firstMinutes-8);
 if(!windows.length)windows.push(Math.floor(firstMinutes*.6));
 // Retain distinct lateral routes and initial angles. Ranking only by
 // distance to the mark would discard the windward branch too early.
 const coarseLimit=Math.max(1,Math.floor(maxReplay*.62)),candidates=[],sign0=Math.sign(lonNorm(w0.twd-initial.hdg));
 const modes=['HDG','TWA'].filter(allowed);
 function angleList(mode,ref,range){const offsets=range===1?[0,-1,1,-2,2,-3,3,-4,4,-6,6]:[0,-1,1,-2,2,-3,3,-5,5];return [...new Set(offsets.map(d=>mode==='HDG'?norm(Math.round(ref)+d):Math.max(-180,Math.min(180,Math.round(ref)+d))))].filter(a=>mode==='HDG'||Math.sign(a)===sign0&&Math.abs(a)>=1);}
 for(let wi=0;wi<windows.length;wi++){
  if(o.cancel?.())return base;
  const t=windows[wi],end=pointAt(base.path,origin.time+t*M),mid=pointAt(base.path,origin.time+t*M/2),wm=wind(mid.lat,mid.lon,mid.time),we=wind(end.lat,end.lon,end.time);
  if(!wm||!we)continue;
  const course=sailingBearing(origin,end),unit=Math.max(.08,distance(origin,end)*.012),bins=new Map(),initialBins=new Map(),localBudget=Math.floor(maxLocal/windows.length),startCount=report.localTrials;
  const times=[...new Set([Math.round(t*.2),Math.round(t*.35),Math.round(t*.5),Math.round(t*.65),Math.round(t*.8),5,10,15,20,30,45,60,75,90,120].filter(x=>x>=5&&x<=t-5))];
  const baseTurn=(plan[0].mins<t-5&&plan[0].mins>=5)?Math.round(plan[0].mins):null;if(baseTurn!==null)times.unshift(baseTurn);
  function add(a,b,m,z){
   report.localValid++;
   const dx=lonNorm(z.lon-end.lon)*60*Math.cos(end.lat*R),dy=(z.lat-end.lat)*60,cross=dx*Math.cos(course*R)-dy*Math.sin(course*R),gain=distance(end,marks[0])-distance(z,marks[0]);
   // Score both progress and tactical separation, then preserve both flanks.
   const score=gain-.025*Math.abs(cross),p=[order(a.mode,a.mode==='TWA'?a.signed:a.h,m),order(b.mode,b.mode==='TWA'?b.signed:b.h,t-m)],row={p,t,gain,cross,score,mode:a.mode,first:key(a),second:key(b),m};
   const k=a.mode+':'+Math.round(cross/unit),j=key(a)+':'+Math.sign(cross);
   const v=bins.get(k);if(!v||score>v.score)bins.set(k,row);
   const q=initialBins.get(j);if(!q||score>q.score)initialBins.set(j,row);
  }
  // Alternate modes and durations so a deterministic quota cannot starve the
  // less common steering mode, long hold, or either windward/leeward flank.
  const search=modes.map(mode=>{const a0=mode==='HDG'?initial.hdg:lonNorm(w0.twd-initial.hdg),b0=mode==='HDG'?end.hdg:lonNorm(we.twd-end.hdg),b1=mode==='HDG'?mid.hdg:lonNorm(wm.twd-mid.hdg);
   return {mode,A:angleList(mode,a0,1),B:[...new Set([...angleList(mode,b0,0),...angleList(mode,b1,0).slice(0,5)])]};});
  const halt=()=>report.localTrials-startCount>=localBudget||report.localTrials>=maxLocal||o.cancel?.();
  outer:for(const m of times)for(let ai=0;ai<Math.max(...search.map(s=>s.A.length));ai++)for(const s of search){
   if(halt())break outer;const a=s.A[ai];if(a===undefined)continue;const A=order(s.mode,a,m),ca=command(origin,A,wind);if(!ca)continue;
   if(speed(w0.tws,diff(ca.h,w0.twd),o.boat)<.2)continue;
   const q=move(origin,A);if(!q||q.finish)continue;
   for(const b of s.B){if(halt())break outer;const B=order(s.mode,b,t-m);report.localTrials++;if(key(A)===key(B))continue;const z=move(q,B);if(z&&!z.finish)add(A,B,m,z);}
  }
  const front=[...new Set([...bins.values(),...initialBins.values()])].sort((a,b)=>b.score-a.score||a.m-b.m||a.first.localeCompare(b.first)||a.second.localeCompare(b.second));
  report.windows.push({minutes:t,tested:report.localTrials-startCount,lanes:bins.size,candidates:front.length});
  // Reserve a per-window budget. Near-centre AND lateral alternatives survive.
  candidates.push(front.slice(0,Math.max(12,Math.floor(coarseLimit/windows.length))));
  progress({phase:'opening-tactics',tested:report.localTrials,total:maxLocal});await new Promise(r=>setTimeout(r,0));
 }
 if(o.cancel?.())return base;
 // Replay complete voyage. A small final-heading adjustment can recover the
 // same gate lane after a lateral opening; later marks are all physically
 // crossed again. Select near the incumbent crossing on intermediate marks.
 function replay(orders,trace=false,fixed=null){
  let p={...origin},path=trace?[p]:null,total=0,leg=0,seq=[],ncmd=0;
  for(const a of orders){
   if(o.cancel?.()||a.leg!==leg||p.time>=caps)return null;
   let selected=a,duration=a.mins+(a.final?90:0),z;
   if(fixed){
    const c=fixed[ncmd];if(!c)return null;selected=c.a;duration=c.duration;z=move(p,selected,trace,duration);
   }else if(!a.final)z=move(p,a,trace,duration);
   else{
    // Use the incumbent command if it works, but let a nearby gate-heading
    // repair compete rather than rejecting a good opening due to tiny drift.
    const g=o.targets[leg],aim=marks[leg],f0=gateFraction(aim,g),fmin=margins[leg]/widths[leg],f=Math.max(fmin,Math.min(1-fmin,f0)),allowedFinal=new Map([[key(a),a]]);
    const add=(mode,h)=>{if(!allowed(mode))return;const b=order(mode,h,a.mins,leg,true);if(mode==='TWA'&&(Math.abs(b.signed)>180||Math.abs(b.signed)<1))return;allowedFinal.set(key(b),b);};
    if(allowed('HDG')){for(const x of [f,Math.max(fmin,f-.01),Math.min(1-fmin,f+.01)]){const h=sailingBearing(p,gatePoint(g,x));for(const off of [-2,-1,0,1,2])add('HDG',Math.round(h)+off);}}
    if(allowed('TWA')){const w=wind(p.lat,p.lon,p.time);if(!w)return null;const h=a.mode==='TWA'?a.signed:Math.round(lonNorm(w.twd-a.h));for(const off of [0,-1,1,-2,2,-3,3])add('TWA',Math.max(-180,Math.min(180,h+off)));}
    let best=null;for(const b of allowedFinal.values()){const q=move(p,b,false,duration);if(!q?.finish||!checkMargin(q,leg))continue;
     const merit=q.time+(leg<marks.length-1?distance(q,aim)*120000:0);if(!best||merit<best.merit)best={q,b,merit};}
    if(!best)return null;selected=best.b;z=trace?move(p,selected,true,duration):best.q;
   }
   if(!z||!!z.finish!==a.final||a.final&&!checkMargin(z,leg))return null;
   seq.push({a:selected,duration});ncmd++;
   if(trace)for(const [i,n] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1,last=path.at(-1);path.push({...n,mode:z.mode,hdg:z.h,signed:z.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!o.targets[leg].buoy,commands:ncmd,lastTurn:p.time,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,o.targets[leg])))*R)});}
   total+=z.nm;p=z;if(z.finish)leg++;
  }
  return leg===marks.length?{time:p.time,path,seq,orders}:null;
 }
 const ranked=[],coarse=[],seen=new Set();let rounds=Math.max(0,...candidates.map(x=>x.length));
 async function trial(x,coarsePhase=false){
  if(report.replays>=maxReplay||o.cancel?.())return;
  const orders=replaceOpening(plan,x.p,x.t);if(!orders||orders.length>plan.length+2)return;
  const sig=orders.map(a=>[a.leg,key(a),a.mins,a.final].join(':')).join('|');if(seen.has(sig))return;seen.add(sig);
  report.replays++;const r=replay(orders);if(r){report.valid++;
   const row={...r,source:x,opening:{minutes:x.t,first:key(x.p[0]),second:key(x.p[1]),turnMinutes:x.p[0].mins,lateralNM:x.cross,localGainNM:x.gain}};
   if(coarsePhase)coarse.push(row);if(r.time<oldEta-1)ranked.push(row);
  }
  if(report.replays%24===0){progress({phase:'opening-tactics',tested:report.replays,total:maxReplay});await new Promise(r=>setTimeout(r,0));}
 }
 for(let k=0;k<rounds&&report.replays<coarseLimit;k++)for(const rows of candidates){
  if(o.cancel?.())return base;if(report.replays>=coarseLimit)break;
  const x=rows[k];if(x)await trial(x,true);
 }
 // Fine turn clock and integer-angle compensation on the best complete
 // candidates, even when a coarse answer was a few seconds behind.
 coarse.sort((a,b)=>a.time-b.time||a.orders.length-b.orders.length);
 const chosen=[],classes=new Set();
 for(const x of coarse){const v=x.source,k=v.mode+':'+v.t+':'+Math.sign(v.cross);if(classes.has(k))continue;classes.add(k);chosen.push(v);if(chosen.length>=8)break;}
 const refine=x=>{const [a,b]=x.p,ret=[],m=a.mins;
  const offset=(q,d)=>{if(q.mode==='HDG')return {...q,h:norm(q.h+d)};const s=q.signed+d;return Math.sign(s)===Math.sign(q.signed)&&Math.abs(s)<=180?{...q,signed:s}:null;};
  for(const [dm,da,db,dt] of [[-1,0,0,0],[1,0,0,0],[-3,0,0,0],[3,0,0,0],[0,-1,0,0],[0,1,0,0],[0,0,-1,0],[0,0,1,0],[-5,0,0,0],[5,0,0,0],[0,-1,1,0],[0,1,-1,0],[-2,1,-1,0],[2,-1,1,0],[0,0,0,-5],[0,0,0,5],[-10,0,0,0],[10,0,0,0],[-2,0,-1,0],[2,0,1,0],[0,0,0,-10],[0,0,0,10]]){
   const t=x.t+dt,first=m+dm,A=offset(a,da),B=offset(b,db);
   if(!A||!B||first<5||t-first<5||t>firstMinutes-8||key(A)===key(B))continue;
   ret.push({...x,t,p:[{...A,mins:first},{...B,mins:t-first}],cross:undefined,gain:undefined});
  }return ret;};
 const refineRows=chosen.map(refine);for(let i=0;i<Math.max(0,...refineRows.map(x=>x.length))&&report.replays<maxReplay;i++)for(const rows of refineRows){if(o.cancel?.())return base;if(rows[i])await trial(rows[i]);}

 ranked.sort((a,b)=>a.time-b.time||a.orders.length-b.orders.length);
 let winner=base;
 for(const x of ranked.slice(0,12)){
  if(o.cancel?.())return base;
  const r=replay(x.orders,true,x.seq);if(!r?.path||r.time>=eta(winner)-1||displayedGroups(r.path).length>plan.length+2)continue;
  const candidate={...base,path:r.path,iso:[],partial:false,completedLegs:marks.length,remaining:0};
  const audit=await verifyFinal(candidate,o);
  if(!audit.checked||!await guard(candidate))continue;
  if(o.cancel?.())return base;
  winner={...candidate,risk:routeRisk(r.path,wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:r.time-oldEta}};
  delete winner.stability;delete winner.precision;report.verified++;report.opening=x.opening;break;
 }
 if(o.cancel?.())return base;
 report.status=winner===base?'retained':'adopted';report.selectedEta=eta(winner);report.savedMs=oldEta-eta(winner);report.afterGroups=displayedGroups(winner.path).length;report.elapsedMs=Math.round(performance.now()-begun);report.cacheHits=stats.hits;report.cacheMisses=stats.misses;
 return {...winner,openingTactics:report};
}

import {createIntegralCache} from './joint-integral-cache-71777.js';
// Independent deterministic full-voyage challenger. Existing solver and its
// limits remain untouched. Only a strictly earlier, re-audited plan can win.
import {distance,integrateCommand,norm,sailingBearing,gatePoint,gateFraction,diff,R,routeRisk,targetPosition} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {hasReference} from './reference-714.js';
import {maneuverAssessment,setETAFirst} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,clone=structuredClone,eta=r=>r.path.at(-1).time;
export function jointEligible(base,q){
 if(!base?.commandAudit?.checked||base.partial||!base.path||base.path.length<2||!hasReference()||q.tacticalOptimizer===false||q.steeringMode==='twa'||q.cancel?.()||!q.targets?.length||q.targets.some(g=>g.type!=='gate')||q.avoid&&!q.land)return false;
 const groups=displayedGroups(base.path);
 return groups.length>0&&groups.length<=80;
}
export async function challengeLongCurves(base,q,config={}){
 if(!jointEligible(base,q)||q.steeringMode!=='auto')return base;
 const begun=performance.now(),wind=q.wind,land=q.avoid?q.land:null,gs=displayedGroups(base.path),oldEta=eta(base),oldGate=base.path.filter(n=>n.finished),init=base.path[0],N=q.targets.length,hours=(oldEta-init.time)/3600000;
 if(oldGate.length!==N||oldGate.some((x,i)=>x.leg!==i)||!Number.isFinite(q.maxTime))return base;
 if(hours<3)return base; const long=hours>=24, budget=long?1200:hours>=12?650:hours>=6?350:160;
 const report={status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,plannedJointTrials:budget,trials:0,valid:0,verified:0,elapsedMs:0};
 const baseline=q.targets.map((g,i)=>{const groups=gs.filter(g=>g.leg===i),last=base.path[groups.at(-1).first];return {holds:groups.slice(0,-1).map(g=>({mode:g.mode,h:base.path[g.first].hdg,signed:base.path[g.first].signed,mins:(g.end.time-g.start.time)/M})),last:last.hdg,lastMode:last.mode,lastSigned:last.signed,f:gateFraction(oldGate[i],g)}});
function rhumb(a,b){const p=a.lat*R,t=b.lat*R,dl=((b.lon-a.lon+540)%360-180)*R;return norm(Math.atan2(dl,Math.log(Math.tan(Math.PI/4+t/2)/Math.tan(Math.PI/4+p/2)))/R)}
let attempts=0,valid=0;
const {run:integral,stats:cacheStats}=createIntegralCache(wind,q.boat,land,q.targets);
const margins=config.minimumGateMargins??q.targets.map((g,i)=>{const w=distance(g.a,g.b),f=gateFraction(oldGate[i],g);return Math.max(Math.min(.01,w*.05),Math.min(.10,w*.05,Math.max(0,Math.min(f,1-f)*w)));}),marginOK=r=>!margins.length||r.passed.every((p,i)=>Math.min(p.f,1-p.f)*distance(q.targets[i].a,q.targets[i].b)+1e-8>=margins[i]);
let safeWinner=null;
function execute(plan,{trace=false,fixed=false,limit=q.maxTime,strictMargin=false,forceEnabled=false}={}){
 attempts++;let p={...init},path=trace?[p]:null,passed=[],schedule=[],total=0;
 for(let leg=0;leg<plan.length;leg++){
  const conf=plan[leg],goal=q.targets[leg];let arrived=false;
  const add=(start,z,c)=>{const done=z.finish; schedule.push({leg:leg+1,mode:c.mode,h:c.h,signed:c.signed,start:start.time,end:z.time,lat:z.lat,lon:z.lon});if(trace)for(const [i,x] of z.samples.entries())path.push({...x,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:x.hdg,leg,total:total+x.nm,finished:done&&i===z.samples.length-1,gateCrossed:done&&i===z.samples.length-1,buoy:done&&i===z.samples.length-1&&!!goal.buoy,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(start,targetPosition(start,goal)))*R),commands:schedule.length,lastTurn:start.time}); total+=z.nm;p={...z,total};if(done)arrived=true;};
  for(const a of conf.holds){if(a.mins<=.001)continue;if(p.time>=limit)return null;const w=wind(p.lat,p.lon,p.time);if(!w)return null;const c={mode:a.mode,h:a.mode==='TWA'?norm(Math.round(w.twd-a.signed)):norm(Math.round(a.h)),signed:a.signed};if(fixed&&a.mode==='TWA')c.h=a.h;const z=integral(p,c,Math.min(a.mins,(limit-p.time)/M),goal,trace);if(!z||!z.last)return null;add(p,z,c);if(arrived)break;}
  if(!arrived){if(p.time>=limit)return null;const width=distance(goal.a,goal.b),aim=gatePoint(goal,conf.f),h0=rhumb(p,aim),h1=sailingBearing(p,aim);let candidates=fixed?[conf.last]:[norm(Math.round(h0)),norm(Math.floor(h0)),norm(Math.ceil(h0)),norm(Math.round(h1)),norm(Math.round(h0-1)),norm(Math.round(h0+1)),conf.last];if(!fixed&&distance(p,aim)<4)candidates.push(...[-10,-5,5,10].map(o=>norm(Math.round(h0+o))));let best=null;
   const cmds=[...new Set(candidates)].filter(Number.isInteger).map(h=>({mode:'HDG',h}));if(conf.lastMode==='TWA'&&!['hdg','heading'].includes(q.steeringMode)){const w=wind(p.lat,p.lon,p.time);if(w)cmds.push({mode:'TWA',h:norm(Math.round(w.twd-conf.lastSigned)),signed:conf.lastSigned});}
   for(const c of cmds){const z=integral(p,c,Math.min((limit-p.time)/M,Math.max(60,(distance(p,aim)/3+3)*60)),goal,false);if(!z?.finish)continue;const f=gateFraction(z,goal),edge=Math.min(f,1-f)*width;if(strictMargin&&edge<Math.min(.10,width*.05))continue;if(forceEnabled&&conf.force&&Math.abs(f-conf.f)>.18)continue;const score=z.time+(leg<plan.length-1?Math.abs(f-conf.f)*width*120000:0);if(!best||score<best.score)best={c,z,score};}
   if(!best)return null;let z=trace?integrateCommand(p,best.c,Math.min((limit-p.time)/M,Math.max(60,(distance(p,aim)/3+3)*60)),wind,q.boat,land,goal,true):best.z; if(!z?.finish)return null;add(p,z,best.c);
  }
  if(!arrived||p.time>limit)return null;const f=gateFraction(p,goal);if(forceEnabled&&conf.force&&Math.abs(f-conf.f)>.18)return null;if(strictMargin&&Math.min(f,1-f)*distance(goal.a,goal.b)<Math.min(.10,distance(goal.a,goal.b)*.05))return null;passed.push({t:p.time,lat:p.lat,lon:p.lon,f});
 }
 valid++;const result={eta:p.time,passed,schedule,path,total,plan};if(!trace&&marginOK(result)&&(!safeWinner||result.eta<safeWinner.eta))safeWinner=result;return result;
}

 const pause=async (stage,tested,total)=>{config.progress?.({phase:'long-curves',stage,tested,total});await new Promise(r=>setTimeout(r,0));};
 const fixed=execute(baseline,{trace:true,fixed:true});
 let best=execute(baseline);
 if(!best||fixed&&best.eta>fixed.eta)best=fixed;
 if(!best||q.cancel?.())return base;

 // Generate new whole-degree TWA holds from the forecast along the incumbent;
 // no rival, archive, race-specific constants or class-specific angles.
 const minHold=90;
 function replaceWindow(plan,leg,a,b,signed){
   const r=clone(plan),l=r[leg],out=[];let t=0,inserted=false;
   for(const h of l.holds){const end=t+h.mins;
    if(end<=a+1e-7||t>=b-1e-7)out.push(h);
    else{if(t<a-1e-7)out.push({...h,mins:a-t});
     if(!inserted){out.push({mode:'TWA',signed,h:0,mins:b-a});inserted=true;}
     if(end>b+1e-7)out.push({...h,mins:end-b});
    }t=end;
   }
   if(!inserted)return null;l.holds=out.filter(h=>h.mins>.001);return r;
 }
 const signedAngle=(p)=>((p.twd-(p.actualHdg??p.hdg)+540)%360-180);
 const median=x=>{x.sort((a,b)=>a-b);return x[Math.floor(x.length/2)]};
 function nearest(path,t){let lo=0,hi=path.length-1;while(lo<hi){const m=(lo+hi)>>1;if(path[m].time<t)lo=m+1;else hi=m;}return lo>0&&Math.abs(path[lo-1].time-t)<Math.abs(path[lo].time-t)?path[lo-1]:path[lo];}
 async function generate(ref,plan){
  const out=[];let windows=0;
  for(let leg=0;leg<N;leg++){
   const holds=plan[leg].holds,legGs=displayedGroups(ref.path).filter(g=>g.leg===leg),origin=legGs[0].start,goal=q.targets[leg];
   const available=holds.reduce((n,h)=>n+h.mins,0),hdgMins=holds.filter(h=>h.mode==='HDG').reduce((n,h)=>n+h.mins,0);
   if(available<minHold||hdgMins<minHold)continue;
   const interval=available>24*60?Math.max(60,Math.ceil(available/24/30)*30):60;
   const starts=new Set([0]);for(let t=interval;t<=available-minHold;t+=interval)starts.add(t);
   let t=0;for(const h of holds){if(t<=available-minHold){starts.add(t);if(h.mins>=180&&t+h.mins/2<=available-minHold)starts.add(t+h.mins/2);}t+=h.mins;}
   const legpath=ref.path.filter(p=>p.leg===leg||p===origin);
   for(const a of [...starts].sort((a,b)=>a-b)){
    const pos=a===0?origin:nearest(legpath,origin.time+a*M);const aa=(pos.time-origin.time)/M;if(aa<0||aa>=available-minHold+1)continue;
    const lens=new Set([90,120,180,240,300,360,480,540,600,720]);let c=0;for(const h of holds){c+=h.mins;if(c-aa>=minHold&&c-aa<=720)lens.add(c-aa);}
    for(const len of lens){if(q.cancel?.())return [];if(++windows%40===0)await new Promise(r=>setTimeout(r,0));const bb=Math.min(available,aa+len);if(bb-aa<minHold-.01)continue;
     const end=nearest(legpath,origin.time+bb*M),samples=legpath.filter(p=>p.time>pos.time&&p.time<=end.time&&Number.isFinite(p.twd));
     if(!samples.length||samples.filter(p=>p.mode==='HDG').length/samples.length<.6)continue;
     const values=samples.map(signedAngle);const med=median(values.slice()),mean=values.reduce((x,y)=>x+y,0)/values.length;
     if(!Number.isFinite(med)||Math.abs(med)<(q.boat.dead??25)+1||values.some(v=>Math.sign(v)!==Math.sign(med)))continue;
     const w=wind(pos.lat,pos.lon,pos.time);if(!w)continue;
     const candidates=[...new Set([med,mean,med-6,med-3,med+3,med+6,med-9,med+9].map(Math.round))].filter(s=>Math.abs(s)<180&&Math.abs(s)>(q.boat.dead??25));
     const scored=[];
     for(const signed of candidates){
      const cmd={mode:'TWA',signed,h:norm(Math.round(w.twd-signed))},z=integral(pos,cmd,bb-aa,goal,false);if(!z||z.finish)continue;
      const d=distance(z,end),delta=distance(z,targetPosition(z,goal))-distance(end,targetPosition(end,goal));
      // Proxy ranks physically sailed alternatives but keeps windows that move
      // sideways into a different wind corridor, not just direct progress.
      const score=delta+.12*d;
      scored.push({leg,a:aa,b:bb,signed,score,d});
     }
     scored.sort((a,b)=>a.score-b.score||a.signed-b.signed);
     if(scored.length){const fastest=scored[0];out.push(fastest);const nearby=scored.slice().sort((a,b)=>a.d-b.d||a.score-b.score)[0];if(nearby.signed!==fastest.signed)out.push(nearby);else if(scored.length>1)out.push(scored[1]);}
    }
   }
  }
  // One representative from every start-time/duration bucket. Prefer wider
  // holds and candidates with positive progress; preserve multiple windows.
  out.sort((a,b)=>a.score-b.score||a.leg-b.leg||a.a-b.a||a.b-b.b||a.signed-b.signed);
  const taken=new Map(),select=[];
  for(const z of out){const key=[z.leg,Math.floor(z.a/60),Math.floor((z.b-z.a)/120)].join(':');if((taken.get(key)??0)>=2)continue;taken.set(key,(taken.get(key)??0)+1);select.push(z);}
  return select;
 }
 let pool=[],curveBest=null,diverse=new Map();
 // Repeat on the best newly found geometry so two distant holds can work
 // together. The original verified result is never displaced by a slower run.
 for(let round=0;round<2;round++){
  const ref=round&&curveBest?execute(curveBest.plan,{trace:true}):{path:base.path};
  const source=round&&curveBest?curveBest.plan:baseline;if(!ref?.path)break;
  const variants=await generate(ref,source);const cap=round?Math.floor(budget*.4):Math.floor(budget*.6);
  // Stratify the candidates across legs and along the full time axis.
  const top=variants.slice(0,Math.floor(cap*.5)),seen=new Set(top.map(x=>JSON.stringify(x)));
  const extra=[];const bucket=new Map();for(const x of variants){const k=x.leg+':'+Math.floor(x.a/120);if(!bucket.has(k))bucket.set(k,[]);bucket.get(k).push(x);}
  for(let j=0;top.length+extra.length<cap&&j<30;j++)for(const v of bucket.values()){if(top.length+extra.length>=cap)break;const x=v[j];if(x&&!seen.has(JSON.stringify(x))){extra.push(x);seen.add(JSON.stringify(x));}}
  let local=[];
  for(const [i,x] of [...top,...extra].entries()){
   if(q.cancel?.())return base;const plan=replaceWindow(source,x.leg,x.a,x.b,x.signed);if(!plan)continue;
   const r=execute(plan,{forceEnabled:true});if(r&&marginOK(r)){local.push(r);const k=x.leg+':'+Math.floor(x.a/240);if(!diverse.has(k)||r.eta<diverse.get(k).eta)diverse.set(k,r);if(!curveBest||r.eta<curveBest.eta)curveBest=r;}
   if(i%50===49)await pause('curve-scan',i+1,cap);
  }
  local.sort((a,b)=>a.eta-b.eta);pool.push(...local.slice(0,12));
  if(!curveBest)break;
  await pause('curve-round',round+1,2);
 }
 // Polish the best geometry, allowing timings, locked angles, remaining
 // headings and the crossing point to adjust together.
 if(curveBest)for(const [dh,dm,df] of [[4,30,.05],[2,15,.025],[1,5,.008],[1,1,.003]]){
  for(const leg of curveBest.plan.keys()){
   for(const [prop,delta] of [['f',df],['f',-df]]){const p=clone(curveBest.plan);p[leg].f=Math.max(.001,Math.min(.999,p[leg].f+delta));const r=execute(p);if(r&&marginOK(r)&&r.eta<curveBest.eta)curveBest=r;}
   for(let j=0;j<curveBest.plan[leg].holds.length;j++)for(const prop of ['angle','mins'])for(const sign of [-1,1]){
    const p=clone(curveBest.plan),a=p[leg].holds[j];if(prop==='mins'){a.mins+=sign*dm;if(a.mins<.1)continue;}
    else if(a.mode==='TWA'){a.signed+=sign*dh;if(Math.abs(a.signed)>=180)continue;}else a.h=norm(a.h+sign*dh);
    const r=execute(p);if(r&&marginOK(r)&&r.eta<curveBest.eta)curveBest=r;
   }
  }
  pool.push(curveBest);await pause('curve-polish',dh,4);if(q.cancel?.())return base;
 }
 let winner=base;
 if(config.onSeeds){
  const rankedSeeds=[...diverse.values()].sort((a,b)=>a.eta-b.eta);
  const seen=new Set(),candidates=[];
  for(const r of rankedSeeds){const z=execute(r.plan,{trace:true});if(!z||!marginOK(z))continue;const candidate={path:z.path,partial:false,completedLegs:N,remaining:0,iso:[]};const sig=displayedGroups(z.path).filter(g=>g.mode==='TWA').map(g=>g.key+':'+Math.floor(g.start.time/3600000)).join('|');if(seen.has(sig))continue;seen.add(sig);const a=await verifyFinal(candidate,q);if(a.checked){candidate.commandAudit=a;candidates.push(candidate);if(candidates.length>=2)break;}}
  await config.onSeeds(candidates);
 }
 const ranked=pool.filter(x=>x.eta<oldEta-1&&marginOK(x)).sort((a,b)=>a.eta-b.eta);
 for(const r of ranked){
  if(q.cancel?.())return base;const z=execute(r.plan,{trace:true});if(!z||!marginOK(z)||z.eta>=eta(winner)-1)continue;
  const candidate={path:z.path,partial:false,completedLegs:N,remaining:0};
  const prior=setETAFirst(true);let guard;try{guard=maneuverAssessment(candidate,base);}finally{setETAFirst(prior);}if(!guard.ok)continue;
  const audit=await verifyFinal(candidate,q);if(!audit.checked)continue;
  winner={...base,...candidate,iso:[],risk:routeRisk(z.path,wind,q.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-oldEta}};
  delete winner.stability;delete winner.precision;report.verified++;break;
 }
 report.trials=attempts;report.valid=valid;report.selectedEta=eta(winner);report.savedMs=oldEta-eta(winner);report.status=winner===base?'retained':'adopted';report.elapsedMs=Math.round(performance.now()-begun);
 if(winner!==base&&(config.scenarios?.length??0)>1){const ref=makeRouteReference(winner,q.targets);report.scenarios=[];for(const s of config.scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)}):null;report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}report.scenarios.push({id:config.scenarios.at(-1)?.id??'Aktualni GFS',ok:true,eta:eta(winner)});}
 return q.cancel?.()?base:{...winner,longCurves:report};
}

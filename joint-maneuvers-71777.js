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
export async function challengeJointManeuvers(base,q,config={}){
 if(!jointEligible(base,q))return base;
 const begun=performance.now(),wind=q.wind,land=q.avoid?q.land:null,gs=displayedGroups(base.path),oldEta=eta(base),oldGate=base.path.filter(n=>n.finished),init=base.path[0],N=q.targets.length,hours=(oldEta-init.time)/3600000;
 if(oldGate.length!==N||oldGate.some((x,i)=>x.leg!==i)||!Number.isFinite(q.maxTime))return base;
 const long=hours>=24, budget=long?3200:hours>=12?1200:hours>=6?600:hours>=2?300:160;
 const report={status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,plannedJointTrials:budget,trials:0,valid:0,verified:0,elapsedMs:0};
 const baseline=q.targets.map((g,i)=>{const groups=gs.filter(g=>g.leg===i),last=base.path[groups.at(-1).first];return {holds:groups.slice(0,-1).map(g=>({mode:g.mode,h:base.path[g.first].hdg,signed:base.path[g.first].signed,mins:(g.end.time-g.start.time)/M})),last:last.hdg,lastMode:last.mode,lastSigned:last.signed,f:gateFraction(oldGate[i],g)}});
function rhumb(a,b){const p=a.lat*R,t=b.lat*R,dl=((b.lon-a.lon+540)%360-180)*R;return norm(Math.atan2(dl,Math.log(Math.tan(Math.PI/4+t/2)/Math.tan(Math.PI/4+p/2)))/R)}
let attempts=0,valid=0;
const {run:integral,stats:cacheStats}=createIntegralCache(wind,q.boat,land,q.targets);
const margins=config.minimumGateMargins??[],marginOK=r=>!margins.length||r.passed.every((p,i)=>Math.min(p.f,1-p.f)*distance(q.targets[i].a,q.targets[i].b)+1e-8>=margins[i]);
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

 const pause=async (stage,tested,total)=>{config.progress?.({phase:'joint-maneuvers',stage,tested,total});await new Promise(r=>setTimeout(r,0));};
 const fixed=execute(baseline,{trace:true,fixed:true});
 let best=execute(baseline);
 if(!best||fixed&&best.eta>fixed.eta)best=fixed;
 if(!best||q.cancel?.())return base;
 const seeds=[];
const variants=[];
for(let leg=0;leg<N;leg++){
 const original=baseline[leg];variants.push([leg,{...original,holds:[]}]);
 for(const f of [.008,.15,.35,.5,.75,.93])variants.push([leg,{...original,f}]);
 for(let j=0;j<original.holds.length;j++){
  const a=original.holds[j];if(a.mins<90||a.mode!=='HDG')continue;
  for(const ratio of [.25,.5,.75])for(const offset of [-12,-6,-3,3,6,12]){
   let holds=structuredClone(original.holds); holds.splice(j,1,{...a,mins:a.mins*ratio,h:norm(a.h+offset)},{...a,mins:a.mins*(1-ratio),h:norm(a.h-offset*ratio/(1-ratio))});holds[j+1].h=Math.round(holds[j+1].h)%360;variants.push([leg,{...original,holds}]);
  }
 }
 // broad earlier/later turns; explicitly change initial course over its whole hold
 for(let j=0;j<original.holds.length;j++)for(const delta of [-90,-45,-20,20,45,90]){if(original.holds[j].mins+delta<=0)continue;let holds=structuredClone(original.holds);holds[j].mins+=delta;variants.push([leg,{...original,holds}]);}
}
let accepted=0;
for(const [leg,v] of variants.slice(0,long?1000:240)){if(q.cancel?.())return base;const p=clone(baseline);p[leg]=v;const r=execute(p);if(r&&r.eta<best.eta){best=r;accepted++;}if(attempts%100===0)await pause('broad',attempts,variants.length);}
// Greedy coordinate descent on all integer headings and timing with progressively smaller steps.
let rng=(1234567+(config.seedOffset??0))>>>0;const rand=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);
for(let pass=0;pass<4;pass++){
 let improved=0;const dh=[6,3,2,1][pass],dm=[45,20,10,3][pass],df=[.18,.08,.04,.015][pass];
 const actions=[];for(let i=0;i<N;i++){actions.push([i,-1,'f',df],[i,-1,'f',-df]);for(let j=0;j<best.plan[i].holds.length;j++){actions.push([i,j,'angle',dh],[i,j,'angle',-dh],[i,j,'mins',dm],[i,j,'mins',-dm]);}}
 for(let i=actions.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[actions[i],actions[j]]=[actions[j],actions[i]];}
 for(let rep=0;rep<2;rep++)for(const [i,j,prop,delta] of actions){const p=structuredClone(best.plan);if(j===-1)p[i].f=Math.max(.006,Math.min(.994,p[i].f+delta));else{const a=p[i].holds[j];if(prop==='angle'){if(a.mode==='TWA')a.signed=Math.max(-179,Math.min(179,a.signed+delta));else a.h=norm(a.h+delta)}else{a.mins+=delta;if(a.mins<=.01)continue;}}if(!p[i].holds[j]&&j>=0)continue;const r=execute(p);if(r&&r.eta<best.eta-500){best=r;improved++;}}
 if(q.cancel?.())return base;await pause('refine',pass+1,4);
}
let rng2=(12345+(config.seedOffset??0))>>>0;const rand2=()=>((rng2=(Math.imul(1664525,rng2)+1013904223)>>>0)/4294967296),pick=a=>a[Math.floor(rand2()*a.length)],ir=n=>Math.floor(rand2()*n);
const topStart=best;
for(let leg=0;leg<N;leg++){const p=clone(baseline);p[leg].holds=[];execute(p,{forceEnabled:true});}
for(let leg=0;leg<N-1;leg++)for(const f of [.06,.30,.55,.80,.94]){const p=clone(baseline);p[leg].f=f;p[leg].force=true;execute(p,{forceEnabled:true});}
// Coupled timing+heading perturbations, allowing holds to split or switch from heading to TWA.
const extendedVariants=[];
for(let leg=0;leg<N-1;leg++)for(let j=0;j<baseline[leg].holds.length;j++){
 const a=baseline[leg].holds[j];if(a.mins<240||a.mode!=='HDG')continue;
 const begin=gs.filter(g=>g.leg===leg)[j].start,w=wind(begin.lat,begin.lon,begin.time),signed=((w.twd-a.h+540)%360-180);
 if(!['hdg','heading'].includes(q.steeringMode))for(const angle of [Math.round(signed),Math.round(signed)-5,Math.round(signed)+5,Math.round(signed)-10,Math.round(signed)+10]) {const p=clone(baseline);p[leg].holds[j]={...a,mode:'TWA',signed:angle};extendedVariants.push([leg,j,'TWA',p]);}
 for(const frac of [.2,.4,.6,.8])for(const offset of [-8,-4,4,8]){const p=clone(baseline);p[leg].holds.splice(j,1,{...a,mins:a.mins*frac,h:norm(a.h+offset)},{...a,mins:a.mins*(1-frac),h:norm(Math.round(a.h-offset*frac/(1-frac)))});extendedVariants.push([leg,j,'split',p]);}
}
for(const [leg,j,typ,p]of extendedVariants.slice(0,long?300:80)){const r=execute(p,{forceEnabled:true});if(r&&r.eta<best.eta)best=r;}
// Joint exploration is not dependent on intermediate gate ETA. Preserve the best full route.
let pool=[best,topStart,execute(baseline)].filter(Boolean),current=best,safer=null;

for(let i=0;i<budget;i++){
 if(i%80===0)current=pick(pool);
 let p=clone(current.plan),leg=ir(N),other=ir(N),a=p[leg],level=i<budget*.375?1:i<budget*.6875?.6:.3;
 const mutate=(l,j,prop,delta)=>{let x=p[l].holds[j];if(prop==='h'){if(x.mode==='HDG')x.h=norm(Math.round(x.h+delta));else x.signed=Math.max(-179,Math.min(179,Math.round(x.signed+delta)))}else x.mins=Math.max(.15,x.mins+delta)};
 if(rand2()<.15){a.f=Math.max(.007,Math.min(.993,a.f+(rand2()-.5)*.8*level));if(rand2()<.3)a.force=true;else delete a.force;}
 if(a.holds.length){let j=ir(a.holds.length),x=a.holds[j],h=pick([-12,-8,-5,-3,-2,-1,1,2,3,5,8,12])*(level<.5?.5:1),mins=pick([-120,-60,-30,-15,-5,5,15,30,60,120])*level;
  if(rand2()<.25&&x.mins>90&&x.mode==='HDG'&&a.holds.length<7){let f=pick([.25,.4,.5,.6,.75]),h2=norm(Math.round(x.h-h*f/(1-f)));a.holds.splice(j,1,{...x,h:norm(Math.round(x.h+h)),mins:x.mins*f},{...x,h:h2,mins:x.mins*(1-f)});}
  else {mutate(leg,j,'h',h);if(rand2()<.8)mutate(leg,j,'mins',mins);if(j+1<a.holds.length&&rand2()<.6){mutate(leg,j+1,'h',-h);mutate(leg,j+1,'mins',-mins);}}
  if(rand2()<.18){let z=p[other];if(z.holds.length)mutate(other,ir(z.holds.length),'mins',mins*.5)}
 }
 if(i%100===0){await pause('joint',i,budget);if(q.cancel?.())return base;}const r=execute(p,{forceEnabled:true});if(!r)continue;
 const e=r.eta-current.eta,t=(i<budget*.375?4:i<budget*.6875?2:.4)*M;if(e<0||rand2()<Math.exp(-e/t))current=r;
 if(r.eta<best.eta-500){best=r;pool.push(r);pool.sort((a,b)=>a.eta-b.eta);pool=pool.slice(0,8);seeds.push(r);}
 const f=r.passed[0].f,width=distance(q.targets[0].a,q.targets[0].b);if(Math.min(f,1-f)*width>=Math.min(.1,width*.05)&&(!safer||r.eta<safer.eta))safer=r;
 
}

 seeds.push(best);if(safer)seeds.push(safer);if(safeWinner)seeds.push(safeWinner);
 function simplify(p){p=clone(p);for(const l of p){for(let j=0;j<l.holds.length;j++){let a=l.holds[j],b=l.holds[j+1];if(a.mins<5&&b){b.mins+=a.mins;l.holds.splice(j--,1);continue}if(b&&a.mode===b.mode&&(a.mode==='HDG'?a.h===b.h:a.signed===b.signed)){a.mins+=b.mins;l.holds.splice(j+1,1);j--;}}delete l.force;}return p;}
 // Remove artificial tiny holds, then fine-tune integer angles/time.
 const practicalSeed=safer||best,initial=simplify(practicalSeed.plan);
 let best2=execute(initial,{strictMargin:true});
 const pool2=best2?[best2]:[];
 if(initial[0].holds.length)for(const seconds of [-600,-300,-180,-120,-60,0,60,120,180,300,600]){const p=clone(initial);p[0].holds.at(-1).mins+=seconds/60;if(p[0].holds.at(-1).mins<=0)continue;const r=execute(p,{strictMargin:true});if(r)pool2.push(r);}
 pool2.sort((a,b)=>a.eta-b.eta);best2=pool2[0];
 if(best2){for(const [dh,dm] of (long?[[3,20],[2,10],[1,5],[1,2],[1,1]]:[[2,10],[1,3]])){
 for(let rep=0;rep<2;rep++)for(let i=0;i<N;i++)for(let j=0;j<best2.plan[i].holds.length;j++)for(const how of ['h','mins'])for(const sign of [-1,1]){
 const p=clone(best2.plan),a=p[i].holds[j];if(how==='h'){if(a.mode==='TWA')a.signed=Math.max(-179,Math.min(179,a.signed+sign*dh));else a.h=norm(a.h+sign*dh);}else a.mins+=sign*dm;if(a.mins<5)continue;
 const v=execute(p,{strictMargin:true});if(v&&v.eta<best2.eta-500)best2=v;
 }
 await pause('polish',attempts,attempts);if(q.cancel?.())return base;
 }seeds.push(best2);}
 // Preserve the best confirmed incumbent, even if a candidate fails the
 // independent executable-schedule / gate-exit / coast check.
 let winner=base;
 if(safeWinner)seeds.push(safeWinner);
 const ranked=seeds.filter(r=>r&&r.eta<oldEta-1&&marginOK(r)).sort((a,b)=>a.eta-b.eta),seen=new Set();
 for(const r of ranked){
 if(q.cancel?.())return base;const key=JSON.stringify(r.plan);if(seen.has(key))continue;seen.add(key);
 const z=execute(r.plan,{trace:true,forceEnabled:true});if(!z||z.eta>=eta(winner)-1||!marginOK(z))continue;
 const candidate={path:z.path,partial:false,completedLegs:N,remaining:0};
 // Keep existing ETA-first selection policy; final schedule is independently audited.
 const prior=setETAFirst(true);let guard;try{guard=maneuverAssessment(candidate,base);}finally{setETAFirst(prior);}if(!guard.ok)continue;
 const audit=await verifyFinal(candidate,q);if(!audit.checked)continue;
 report.verified++;winner={...base,...candidate,iso:[],risk:routeRisk(z.path,wind,q.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-oldEta}};
 delete winner.stability;delete winner.precision;
 report.gates=z.passed.map((p,i)=>({time:p.t,lat:p.lat,lon:p.lon,marginNM:Math.min(p.f,1-p.f)*distance(q.targets[i].a,q.targets[i].b)}));break;
 }
 report.integralCache={...cacheStats};report.trials=attempts;report.valid=valid;report.selectedEta=eta(winner);report.savedMs=oldEta-eta(winner);report.status=winner===base?'retained':'adopted';report.elapsedMs=Math.round(performance.now()-begun);
 if(winner!==base&&(config.scenarios?.length??0)>1){const ref=makeRouteReference(winner,q.targets);report.scenarios=[];for(const s of config.scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)}):null;report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}}
 return q.cancel?.()?base:{...winner,jointManeuvers:report};
}

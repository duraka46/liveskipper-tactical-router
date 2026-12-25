// A bounded, deterministic search for continuous TWA holds replacing repeated
// fixed headings. It is an additive challenger; no old candidates are removed.
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {jointEligible} from './joint-maneuvers-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {distance,norm,gateFraction,gatePoint,sailingBearing,diff,R,routeRisk,targetPosition} from './core-71750.js';
import {maneuverAssessment,setETAFirst} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,eta=r=>r.path.at(-1).time,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const split=(plan,leg,a,b,signed)=>{
 const out=[];let t=0,inserted=false;
 for(const h of plan[leg]){
  const end=t+h.mins;
  if(h.final||end<=a+1e-7||t>=b-1e-7)out.push({...h});
  else {
   if(t<a-1e-7)out.push({...h,mins:a-t});
   if(!inserted){out.push({mode:'TWA',signed,h:0,mins:b-a,final:false});inserted=true;}
   if(end>b+1e-7)out.push({...h,mins:end-b});
  }
  t=end;
 }
 if(!inserted)return null;
 const merged=[];for(const c of out){const p=merged.at(-1);if(p&&p.mode===c.mode&&(c.mode==='TWA'?p.signed===c.signed:p.h===c.h)){p.mins+=c.mins;p.final=c.final;}else merged.push(c);}
 return plan.map((x,i)=>i===leg?merged:x);
};
export async function challengeTwaWindows(base,q,config={}){
 if(!jointEligible(base,q)||q.steeringMode!=='auto')return base;
 const begun=performance.now(),init=base.path[0],oldEta=eta(base),marks=base.path.filter(p=>p.finished),gs=displayedGroups(base.path),N=q.targets.length;
 if(marks.length!==N||marks.some((p,i)=>p.leg!==i)||!Number.isFinite(q.maxTime))return base;
 const oldHours=(oldEta-init.time)/3600000;
 const budget=Math.max(60,Math.min(420,Math.floor(4100/Math.max(10,oldHours))));
 const report={status:'retained',baselineEta:oldEta,selectedEta:oldEta,savedMs:0,elapsedMs:0,trials:0,valid:0,verified:0,budget};
 const margins=gateMarginRequirements(base,q),wind=q.wind,land=q.avoid?q.land:null;
 const byLeg=q.targets.map((_,i)=>gs.filter(g=>g.leg===i));
 if(byLeg.some(x=>!x.length))return base;
 const plan=byLeg.map((groups,i)=>groups.map(g=>({mode:g.mode,h:base.path[g.first].hdg,signed:base.path[g.first].signed,mins:(g.end.time-g.start.time)/M,final:!!g.end.finished})));
 const available=plan.map(x=>x.slice(0,-1).reduce((s,c)=>s+c.mins,0));
 const {run:integral,stats}=createIntegralCache(wind,q.boat,land,q.targets);
 const frac=marks.map((p,i)=>gateFraction(p,q.targets[i])),width=q.targets.map(g=>distance(g.a,g.b));
 const marginOK=(p,i)=>Math.min(gateFraction(p,q.targets[i]),1-gateFraction(p,q.targets[i]))*width[i]+1e-8>=margins[i];
 function replay(p0,trace=false){
  report.trials++;let p={...init},path=trace?[p]:null,total=0,commands=0;
  for(let leg=0;leg<N;leg++){
   const goal=q.targets[leg];let arrived=false;
   for(const c of p0[leg]){
    if(q.cancel?.()||p.time>=q.maxTime)return null;
    const w=wind(p.lat,p.lon,p.time);if(!w)return null;
    let cmd={mode:c.mode,h:c.mode==='TWA'?(p.mode==='TWA'&&p.signed===c.signed?p.actualHdg:norm(Math.round(w.twd-c.signed))):norm(Math.round(c.h)),signed:c.signed};
    let duration=c.mins,z;
    if(c.final){
     const f=frac[leg],aim=gatePoint(goal,f);
     const safe=clamp(f,margins[leg]/width[leg],1-margins[leg]/width[leg]);
     duration=Math.min((q.maxTime-p.time)/M,Math.max(c.mins+160,distance(p,aim)/3*60+90));
     const candidates=[cmd],heads=new Set([cmd.h]);
     for(const a of [f,safe,clamp(f,.01,.99),clamp(f+(f>.5?-.01:.01),.001,.999),clamp(f+(f>.5?-.025:.025),.001,.999),clamp(f+(f>.5?-.08:.08),.001,.999)]){
      const h=sailingBearing(p,gatePoint(goal,a));heads.add(norm(Math.floor(h)));heads.add(norm(Math.ceil(h)));
     }
     for(const h of heads)candidates.push({mode:'HDG',h});
     let best=null;
     for(const cc of candidates){const r=integral(p,cc,duration,goal,false);if(!r?.finish||!marginOK(r,leg))continue;
      const score=r.time+(leg<N-1?Math.abs(gateFraction(r,goal)-f)*width[leg]*120000:0);
      if(!best||score<best.score)best={r,cc,score};}
     if(!best)return null;
     cmd=best.cc;z=trace?integral(p,cmd,duration,goal,true):best.r;
    }else{
     if(duration<.001||p.time+duration*M>q.maxTime+1||!Number.isInteger(cmd.h))return null;
     z=integral(p,cmd,duration,goal,trace);
    }
    if(!z?.last||z.finish!==!!c.final)return null;
    commands++;
    if(trace)for(const [i,x] of z.samples.entries()){
     const done=z.finish&&i===z.samples.length-1;
     path.push({...x,mode:cmd.mode,hdg:cmd.h,signed:cmd.signed,actualHdg:x.hdg,leg,total:total+x.nm,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(p,targetPosition(p,goal)))*R),commands,lastTurn:p.time});
    }
    total+=z.nm;p={...z,mode:cmd.mode,signed:cmd.signed,actualHdg:z.last.hdg,total};
    if(z.finish){if(!marginOK(z,leg))return null;arrived=true;break;}
   }
   if(!arrived)return null;
  }
  report.valid++;return {eta:p.time,path,plan:p0};
 }
 // Screen windows by measured signed wind angle and the number of fixed
 // heading changes eliminated. Select a deterministic diverse shortlist.
 const windows=[];let sequence=0;
 for(let leg=0;leg<N;leg++){
  const holds=plan[leg].slice(0,-1),lim=available[leg],origin=byLeg[leg][0].start.time;
  if(holds.filter(c=>c.mode==='HDG').length<2||lim<30)continue;
  const ends=[];let t=0;for(const c of holds){ends.push(t);t+=c.mins;}ends.push(t);
  const starts=new Set([0]);
  for(let j=0;j<holds.length;j++){
   if(holds[j].mode!=='HDG')continue;
   for(const offset of [0,5,10,15,20,30,45,60])if(offset<holds[j].mins-1e-7)starts.add(ends[j]+offset);
  }
  const path=base.path.filter(p=>p.leg===leg&&p.time>origin&&Number.isFinite(p.twd));
  for(const a of starts){
   if(a+30>lim+1e-7)continue;
   const lengths=new Set([30,60,90,120,150,175,180,210,240,300,360]);
   for(const e of ends)if(e-a>=30&&e-a<=360)lengths.add(e-a);
   for(const len of lengths){
    const b=a+len;if(b>lim+1e-7)continue;
    let count=0,hm=0;for(let j=0;j<holds.length;j++){const h=holds[j],overlap=Math.min(b,ends[j+1])-Math.max(a,ends[j]);if(overlap>1e-5&&h.mode==='HDG'){count++;hm+=overlap;}}
    if(count<2||hm/len<.6)continue;
    const values=path.filter(p=>p.time>origin+a*M&&p.time<=origin+b*M).map(p=>((p.twd-(p.actualHdg??p.hdg)+540)%360-180));
    if(!values.length)continue;
    const mean=values.reduce((s,x)=>s+x,0)/values.length,median=values.slice().sort((x,y)=>x-y)[Math.floor(values.length/2)];
    const spread=Math.max(...values)-Math.min(...values);
    if(spread>20||values.some(v=>Math.sign(v)!==Math.sign(mean))||Math.abs(mean)<(q.boat.dead??25)+1)continue;
    // Favor nearly constant angles over mere long distances. The round
    // endpoints and interior starts catch holds missed by hourly searches.
    const score=(count-1)*3+Math.min(len,240)/40-spread*.9;
    windows.push({leg,a,b,mid:Math.round(median),mean:Math.round(mean),score,id:sequence++});
   }
  }
 }
 if(!windows.length)return base;
 windows.sort((a,b)=>b.score-a.score||a.leg-b.leg||a.a-b.a||a.b-b.b||a.id-b.id);
 const bins=new Map();for(const x of windows){const k=x.leg+':'+Math.floor(x.a/30)+':'+Math.floor((x.b-x.a)/60);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(x);}
 const chosen=[],limit=Math.floor(budget*.76/3);
 for(let j=0;j<4&&chosen.length<limit;j++)for(const xs of bins.values()){if(chosen.length>=limit)break;if(xs[j])chosen.push(xs[j]);}
 let pool=[],seen=new Set(),top=null;
 function offer(v){
  if(report.trials>=budget||v.a<0||v.b>available[v.leg]+1e-7||v.b-v.a<30||Math.abs(v.signed)>=180||Math.abs(v.signed)<=(q.boat.dead??25))return;
  const k=[v.leg,v.a.toFixed(7),v.b.toFixed(7),v.signed].join(':');if(seen.has(k))return;seen.add(k);
  const p=split(plan,v.leg,v.a,v.b,v.signed);if(!p)return;
  const r=replay(p);if(!r)return;
  const item={...r,window:v};
  if(!top||r.eta<top.eta)top=item;
  pool.push(item);
 }
 for(const v of chosen){
  for(const signed of [...new Set([v.mid,v.mean,v.mid-1,v.mid+1])].slice(0,3))offer({...v,signed});
  if(q.cancel?.())return base;
  if(report.trials%30<4)await new Promise(r=>setTimeout(r,0));
 }
 // Refine slightly different start/end positions and whole-degree angles.
 // Use the best valid candidates even if not yet faster than the incumbent.
 pool.sort((a,b)=>a.eta-b.eta);
 const seeds=[];for(const x of pool){if(seeds.length>=3)break;if(!seeds.some(y=>y.window.leg===x.window.leg&&Math.abs(y.window.a-x.window.a)<10&&Math.abs(y.window.b-x.window.b)<10))seeds.push(x);}
 for(const seed of seeds){
  let current=seed;
  for(const step of [10,5,2]){
   const v=current.window,prior=pool.length;
   for(const [da,db,ds] of [[-step,0,0],[step,0,0],[0,-step,0],[0,step,0],[-step,-step,0],[step,step,0],[0,0,-1],[0,0,1]])offer({...v,a:v.a+da,b:v.b+db,signed:v.signed+ds});
   for(const r of pool.slice(prior))if(r.eta<current.eta)current=r;
  }
  if(q.cancel?.())return base;
  await new Promise(r=>setTimeout(r,0));
 }
 // Fine-tune the remaining executable schedule around the
 // strongest competitive long-hold seed; the old shortlist is preserved.
 const originalRanked=pool.slice().sort((a,b)=>a.eta-b.eta).slice(0,6);
 const polishBegun=performance.now(),prePolish=report.trials;
 // A near-competitive long replacement may need coordinated adjustments
 // of the other holds. Do not spend this budget when no such seed exists.
 const long=pool.filter(x=>x.window.b-x.window.a>=120&&x.eta<=oldEta+10000&&x.plan.flat().length<plan.flat().length).sort((a,b)=>a.eta-b.eta)[0];
 const seeds2=long?[long]:[];
 const polishCap=Math.max(80,Math.min(390,Math.floor(4600/Math.max(10,oldHours))));
 function polishOffer(p,v){
  if(report.trials-prePolish>=polishCap)return null;
  const r=replay(p);if(!r)return null;
  const item={...r,window:v};pool.push(item);
  if(!top||r.eta<top.eta)top=item;
  return item;
 }
 for(const seed of seeds2){
  let current=seed;
  for(const step of [5,2,1,.5,.1]){
   const indices=current.plan.flatMap((leg,i)=>[...leg.keys()].filter(j=>j>=0&&j<leg.length-1).map(j=>[i,j]));
   for(const [l,j] of indices){
    const c=current.plan[l][j];if(!c||c.final)continue;
    for(const delta of [-step,step]){
     if(c.mins+delta<.01)continue;
     // Keep duration of the entire leg flexible; final heading is recomputed.
     const p=structuredClone(current.plan);p[l][j].mins+=delta;
     const r=polishOffer(p,current.window);if(r&&r.eta<current.eta)current=r;
    }
    if(step===5||step===2)for(const delta of [-1,1]){
     const p=structuredClone(current.plan),c=p[l][j];
     if(c.mode==='TWA'){c.signed+=delta;if(Math.abs(c.signed)>179)continue;}else c.h=norm(c.h+delta);
     const r=polishOffer(p,current.window);if(r&&r.eta<current.eta)current=r;
    }
   }
   if(report.trials-prePolish>=polishCap)break;
  }
  if(q.cancel?.())return base;
  if(report.trials-prePolish>=polishCap)break;
  await new Promise(r=>setTimeout(r,0));
 }
 report.longBest=pool.filter(x=>x.window.b-x.window.a>=120).sort((a,b)=>a.eta-b.eta)[0]?.eta;report.polish={trials:report.trials-prePolish,elapsedMs:Math.round(performance.now()-polishBegun),seeds:seeds2.map(x=>({eta:x.eta,window:x.window})),bestEta:top?.eta};
 let result=base;
 pool.sort((a,b)=>a.eta-b.eta);
 // Include the original shortlist even if a polished candidate later
 // fails the independent command audit. A new search cannot erase it.
 const ranked=[...new Set([...pool.slice(0,6),...originalRanked])].sort((a,b)=>a.eta-b.eta);
 for(const r of ranked){
  if(r.eta>=oldEta-1||q.cancel?.())break;
  const z=replay(r.plan,true);if(!z||z.eta>=oldEta-1)continue;
  const candidate={path:z.path,partial:false,completedLegs:N,remaining:0};
  const prior=setETAFirst(true);let guard;try{guard=maneuverAssessment(candidate,base);}finally{setETAFirst(prior);}if(!guard.ok)continue;
  const audit=await verifyFinal(candidate,q);if(!audit.checked)continue;
  const crossed=z.path.filter(x=>x.finished);if(crossed.length!==N||!crossed.every(marginOK))continue;
  result={...base,...candidate,iso:[],risk:routeRisk(z.path,wind,q.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-oldEta}};
  delete result.stability;delete result.precision;
  report.verified++;report.window=r.window;
  report.lockedHolds=displayedGroups(z.path).filter(g=>g.mode==='TWA').map(g=>({leg:g.leg,signed:z.path[g.first].signed,start:g.start.time,end:g.end.time}));
  report.gateMarginsNM=crossed.map((p,i)=>Math.min(gateFraction(p,q.targets[i]),1-gateFraction(p,q.targets[i]))*width[i]);report.status='adopted';report.selectedEta=z.eta;report.savedMs=oldEta-z.eta;break;
 }
 // Preserve scenario reporting for the selected geometry.
 if(result!==base&&(config.scenarios?.length??0)>1){const ref=makeRouteReference(result,q.targets);report.scenarios=[];for(const s of config.scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)}):null;report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}report.scenarios.push({id:config.scenarios.at(-1)?.id??'Aktualni GFS',ok:true,eta:eta(result)});}
 report.elapsedMs=Math.round(performance.now()-begun);report.cache=stats;report.windows=windows.length;report.bestCandidate=top?.eta??null;
 return q.cancel?.()?base:{...result,twaMerge:report};
}

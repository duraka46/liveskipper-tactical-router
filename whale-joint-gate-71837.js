// Joint Galapagos gate/continuation optimization. Only the exact directed
// southern gate on a complete Xmas Whale course is eligible. Every candidate
// is a real whole-degree TWA schedule, not a waypoint or geometric shortcut.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition,gateCrossing,gateFraction,lonNorm,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {galapagosSide,northQuality} from './whale-north-gate-71813.js';
import {sideNM} from './gate-direction-71740.js';
import {oceanProfile} from './whale-ocean-71826.js';
import {searchLeg} from './whale-twa-search-71821.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),pure=r=>r?.path?.length>1&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed));
const planOf=path=>displayedGroups(path).map(g=>({s:path[g.first].signed,m:(g.end.time-g.start.time)/M}));
const check=o=>{if(o.cancel?.())throw Error('Izračun zaustavljen.');};
const pause=()=>new Promise(r=>setTimeout(r,0));
export function jointGateScope(o){
 return o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.avoid!==false&&o.targets?.length===2&&!!galapagosSide(o.targets[0])&&o.targets[0].approachSide===galapagosSide(o.targets[0])&&o.targets[1]?.type==='gate';
}
function sail(pl,from,target,limit,leg,o,trace=true,lastToGate=true){
 let a=from,path=trace?[a]:null,total=a.total??0;
 for(let i=0;i<pl.length;i++){
  const c0=pl[i],w=o.wind(a.lat,a.lon,a.time);if(!w)return null;
  const c={mode:'TWA',signed:c0.s,h:a.mode==='TWA'&&a.signed===c0.s?a.actualHdg:norm(Math.round(w.twd-c0.s))};
  const du=i===pl.length-1&&lastToGate?(limit-a.time)/M:c0.m;if(!(du>0)||du*M+a.time>limit+1)return null;
  const z=integrateCommand(a,c,du,o.wind,o.boat,o.land,target,trace);if(!z?.last)return null;
  if(trace)for(let j=0;j<z.samples.length;j++){const v=z.samples[j],done=z.finish&&j===z.samples.length-1;path.push({...v,leg,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:v.hdg,total:total+v.nm,finished:done,gateCrossed:done,buoy:false,vmg:target?v.bsp*Math.cos(diff(v.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),target)))*R):0});}
  total+=z.nm;a={...z,mode:'TWA',signed:c.signed,actualHdg:z.last.hdg,hdg:c.h,total};
  if(z.finish)return {path,a,finish:true};
 }
 return {path,a,finish:false};
}
const westFraction=(g,p)=>g.a.lon<g.b.lon?gateFraction(p,g):1-gateFraction(p,g);
const bandOf=(g,p)=>Math.max(0,Math.min(9,Math.floor(westFraction(g,p)*10)));
async function gateBands(ref,o,report,progress,maxGateLoss){
 const p=ref.path,i=p.findIndex(x=>x.finished&&x.leg===0);if(i<1)return [];
 const goal=o.targets[0],gateEta=p[i].time,gp=p.slice(0,i+1),pl=planOf(gp),gr=displayedGroups(gp),k=pl.length-2;
 if(k<0)return [];
 const from=gr[k].start,prefix=p.slice(0,gr[k].first),tail=pl.slice(k),limit=Math.min(o.maxTime,gateEta+Math.min(60*M,maxGateLoss??60*M));
 const bands=Array(10).fill(null),original={path:gp,partial:false,completedLegs:1,remaining:0};
 bands[bandOf(goal,p[i])]=original;
 let tested=0;
 for(let dt=-50;dt<=20;dt+=.5)for(let da of [-2,-1,0,1,2]){
  check(o);const q=tail.map(x=>({...x}));q[0].m+=dt;q[1].s=lonNorm(q[1].s+da);if(q[0].m<=0)continue;
  if(++tested%100===0){progress({phase:'whale-joint-gate',tested});await pause();}
  let z=sail(q,from,goal,limit,0,o,false);if(!z?.finish||Math.min(distance(z.a,goal.a),distance(z.a,goal.b))<.35)continue;
  const index=bandOf(goal,z.a);if(bands[index]&&z.a.time>=end(bands[index]).time-.01)continue;
  z=sail(q,from,goal,limit,0,o,true);if(!z?.finish)continue;
  const r={path:prefix.concat(z.path.slice(1)),partial:false,completedLegs:1,remaining:0};
  if(!northQuality(r,goal).normal)continue;
  const a=await verifyFinal(r,{...o,targets:[goal],markSettings:o.markSettings?.slice(0,1)});if(!a.checked)continue;
  bands[index]=r;
 }
 report.gateTested=tested;report.bands=bands.map((r,index)=>r?{index,eta:end(r).time,lat:end(r).lat,lon:end(r).lon}:null).filter(Boolean);
 return bands;
}
function clearGate(r,o){
 const cross=end(r),g=o.targets[0];
 for(const m of [2,4,6,8,10]){
  const z=sail([{s:cross.signed,m}],cross,null,cross.time+H,1,o,true,false);
  if(z&&sideNM(g,z.a)*g.approachSide<=-.02)return r.path.concat(z.path.slice(1));
 }
 return null;
}
function smoothExit(prefix,target,o){
 const start=prefix.at(-1),h=(target.time-start.time)/H,goal=o.targets[0],nom=pl=>sail(pl,start,null,start.time+30*H,1,o,false,false)?.a;
 let best=null;if(h<.5||h>15)return null;
 const angles=[-109,-110,-111,-179,-180,179,110,111];
 for(const a of angles)for(const b of angles){
  check(o);if(a===b)continue;const pl=[{s:a,m:Math.max(3,h*25)},{s:b,m:Math.max(3,h*30)}];
  for(let k=0;k<16;k++){
   const z=nom(pl);if(!z)break;const e=[z.lat-target.lat,lonNorm(z.lon-target.lon)];
   if(Math.hypot(...e)<1e-6){
    const q=sail(pl,start,null,start.time+30*H,1,o,true,false);
    if(q&&q.a.time<target.time-10*M&&(!best||q.a.time<best.a.time)&&!q.path.some((x,i)=>i&&gateCrossing(q.path[i-1],x,{...goal,approachSide:undefined})))best=q;
    break;
   }
   const jac=[];for(let i=0;i<2;i++){let q=pl.map(x=>({...x}));q[i].m+=.4;const z1=nom(q);if(z1)jac.push([(z1.lat-z.lat)/.4,lonNorm(z1.lon-z.lon)/.4]);}if(jac.length!==2)break;
   const [A,B]=jac[0],[C,D]=jac[1],det=A*D-B*C;if(Math.abs(det)<1e-12)break;
   const u=(-e[0]*D+e[1]*C)/det,v=(-A*e[1]+B*e[0])/det,scale=Math.max(1,Math.abs(u)/120,Math.abs(v)/120);
   pl[0].m+=u/scale;pl[1].m+=v/scale;if(pl.some(x=>x.m<2||x.m>1600))break;
  }
 }
 return best?prefix.concat(best.path.slice(1)):null;
}
function simulateSuffix(prefix,groups,p,targetTime,frac,o,limit){
 const shift=targetTime-prefix.at(-1).time,p0=prefix.at(-1);
 let a=p0;
 // cheap real integration first; full trace is generated only for finalists.
 for(const g of groups){
  check(o);const m=(g.end.time-shift*frac-a.time)/M;if(m<=1)return null;
  const z=sail([{s:p[g.first].signed,m}],a,null,limit,1,o,false,false);if(!z)return null;a=z.a;
 }
 return {a,score:a.time+distance(a,targetPosition(a,o.targets[1]))/30*H,remaining:distance(a,targetPosition(a,o.targets[1]))};
}
function suffixTrace(prefix,groups,p,targetTime,frac,o,limit){
 const shift=targetTime-prefix.at(-1).time,path=prefix.slice();let a=path.at(-1);
 for(const g of groups){
  const m=(g.end.time-shift*frac-a.time)/M;if(m<=1)return null;
  const z=sail([{s:p[g.first].signed,m}],a,null,limit,1,o,true,false);if(!z)return null;path.push(...z.path.slice(1));a=path.at(-1);
 }
 return path;
}
async function physicalReplay(candidate,o,limit){
 const p=candidate.path,path=[p[0]];
 for(const g of displayedGroups(p)){
  check(o);const a=path.at(-1),target=o.targets[g.leg],final=!!g.end.finished;
  const q=sail([{s:p[g.first].signed,m:(g.end.time-a.time)/M}],a,target,limit,g.leg,o,true,final);
  if(!q||q.finish!==final)return null;path.push(...q.path.slice(1));
 }
 if(!path.at(-1).finished||path.at(-1).leg!==1||Math.min(distance(path.at(-1),o.targets[1].a),distance(path.at(-1),o.targets[1].b))<.2-1e-7)return null;
 const r={path,iso:[],partial:false,completedLegs:2,remaining:0,horizon:o.maxTime};
 const audit=await verifyFinal(r,o);if(!audit.checked)return null;
 return {...r,commandAudit:{...audit,adopted:true,scheduleVerified:true},gateAudit:audit.gateAudit};
}
export async function refineWhaleJointGate(base,o,{progress=()=>{},search=searchLeg,maxGateLoss=Infinity,gateDeadline=Infinity,minLocalGainMs=0}={}){
 const report={status:'unchanged',gateTested:0,bands:[],exits:[],trials:[],baselineEta:base?.path?.at(-1)?.time};
 if(!jointGateScope(o)||!o.land||!o.wind||!pure(base)||base.partial||!base.commandAudit?.checked)return {route:base,report};
 const p=base.path,gate=p.find(x=>x.finished&&x.leg===0),groups=displayedGroups(p).filter(x=>x.leg===1);
 if(!gate||!groups.length)return {route:base,report};
 const local=groups.filter(g=>g.start.time<gate.time+6*H),lastLocal=local.at(-1)?.end;
 // Don't open an unrelated smooth or eastbound continuation.
 if(!lastLocal||lonNorm(lastLocal.lon-gate.lon)>-.06||local.length<5&&westFraction(o.targets[0],gate)<.15)return {route:base,report};
 const eta=end(base).time,limit=Math.min(o.maxTime,eta+3*H);
 const bands=await gateBands(base,o,report,progress,maxGateLoss);
 const anchor=[4.5,12].map(h=>groups.reduce((a,b)=>Math.abs(a.end.time-(gate.time+h*H))<Math.abs(b.end.time-(gate.time+h*H))?a:b).end);
 const stop=groups.filter(g=>g.end.time<=eta-12*H&&g.end.time>=eta-36*H).at(-1);
 if(!stop)return {route:base,report};
 const prefixes=[];
 // The actual fastest crossing, west and centre bands all compete.
 for(const bi of bands.map((_,i)=>i)){
  const g=bands[bi];if(!g||end(g).time>gateDeadline+.01)continue;
  const clear=clearGate(g,o);if(!clear)continue;
  for(let j=0;j<anchor.length;j++){
   const t=anchor[j];progress({phase:'whale-joint-exit',band:bi,anchor:j+1});await pause();
   const prefix=smoothExit(clear,t,o);if(!prefix)continue;
   const gain=t.time-prefix.at(-1).time;
   report.exits.push({band:bi,gateEta:end(g).time,anchorEta:t.time,arrival:prefix.at(-1).time,gainMs:gain});
   const suffix=groups.filter(x=>x.start.time>=t.time-.01&&x.end.time<=stop.end.time+.01);
   if(!suffix.length)continue;
   for(const frac of [0,.25,.5]){
    const z=simulateSuffix(prefix,suffix,p,t.time,frac,o,limit);
    if(z&&z.remaining<1000)prefixes.push({...z,prefix,suffix,t,frac,bi,j});
   }
  }
 }
 // For gate-priority decisions, an actual early-exit advantage against
 // the fastest crossing is required; a week-long ETA alone is not enough.
 const fastestBand=bandOf(o.targets[0],gate);
 const eligible=prefixes.filter(x=>{
  if(!minLocalGainMs||x.bi===fastestBand)return true;
  const fast=report.exits.find(r=>r.band===fastestBand&&Math.abs(r.anchorEta-x.t.time)<1);
  const firstFast=report.exits.find(r=>r.band===fastestBand&&Math.abs(r.anchorEta-anchor[0].time)<1),firstAlt=report.exits.find(r=>r.band===x.bi&&Math.abs(r.anchorEta-anchor[0].time)<1);
  return !!fast&&fast.arrival-x.prefix.at(-1).time>=minLocalGainMs&&!!firstFast&&!!firstAlt&&firstFast.arrival-firstAlt.arrival>=minLocalGainMs;
 });
 eligible.sort((a,b)=>a.score-b.score);
 // Rank by continuation state; retain the three core profiles and two
 // interleaved-band challengers, with materially distinct approaches,
 // with a bounded 15-minute ocean-tail search instead of ten full oceans.
 let winner=base;
 const coreBands=new Set([0,2,4,fastestBand]);
 const shortlist=[...eligible.filter(x=>coreBands.has(x.bi)).slice(0,3),...eligible.filter(x=>!coreBands.has(x.bi)).slice(0,2)];
 for(const x of shortlist){
  check(o);progress({phase:'whale-joint-finish',band:x.bi,eta:end(winner).time});await pause();
  const prefix=suffixTrace(x.prefix,x.suffix,p,x.t.time,x.frac,o,limit);if(!prefix)continue;
  const start=prefix.at(-1),prof={...oceanProfile(-12),id:'joint-whale-gate-tail',step:15,bin:.075,cap:160,keep:4};
  const z=await search(start,o.targets[1],{...o,maxTime:limit},1,prof,progress);
  if(!z?.reached||!pure(z))continue;
  const tail=sail(planOf(z.path),start,o.targets[1],limit,1,o,true);
  if(!tail?.finish)continue;
  const r=await physicalReplay({path:prefix.concat(tail.path.slice(1))},o,limit);
  report.trials.push({band:x.bi,anchor:x.j,frac:x.frac,eta:r?end(r).time:null,verified:!!r});
  if(!r||end(r).time>=end(winner).time-.01||r.path.find(v=>v.finished&&v.leg===0).time>gateDeadline+.01)continue;
  winner=r;
 }
 if(winner!==base){report.status='adopted';report.savedMs=eta-end(winner).time;report.gateEta=winner.path.find(x=>x.finished&&x.leg===0).time;report.finishEta=end(winner).time;}
 return {route:winner,report};
}

export const gatePriorityBudgetMs=90000;
export const gatePriorityMinLocalMs=10*M;
// Full forecast lookahead for a single-gate request. Use the same exact
// fastest gate plan as the reference; reuse a matching physically checked
// full incumbent when present, otherwise search one baseline continuation.
export async function whaleGateContinuation(fast,o,{seeds=[],progress=()=>{},search=searchLeg}={}){
 const follow=o.whaleFollow;
 const full={...o,targets:[o.targets[0],follow?.target],markSettings:[o.markSettings?.[0],follow?.setting],whaleNextGate:false};
 if(o.targets.length!==1||!o.whaleNextGate||follow?.target?.role!=='finish'||!jointGateScope(full)||!o.land||!pure(fast)||fast.partial||!fast.commandAudit?.checked)return null;
 const cross=end(fast),limit=o.maxTime,gateDeadline=cross.time+gatePriorityBudgetMs;
 if(limit-cross.time<distance(cross,targetPosition(cross,full.targets[1]))/100*H)return null;
 let reference=null;
 for(const r of seeds){
  if(!pure(r)||r.partial||r.path.filter(p=>p.finished).length!==2||Math.abs(r.path[0].time-o.departure)>1||distance(r.path[0],o.start)>.00001)continue;
  const g=r.path.find(p=>p.finished&&p.leg===0);
  if(!g||Math.abs(g.time-cross.time)>1||distance(g,cross)>.00001)continue;
  const audit=await verifyFinal(r,full);if(audit.checked&&(!reference||end(r).time<end(reference).time))reference={...r,commandAudit:audit};
 }
 if(!reference){
  // Re-sail an existing full-course command schedule from today's exact
  // gate crossing. This is not a stale ETA, and avoids a new ocean beam
  // search on many refreshes with a nearby fix.
  const pre=clearGate(fast,full);
  if(!pre)return null;
  for(const r of seeds.slice(0,6)){
   if(!pure(r)||r.partial||r.path.filter(p=>p.finished).length!==2)continue;
   const g=r.path.find(p=>p.finished&&p.leg===0);if(!g||Math.abs(g.time-cross.time)>30*M||distance(g,cross)>6)continue;
   const gs=displayedGroups(r.path).filter(x=>x.leg===1);
   if(!gs.length)continue;
   const first=gs[0].end.time-g.time<=10*M?1:0;
   let a=pre.at(-1),path=pre.slice(),valid=true;
   for(const gr of gs.slice(first)){
    const final=!!gr.end.finished,m=(gr.end.time-a.time)/M;
    if(m<=1){valid=false;break;}
    const v=sail([{s:r.path[gr.first].signed,m}],a,full.targets[1],limit,1,full,true,final);
    if(!v||v.finish!==final){valid=false;break;}
    path.push(...v.path.slice(1));a=path.at(-1);
   }
   if(!valid||!path.at(-1).finished)continue;
   const rr=await physicalReplay({path},full,limit);
   if(rr&&(!reference||end(rr).time<end(reference).time))reference=rr;
  }
 }
 if(!reference){
  const prefix=clearGate(fast,full);if(!prefix)return null;
  const start=prefix.at(-1),goal=full.targets[1],prof=oceanProfile(-12);
  progress({phase:'whale-joint-reference'});
  const tail=await search(start,goal,full,1,prof,progress);
  if(!tail?.reached||!pure(tail))return null;
  const z=sail(planOf(tail.path),start,goal,limit,1,full,true);if(!z?.finish)return null;
  reference=await physicalReplay({path:prefix.concat(z.path.slice(1))},full,limit);
  if(!reference)return null;
 }
 const opt=await refineWhaleJointGate(reference,full,{progress,search,maxGateLoss:gatePriorityBudgetMs,gateDeadline,minLocalGainMs:gatePriorityMinLocalMs});
 if(opt.route===reference)return {route:fast,report:{status:'retained',fastestGateEta:cross.time,selectedGateEta:cross.time,baselineFinishEta:end(reference).time,finishEta:end(reference).time,budgetMs:gatePriorityBudgetMs}};
 const r=opt.route,i=r.path.findIndex(p=>p.finished&&p.leg===0),path=r.path.slice(0,i+1);
 if(i<1||path.at(-1).time>gateDeadline+.01)return null;
 const a=await verifyFinal({path,partial:false,completedLegs:1,remaining:0},o);if(!a.checked)return null;
 return {route:{...fast,path,iso:[],risk:routeRisk(path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit},report:{...opt.report,status:'adopted',fastestGateEta:cross.time,selectedGateEta:path.at(-1).time,baselineFinishEta:end(reference).time,finishEta:end(r).time,budgetMs:gatePriorityBudgetMs}};
}

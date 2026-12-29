// Special-case challenger for suspicious Xmas Whale gate approaches.
// Neither the direction nor the original gate geometry is made a game rule.
import {distance,gateFraction,gatePoint,sailingBearing,targetPosition,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
import {sideNM} from './gate-direction-71740.js';
import {searchLeg} from './whale-gate-71810.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {repairExecutablePlan} from './commands-71750-rank71804.js';
import {polishWhaleGate} from './whale-turn-polish-71808.js';
import {polishWhaleLocked} from './whale-lock-polish-71808.js';
import {searchWhaleSuffix} from './whale-suffix-71808.js';
const H=3600000,M=60000,end=r=>r.path.at(-1),complete=r=>r?.path?.length>1&&!r.partial&&!!end(r).finished;
const eligible=o=>o?.whaleNextGate===true&&o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&o.targets[0].type==='gate'&&!o.targets[0].approachSide&&o.markSettings?.[0]?.passMode==='line'&&!!o.whaleFollow?.target;
export const gateClearance=o=>Math.min(.2,distance(o.targets[0].a,o.targets[0].b)*.08);
export const gateMargin=(r,o)=>Math.min(distance(end(r),o.targets[0].a),distance(end(r),o.targets[0].b));
function side(g,p){return Math.abs(sideNM(g,p))>1e-6?Math.sign(sideNM(g,p)):0;}
export function approachGeometry(r,o){
 const g=o.targets[0],initial=side(g,r.path[0]);let last=0;
 for(let i=r.path.length-2;i>=0&&!last;i--)last=side(g,r.path[i]);
 const firstOpposite=initial?r.path.find(p=>sideNM(g,p)*initial<-.05):null;
 return {initial,last,reverse:!!(initial&&last&&initial!==last),firstOpposite:firstOpposite?.time??null,marginNM:gateMargin(r,o)};
}
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
function append(prefix,c,z,g){
 const p=prefix.at(-1),path=prefix.slice();
 for(const [i,s] of z.samples.entries()){
  const done=i===z.samples.length-1&&z.finish;
  path.push({...s,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:s.hdg,leg:0,finished:done,gateCrossed:done,buoy:false,total:(p.total??0)+s.nm,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),g)))*R)});
 }
 return path;
}
function commands(p,g,o,w){
 const all=[],seen=new Set(),add=c=>{const k=c.mode==='TWA'?'T'+c.signed:'H'+c.h;if(!seen.has(k)){seen.add(k);all.push(c);}};
 if(o.steeringMode!=='heading')for(let s=-180;s<=180;s++)if(s%5===0||[34,35,36,109,110,111,149,150,151,175,176,179].includes(Math.abs(s)))add({mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s?p.actualHdg:norm(Math.round(w.twd-s))});
 if(o.steeringMode!=='twa')for(const f of [.005,.01,.015,.025,.05,.1,.2,.3,.5,.75,.9,.98,.99]){
  const h=Math.round(sailingBearing(p,gatePoint(g,f)));
  for(let delta=-3;delta<=3;delta++)add({mode:'HDG',h:norm(h+delta)});
 }
 return all;
}
// Local re-aiming is cheap and retains the actual fastest trajectory until
// the last maneuver. Check clearance against the REAL finite line.
async function safeLocal(base,o,progress){
 const g=o.targets[0],deadline=Math.min(o.maxTime,end(base).time+2*H),min=gateClearance(o),hits=[],seen=new Set();
 for(const minutes of [5,10,15,20,30,45,60,90,120,150,180,210,240,270,300,330,360,420,480,540,600,720,840,960,1080]){
  if(o.cancel?.())return null;
  const k=base.path.findIndex(p=>p.time>=end(base).time-minutes*M);
  if(k<0||k>=base.path.length-1||seen.has(k))continue;seen.add(k);
  const p=base.path[k],w=o.wind(p.lat,p.lon,p.time);if(!w)continue;
  for(const c of commands(p,g,o,w)){
   const z=integrateCommand(p,c,(deadline-p.time)/M,o.wind,o.boat,o.land,g,false);
   if(z?.finish&&Math.min(distance(z,g.a),distance(z,g.b))>=min)hits.push({k,c,t:z.time});
  }
  if(seen.size%6===0){progress({phase:'whale-approach-safety',tested:seen.size});await new Promise(r=>setTimeout(r,0));}
 }
 hits.sort((a,b)=>a.t-b.t);
 for(const h of hits.slice(0,20)){
  const p=base.path[h.k],z=integrateCommand(p,h.c,(deadline-p.time)/M,o.wind,o.boat,o.land,g,true);
  if(!z?.finish||!z.samples?.length)continue;
  const r=pack(append(base.path.slice(0,h.k+1),h.c,z,g),o),a=await verifyFinal(r,o);
  if(a.checked&&gateMargin(r,o)>=min)return r;
 }
 return null;
}
export async function challengeWhaleApproach(base,o,{progress=()=>{},search=searchLeg,refiners=[polishWhaleGate,polishWhaleLocked,searchWhaleSuffix]}={}){
 if(!eligible(o)||!complete(base)||!o.wind||o.avoid&&!o.land||o.cancel?.())return {route:base,candidates:[],report:null};
 const audited=await verifyFinal(base,o);if(!audited.checked)return {route:base,candidates:[],report:null};
 const initial=approachGeometry(base,o),min=gateClearance(o),g=o.targets[0],width=distance(g.a,g.b),baseEta=end(base).time;
 const longReverse=initial.reverse&&initial.firstOpposite!=null&&baseEta-initial.firstOpposite>2*H;
 if(initial.marginNM>=min&&!longReverse)return {route:base,candidates:[],report:null};
 const begun=Date.now(),report={status:'retained',baselineEta:baseEta,baseline:initial,minMarginNM:min,trials:[]},candidates=[];
 let best=initial.marginNM>=min?base:null;
 async function record(r,id){
  if(!complete(r)||o.cancel?.())return false;
  const a=await verifyFinal(r,o),s=approachGeometry(r,o),safe=a.checked&&s.marginNM>=min;
  report.trials.push({id,eta:end(r).time,checked:a.checked,safe,...s,reason:a.reason});
  if(safe){const v={...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};
   candidates.push(v);if(!best||end(v).time<end(best).time-1)best=v;
  }
  return a.checked;
 }
 async function refine(seed,id,heavy){
  if(!seed||!await record(seed,id)||!heavy)return;
  // A faster-but-close intermediate solution is permitted as a search seed,
  // never as the displayed safety winner. Keep each safe audited intermediate.
  let r=seed;
  for(const [i,fn] of refiners.entries()){
   if(o.cancel?.())break;
   try{progress({phase:'whale-approach-refine',branch:id,pass:i+1});const x=await fn(r,o,{progress});if(await record(x,id+'-refine-'+i)&&end(x).time<=end(r).time)r=x;}
   catch(e){report.trials.push({id:id+'-refine-'+i,checked:false,reason:String(e?.message??e)});}
  }
 }
 if(initial.marginNM<min)try{await refine(await safeLocal(base,o,progress),'local-safe',longReverse||initial.marginNM<.02);}catch(e){report.trials.push({id:'local-safe',checked:false,reason:String(e?.message??e)});}
 if(longReverse&&baseEta-base.path[0].time>6*H&&!o.cancel?.()){
  // Re-open far enough BEFORE the extended gate-line crossing. The north/
  // start-side requirement is applied exclusively to this challenger search,
  // not to actual race validity or to the unrestricted incumbent.
  const backwards=(baseEta-(initial.firstOpposite??baseEta))/H;
  const hours=Math.max(18,Math.ceil(backwards+4));
  const k=base.path.findIndex(p=>p.time>=baseEta-hours*H);
  if(k>=0&&k<base.path.length-1){
   const f=Math.min(.09,Math.max(.015,min/width)),sub={...g,a:gatePoint(g,f),b:gatePoint(g,1-f),approachSide:initial.initial};
   const profile={id:'whale-direct-approach',step:12,bin:.07,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:180};
   try{
    progress({phase:'whale-approach-direct',window:hours});
    const z=await search(base.path[k],sub,{...o,maxTime:Math.min(o.maxTime,baseEta+4*H)},0,profile,progress);
    if(z?.reached){let r=pack(base.path.slice(0,k+1).concat(z.path.slice(1)),o);
     if(!(await verifyFinal(r,o)).checked)r=await repairExecutablePlan(r,{...o,etaFirst:true});
     await refine(r,'direct-'+hours+'h',true);
    }
   }catch(e){report.trials.push({id:'direct-'+hours+'h',checked:false,reason:String(e?.message??e)});}
  }
 }
 if(o.cancel?.())return {route:base,candidates:[],report:null};
 report.status=!best?'warning':best===base?'retained':'adopted';report.selectedEta=end(best??base).time;report.selected=approachGeometry(best??base,o);report.elapsedMs=Date.now()-begun;
 return {route:best??base,candidates,report};
}

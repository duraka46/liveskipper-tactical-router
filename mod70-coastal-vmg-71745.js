// Challenge a verified strong-wind beating approach with an independent
// first-gate search. Keep the existing MOD70 search and polar physics.
import {resolveCorridors} from './strategic-window-71743.js';
import {displayedGroups,commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {bestVMG,speed,diff,distance,integrateCommand,sailingBearing,targetPosition,R,routeRisk,lonNorm,norm} from './core-71740.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const margin=(p,g)=>g?.type==='gate'?Math.min(distance(p,g.a),distance(p,g.b)):Infinity;
const required=g=>g?.type==='gate'?Math.min(.1,distance(g.a,g.b)*.1):0;
export function coastalVMGWindow(base,o){
 if(o.boat?.name!=='MOD70'||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!o.land||!base?.commandAudit?.checked||base.partial||o.targets?.[0]?.type!=='gate')return null;
 const p=base.path,end=p.findIndex(n=>n.finished),a=p[0],b=p[end];
 if(end<=0||b.time-a.time<2*H||b.time-a.time>18*H||distance(a,b)<25)return null;
 let sides=new Set(),deficit=0,strongMinutes=0,turns=0,lastSide=null;
 for(const g of displayedGroups(p).filter(g=>g.leg===0)){
  const s=p[Math.floor((g.first+g.last)/2)],w=o.wind(s.lat,s.lon,s.time);if(!w||w.tws<25)continue;
  const h=s.actualHdg??s.hdg,twa=diff(h,w.twd);if(twa<25||twa>80)continue;
  const optimum=bestVMG(w.tws,o.boat).up;if(!optimum.v)continue;
  const ratio=speed(w.tws,twa,o.boat)*Math.cos(twa*R)/optimum.v,side=Math.sign(lonNorm(h-w.twd));
  const minutes=(g.end.time-g.start.time)/M;strongMinutes+=minutes;sides.add(side);
  if(lastSide!==null&&lastSide!==side)turns++;lastSide=side;
  if(minutes>=10)deficit=Math.max(deficit,1-ratio);
 }
 if(sides.size<2||turns<2||strongMinutes<90||deficit<.045)return null;
 return {leg:0,index:0,end,turns,strongMinutes,deficit};
}
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
function append(head,p,c,z,leg,goal){
 for(const [i,x] of z.samples.entries()){
  const done=z.finish&&i===z.samples.length-1,prev=i?z.samples[i-1]:p;
  head.push({...x,hdg:c.h,actualHdg:x.hdg,mode:c.mode,signed:c.signed,leg,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,total:(p.total??0)+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R)});
 }
}
function result(path,o){return {path:recount(path),partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};}
// Small changes to the crossing must be real commands and the entire tail
// must be re-sailed. Never move a gate or snap a candidate onto its line.
async function repairCrossing(seed,o,leg){
 const path=seed.path,goal=o.targets[leg],g=displayedGroups(path).filter(x=>x.leg===leg).at(-1);
 if(!g?.end.finished||goal.type!=='gate')return [];
 if(margin(g.end,goal)>=required(goal)-1e-8)return [seed];
 const start=g.start,end=g.end,launchWind=o.wind(start.lat,start.lon,start.time);if(!launchWind)return [];
 const c0=g.mode==='TWA'?{mode:'TWA',signed:path[g.first].signed,h:norm(Math.round(launchWind.twd-path[g.first].signed))}:{mode:'HDG',h:Math.round(path[g.first].hdg)},rows=[];
 const limit=Math.min(o.maxTime,end.time+2*H);
 for(const offset of [-1,1,-2,2,-3,3,-4,4,-5,5]){
  const c=c0.mode==='TWA'?{mode:'TWA',signed:c0.signed+offset,h:norm(Math.round(launchWind.twd-c0.signed-offset))}:{mode:'HDG',h:norm(c0.h+offset)};
  const z=integrateCommand(start,c,(limit-start.time)/M,o.wind,o.boat,o.land,goal,true);
  if(z?.finish&&z.samples?.length&&margin(z,goal)>=required(goal)-1e-8)rows.push({c,z});
 }
 rows.sort((a,b)=>a.z.time-b.z.time);const out=[];
 for(const {c,z} of rows.slice(0,3)){
  if(o.cancel?.())return [];
  const head=path.slice(0,g.first);append(head,start,c,z,leg,goal);
  const cross=head.at(-1);
  if(leg<o.targets.length-1){
   const next=leg+1,shift=cross.time-end.time,tailOpts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(next)};
   const tailSeed={path:[{...pos(cross),time:cross.time,total:0},...path.slice(g.last+1).map(x=>({...x,leg:x.leg-next,time:x.time+shift,total:x.total-end.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
   const t=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});if(!t)continue;
   head.push(...t.path.slice(1).map(x=>({...x,leg:x.leg+next,total:cross.total+x.total})));
  }
  out.push(result(head,o));
 }
 return out;
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeCoastalVMG(base,o,{scenarios=[],progress=()=>{},solver=resolveCorridors}={}){
 const w=coastalVMGWindow(base,o);if(!w)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,deficit:w.deficit,turns:w.turns,tested:0,verified:0,trials:[]},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;old.push({s,p});}
 }
 progress({phase:'mod70-coastal-vmg',tested:0,total:1});
 let raw=[];try{raw=await solver(base,o,w);}catch{}
 let winner=base;
 for(const item of raw??[]){
  if(o.cancel?.())return base;
  if(!item?.path?.length||item.partial||item.path.filter(p=>p.finished).length!==o.targets.length)continue;
  let rows=[item];
  // Retain full-gate search, but solve a genuine interior crossing when
  // a candidate clips a buoy. Reuse unchanged later holds only if feasible.
  for(let leg=0;leg<o.targets.length;leg++){
   const next=[];for(const r of rows)try{next.push(...await repairCrossing(r,o,leg));}catch{}
   rows=next.sort((a,b)=>eta(a)-eta(b)).slice(0,3);if(!rows.length)break;
  }
  for(const r of rows){
   if(o.cancel?.())return base;report.tested++;
   const row={eta:eta(r),gainMs:eta(base)-eta(r)};report.trials.push(row);
   try{
    if(distance(r.path[0],o.start)>.00001||Math.abs(r.path[0].time-o.departure)>1||!r.path.slice(1).every(p=>p.mode==='TWA'?Number.isInteger(p.signed):Number.isInteger(p.hdg))||r.path.filter(p=>p.finished).some((p,i)=>margin(p,o.targets[i])<required(o.targets[i])-1e-8)){row.status='invalid';continue;}
    if(!betterManeuver(r,winner,base).accept){row.status='not-faster-or-steering';continue;}
    const a=await auditPrintedSchedule(r,o),gate=checkGateDirections(r,o.targets);
    if(!a.checked||!a.landChecked||!gate.ok||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
    let ok=true;for(const {s,p} of old){const t=await replay(r,o,s);if(!t||t.eta>p.eta){ok=false;break;}}
    if(!ok){row.status='adaptive-guard';continue;}
    row.status='verified';report.verified++;
    const {rawRoute,optimizationCandidates,searchAlternatives,...meta}=winner;
    winner={...meta,...r,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:gate,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(r)-eta(base)}};
   }catch{row.status='failed';}
  }
 }
 if(o.cancel?.())return base;report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';return {...winner,coastalVMG:report};
}

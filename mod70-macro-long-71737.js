// Long-cadence MOD70 challenger (55-minute open-water holds, 144 lanes, three gate branches). Sail integer commands in meaningful
// holds, preserve lateral corridors, then audit the actual command schedule.
// No changes to the common polar, weather or integration model.
import {distance,sailingBearing,routeRisk,norm,diff,lonNorm,R,speed,bestVMG,integrateCommand,targetPosition,gateFraction,gatePoint} from './core-71714.js';
import {auditPrintedSchedule,repairExecutablePlan} from './commands-71715.js';
import {stabilizeRoute} from './stability-716.js';
import {hasReference} from './reference-714.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
const H=3600000,MIN=60000,eta=r=>r.path.at(-1).time;
export const macroPolicy=Object.freeze({beam:144,interval:55,angle:15,arrivalLayers:2,minDistance:100,minGateClearance:.10,branches:3});
const clearance=(p,g)=>Math.min(distance(p,g.a),distance(p,g.b));
const safeGate=(p,g)=>clearance(p,g)>=Math.min(macroPolicy.minGateClearance,distance(g.a,g.b)*.1)-1e-8;
const pos=p=>({lat:p.lat,lon:p.lon});
const headingKey=c=>c.mode==='TWA'?'T'+c.signed:'H'+c.h;
function commands(p,w,goal,o,cache){
 const b=o.boat,aim=targetPosition(p,goal),direct=sailingBearing(p,aim),out=new Map();
 function add(h){if(!Number.isFinite(h))return;h=norm(Math.round(h));out.set('H'+h,{h,mode:'HDG'});}
 // Coarse full-circle choices retain both tacks plus reaching routes.
 for(let h=0;h<360;h+=macroPolicy.angle)add(h);
 add(p.actualHdg??p.hdg);
 for(let d of [0,-5,5,-10,10])add(direct+d);
 const key=Math.round(w.tws*10);let opt=cache.get(key);if(!opt){opt=bestVMG(key/10,b);cache.set(key,opt)}
 for(const s of [-1,1])for(const a of [opt.up.a,opt.up.a+6,opt.down.a,opt.down.a-6])add(w.twd+s*a);
 // Directional VMG, not only upwind/downwind VMG; retain both sides.
 let best=[null,null];
 for(let h=0;h<360;h+=3){
  const v=speed(w.tws,diff(h,w.twd),b)*Math.cos(diff(h,direct)*R),i=lonNorm(h-w.twd)>0?1:0;
  if(!best[i]||v>best[i].v)best[i]={h,v};
 }
 for(const v of best.filter(Boolean))for(const d of [0,-2,2,-5,5])add(v.h+d);
 if(goal.type==='gate')for(const f of [0,.5,1])add(sailingBearing(p,gatePoint(goal,f)));
 if(o.steeringMode==='auto'){
  const addT=(s)=>{s=lonNorm(Math.round(s));if(Math.abs(s)<=b.dead)return;out.set('T'+s,{mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s?(p.actualHdg??norm(Math.round(w.twd-s))):norm(Math.round(w.twd-s))})};
  for(const a of [opt.up.a,opt.up.a+8,opt.down.a,opt.down.a-8])for(let s of [-1,1])addT(s*a);
  for(const v of best.filter(Boolean))addT(w.twd-v.h);
  if(p.mode==='TWA')addT(p.signed);
 }
 return [...out.values()];
}
function select(pool,origin,goal,cap,cell,elapsedHours){
 const aim=targetPosition(origin,goal),axis=sailingBearing(origin,aim),dedup=new Map();
 for(const n of pool){const k=Math.round(n.lat*60/cell)+','+Math.round(n.lon*Math.cos(n.lat*R)*60/cell)+','+(n.mode==='TWA'?'T':'H')+Math.floor((n.mode==='TWA'?n.signed:n.hdg)/30),old=dedup.get(k);if(!old||n.score<old.score)dedup.set(k,n);}
 const sorted=[...dedup.values()].sort((a,b)=>a.score-b.score),chosen=[],used=new Set();
 const add=n=>{if(!used.has(n)&&chosen.length<cap){used.add(n);chosen.push(n)}};
 // Half the beam with conventional distance/ETA; half across actual
 // cross-track lanes. This protects early side choices from greedy pruning.
 for(const n of sorted.slice(0,Math.floor(cap*.48)))add(n);
 const bins=new Map(),width=Math.max(7,Math.min(45,5+elapsedHours*1.1));
 for(const n of sorted){const along=distance(origin,n),cross=along*Math.sin(lonNorm(sailingBearing(origin,n)-axis)*R),k=Math.round(cross/width);const a=bins.get(k)||[];if(a.length<8){a.push(n);bins.set(k,a)}}
 const lanes=[...bins.values()].sort((a,b)=>a[0].score-b[0].score);
 for(let rank=0;rank<8&&chosen.length<cap;rank++)for(const lane of lanes)if(lane[rank])add(lane[rank]);
 for(const n of sorted){if(chosen.length>=cap)break;add(n);}
 return chosen;
}
function unpack(node,start,goal,o){
 const chain=[];for(let p=node;p.parent;p=p.parent)chain.push(p);chain.reverse();
 let path=[{...start,time:start.time,total:0}],lastKey=null,count=0,lastTurn=start.time;
 for(const n of chain){const p=path.at(-1),c=n.command,k=headingKey(c);if(k!==lastKey){count++;lastTurn=p.time;lastKey=k;}
  const z=integrateCommand(p,c,n.minutes,o.wind,o.boat,o.land,goal,true);
  if(!z?.samples?.length||z.finish!==n.finished)return null;
  for(let i=0;i<z.samples.length;i++){
   const s=z.samples[i],ended=z.finish&&i===z.samples.length-1;
   path.push({...s,mode:c.mode,hdg:c.h,actualHdg:s.hdg,...(c.mode==='TWA'?{signed:c.signed}:{}),leg:0,finished:ended,gateCrossed:ended&&goal.type==='gate',buoy:ended&&!!goal.buoy,total:p.total+s.nm,commands:count,lastTurn,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(s,targetPosition(s,goal)))*R)});
  }
 }
 return {path,partial:false,completedLegs:1,remaining:0,iso:[]};
}
export async function macroLeg(o,{limit=macroPolicy.beam,progress=()=>{},arrivalLayers=macroPolicy.arrivalLayers}={}){
 const goal=o.targets[0];if(!goal||goal.type!=='gate')return [];
 const start={...pos(o.start),time:o.departure,total:0},initialDist=distance(start,targetPosition(start,goal)),cache=new Map();
 if(initialDist<macroPolicy.minDistance)return [];
 let front=[start],arrivals=[],firstLayer=null,layer=0,lastYield=Date.now();
 const stop=o.maxTime,beam=Math.max(24,limit);
 while(front.length&&front[0].time<stop-1000){
  if(o.cancel?.())return [];
  const now=front[0].time,remaining=Math.min(...front.map(p=>distance(p,targetPosition(p,goal)))),dt=Math.min(macroPolicy.interval,remaining<10?10:remaining<28?20:remaining<60?30:macroPolicy.interval,Math.floor((stop-now)/MIN/10)*10);
  if(dt<10)break;
  const pool=[];
  for(const p of front){
   const w=o.wind(p.lat,p.lon,p.time);if(!w)continue;
   for(const c of commands(p,w,goal,o,cache)){
    const z=integrateCommand(p,c,dt,o.wind,o.boat,o.land,goal,false,w);if(!z?.first||z.time>stop||z.nm<.01)continue;
    const k=headingKey(c),n={lat:z.lat,lon:z.lon,time:z.time,total:p.total+z.nm,parent:p,command:c,minutes:dt,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:z.last.hdg,finished:z.finish,count:(p.count??0)+(k!==p.key?1:0),key:k};
    if(z.finish){if(safeGate(n,goal)){arrivals.push(n);if(firstLayer===null)firstLayer=layer;}continue;}
    const aim=targetPosition(n,goal),d=distance(n,aim),h=sailingBearing(n,aim);
    // Forecast potential is a small nonnegative penalty; don't chase strong
    // wind blindly, maximize angle-adjusted VMG instead.
    const look=Math.min(3,d/18),v=o.wind(n.lat,n.lon,n.time+look*H);
    let future=0;if(v){for(let off=-90;off<=90;off+=15)future=Math.max(future,speed(v.tws,diff(h+off,v.twd),o.boat)*Math.cos(off*R));}
    n.score=d+Math.min(25,d*.1)*(1-Math.min(1,future/25))+n.count*.08;
    pool.push(n);
   }
   if(Date.now()-lastYield>60){await new Promise(r=>setTimeout(r,0));lastYield=Date.now();if(o.cancel?.())return [];}
  }
  if(firstLayer!==null&&layer-firstLayer>=arrivalLayers)break;
  front=select(pool,start,goal,beam,dt<=20?1.2:3,(now-start.time)/H);layer++;
  if(layer%5===0)progress({phase:'mod70-macro',tested:layer,total:null,remaining,frontier:front.length});
 }
 // Pick early arrivals separately by gate thirds and exact time; audit only
 // a bounded shortlist. Paths are re-integrated, never fabricated.
 arrivals.sort((a,b)=>a.time-b.time||a.count-b.count);
 const list=[],seen=new Set();for(const n of arrivals){const k=Math.max(0,Math.min(2,Math.floor(gateFraction(n,goal)*3)));if(seen.has(k))continue;seen.add(k);list.push(n);if(list.length>=3)break;}
 for(const n of arrivals){if(list.length>=6)break;if(list.every(x=>Math.abs(x.time-n.time)>MIN||distance(x,n)>.2))list.push(n)}
 const ret=[];
 for(const n of list){let r=unpack(n,start,goal,o);if(!r)continue;let a=await auditPrintedSchedule(r,o);if(!a.checked){const repaired=await repairExecutablePlan(r,o);if(!repaired)continue;r=repaired;a=await auditPrintedSchedule(r,o);}
  if(a.checked&&(!o.avoid||a.landChecked)&&a.marks===1&&a.maxDriftNM<=.01&&safeGate(r.path.at(-1),goal))ret.push({...r,commandAudit:a});
 }
 return ret.sort((a,b)=>eta(a)-eta(b));
}

export function macroEligible(base,o){
 if(o.boat?.name!=='MOD70'||!hasReference()||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!o.targets?.length||o.targets.length>4||!o.targets.every(g=>g.type==='gate'&&g.a&&g.b))return false;
 if(!base?.path?.length||!Number.isFinite(o.departure)||!Number.isFinite(o.maxTime)||!o.start||distance(o.start,targetPosition(o.start,o.targets[0]))<macroPolicy.minDistance)return false;
 // Small intervening legs and special waypoint geometry stay with the
 // established route engine. Long single-leg races remain eligible.
 for(let i=1;i<o.targets.length;i++){const a=gatePoint(o.targets[i-1],.5);if(distance(a,targetPosition(a,o.targets[i]))<macroPolicy.minDistance)return false;}
 return true;
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
function stitch(prefix,part,leg){
 if(!prefix.length)return part.path;
 const a=prefix.at(-1),b=part.path[0];
 return prefix.concat(part.path.slice(1).map(p=>({...p,leg,total:a.total+p.total,commands:(a.commands??0)+(p.commands??0)})));
}
function chooseBranches(rows,goal,cap){
 const sorted=rows.slice().sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time),out=[];
 if(!sorted.length)return out;out.push(sorted[0]);
 // Protect a meaningfully different crossing geometry or time, not only
 // the fastest gate. The final choice always uses the finish ETA.
 const a=sorted[0].path.at(-1);for(const q of sorted.slice(1)){if(out.length>=cap)break;const p=q.path.at(-1);if(out.every(r=>distance(p,r.path.at(-1))>=.05||Math.abs(p.time-r.path.at(-1).time)>=MIN))out.push(q);}
 for(const q of sorted)if(out.length<cap&&!out.includes(q))out.push(q);
 return out;
}
export async function challengeMacro(base,o,{scenarios=[],progress=()=>{},legSolver=macroLeg}={}){
 if(!macroEligible(base,o))return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,legs:[],verified:0},prior=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2||base.partial||!base.commandAudit?.checked)return base;
  for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;prior.push({s,p});}
 }
 let states=[{path:[{...pos(o.start),time:o.departure,total:0}]}],winner=base;
 try{
  for(const [leg,goal] of o.targets.entries()){
   const next=[];let tested=0;
   for(const state of states){
    if(o.cancel?.())return base;const p=state.path.at(-1),opts={...o,start:pos(p),departure:p.time,targets:[goal]};
    const rows=await legSolver(opts,{progress:p=>progress({...p,leg:leg+1,legs:o.targets.length,branch:tested+1,branches:states.length})});tested++;
    for(const q of rows){const path=stitch(state.path,q,leg);next.push({path,partial:false,completedLegs:leg+1,remaining:0,iso:[]});}
   }
   report.legs.push({leg:leg+1,branches:tested,arrivals:next.length});
   if(!next.length)return {...base,macroSearch:{...report,elapsedMs:Date.now()-begun}};
   states=leg+1===o.targets.length?next:chooseBranches(next,goal,macroPolicy.branches);
  }
  states.sort((a,b)=>eta(a)-eta(b));
  for(const q of states){
   if(o.cancel?.())return base;
   const complete=winner.commandAudit?.checked&&!winner.partial&&(winner.completedLegs===o.targets.length||winner.path.filter(p=>p.finished).length===o.targets.length);
   if(complete&&!betterManeuver(q,winner,base).accept)continue;
   if(q.path.filter(p=>p.finished).some((p,i)=>!safeGate(p,o.targets[i])))continue;
   if(distance(q.path[0],o.start)>.00001||Math.abs(q.path[0].time-o.departure)>1)continue;
   const a=await auditPrintedSchedule(q,o);
   if(!a.checked||(o.avoid&&!a.landChecked)||a.marks!==o.targets.length||a.maxDriftNM>.01)continue;
   let ok=true;for(const {s,p} of prior){const r=await replay(q,o,s);if(!r||r.eta>p.eta){ok=false;break;}}
   if(!ok)continue;
   report.verified++;
   winner={...base,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }
 }catch{}
 // The coarse independent candidate is already executable. Simplification
 // is optional and can never replace it with an unaudited or slower path.
 if(winner!==base&&!o.cancel?.())try{
  const raw={path:winner.path,partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};
  const simplified=await stabilizeRoute(raw,o);
  if(simplified.path!==raw.path){
   const q=await repairExecutablePlan(simplified,o)??await repairExecutablePlan(simplified,o,{wide:true});
   if(q&&betterManeuver(q,winner,winner).accept&&q.path.filter(p=>p.finished).every((p,i)=>safeGate(p,o.targets[i]))&&distance(q.path[0],o.start)<=.00001&&Math.abs(q.path[0].time-o.departure)<=1){
    const a=await auditPrintedSchedule(q,o);
    let ok=a.checked&&(!o.avoid||a.landChecked)&&a.marks===o.targets.length&&a.maxDriftNM<=.01;
    for(const {s,p} of prior){const r=await replay(q,o,s);if(!r||r.eta>p.eta){ok=false;break;}}
    if(ok){report.simplification={savedMs:eta(winner)-eta(q),from:winner.commandAudit.groups,to:a.groups};winner={...winner,path:q.path,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};}
   }
  }
 }catch{}
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 if(winner!==base){report.gateTimes=winner.path.filter(p=>p.finished).map(p=>p.time);report.scenarios=[];for(const s of scenarios.slice(0,-1)){const r=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:r?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 return {...winner,macroSearch:report};
}

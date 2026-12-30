// Xmas Whale only: independently searched spatial bands and exact polar peaks.
// The existing solver and all other classes retain their original pipeline.
import {distance,sailingBearing,targetPosition,gatePoint,lonNorm,norm,diff,R,integrateCommand,routeRisk,speed} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {sideNM} from './gate-direction-71740.js';
const MIN=60000, H=60*MIN;
const isWhale=o=>o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true;
const end=r=>r.path.at(-1), marks=r=>r.path.filter(p=>p.finished);
const sign=s=>lonNorm(Math.round(s));
const rem=(p,g)=>g?distance(p,targetPosition(p,g)):0;
function commandList(p,w,goal,o,profile){
 const out=[],seen=new Set(),mode=o.steeringMode??'auto',twa=mode!=='heading',hdg=mode!=='twa';
 const addT=s=>{s=sign(s);if(profile.noTree150&&Math.abs(s)>=145&&Math.abs(s)<=165)return;if(seen.has('T'+s))return;seen.add('T'+s);out.push({mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s?p.actualHdg:norm(Math.round(w.twd-s))});};
 const addH=h=>{h=norm(Math.round(h));if(profile.noTree150&&diff(w.twd,h)>=145&&diff(w.twd,h)<=165)return;if(seen.has('H'+h))return;seen.add('H'+h);out.push({mode:'HDG',h});};
 // The reference whale polar has very narrow local maxima (35/110/180),
 // plus a secondary downwind maximum around 150. Search both tacks and
 // integer neighbors, not only the generic global VMG extremum.
 const peakAngles=[-35,35,-110,110,-180,-150,150,-34,34,-109,109,-36,36,-111,111,-149,149,-151,151,-179,179,-178,178,-175,175];
 if(profile.extra)peakAngles.push(-176,176,-177,177,-174,174,-173,173);
 if(profile.extra&&o.boat.sail==='Xmas Tree')peakAngles.push(0,-1,1,-2,2,-89,89,-90,90,-130,130);
 // Game rounding may move a commanded peak slightly off the true polar
 // maximum. Include integer neighbors on BOTH sides of every useful peak.
 const aim=sailingBearing(p,targetPosition(p,goal));
 const local=peakAngles.map(s=>({s,vmg:speed(w.tws,Math.abs(s),o.boat)*Math.cos(diff(w.twd-s,aim)*R)})).sort((a,b)=>b.vmg-a.vmg);
 // Keep each distinct physical corridor, including non-VMG-optimal
 // headings; the additional VMG candidates cannot squelch other peaks.
 if(profile.vmg){
  for(const {s} of local.slice(0,4)){if(twa)addT(s);if(hdg)addH(w.twd-s);}
  // Probe true instantaneous maximum VMG (integer angles); memoizable
  // with the narrow polar set, avoid expensive scans over 360° per node.
  for(const {s} of local.slice(0,2)){if(twa){addT(s-2);addT(s+2);}if(hdg){addH(w.twd-s-1);addH(w.twd-s+1);}}
 }

 if(twa){for(const s of peakAngles)addT(s);if(p.mode==='TWA')addT(p.signed);}
 if(hdg&&(!twa||rem(p,goal)<100)){for(const s of peakAngles)addH(w.twd-s);}
 const center=goal.type==='gate'?gatePoint(goal,.5):goal;
 const east=Math.abs(lonNorm(center.lon-p.lon))<4,near=rem(p,goal)<240;
 // The wide longitude/latitude band search handles either principal axis.
 // Near the target also aim at different points of the whole gate.
 if(east||near||Math.abs(center.lat-p.lat)<.5){
  const aims=goal.type==='gate'?[.1,.5,.9].map(f=>gatePoint(goal,f)):[goal];
  for(const a of aims){const h=sailingBearing(p,a),s=sign(w.twd-h);
   if(twa){addT(s);if(rem(p,goal)<60){addT(s-1);addT(s+1);}}
   if(hdg||goal.type!=='gate'&&rem(p,goal)<25)addH(h);
  }
 }
 return out;
}
function geometry(start,goal,profile){
 const center=goal.type==='gate'?gatePoint(goal,.5):goal;
 const deltaLon=lonNorm(center.lon-start.lon),endLon=start.lon+deltaLon;
 const east=Math.abs(deltaLon)*Math.cos((center.lat+start.lat)*R/2)>Math.abs(center.lat-start.lat);
 if(profile.rotated){
  // Use projected along-route and cross-route coordinates, not only
  // longitude or latitude. This measures useful progress toward the gate,
  // while preserving independent corridors on both sides.
  const cos=Math.max(.08,Math.cos((center.lat+start.lat)*R/2));
  const dx=deltaLon*cos,dy=center.lat-start.lat,len=Math.hypot(dx,dy)||1e-8,theta=(profile.rotate??0)*R,ux=(dx*Math.cos(theta)-dy*Math.sin(theta))/len,uy=(dx*Math.sin(theta)+dy*Math.cos(theta))/len;
  const xy=p=>[lonNorm(p.lon-start.lon)*cos,p.lat-start.lat];
  const along=p=>{const [x,y]=xy(p);return x*ux+y*uy;};
  const row=p=>{const [x,y]=xy(p);return -x*uy+y*ux;};
  const edge=goal.type==='gate'?Math.max(along(goal.a),along(goal.b)):along(center);
  const width=Math.min(profile.width??11,Math.max(1,len*.40));
  return {center,east,direction:1,along,row,allowed:p=>Math.abs(row(p))<=width&&along(p)<=edge+.5&&along(p)>-Math.max(1,len*.15)};
 }
 const direction=east?Math.sign(deltaLon)||1:Math.sign(center.lat-start.lat)||1;
 const unwrapped=p=>start.lon+lonNorm(p.lon-start.lon);
 // Keep independent cross-track bands far beyond the incumbent's geometry.
 // Profiles deliberately cover opposite sides; clipping at the actual
 // available weather grid is handled by wind(), never invented wind.
 const lo=profile.mirrored?4:10,hi=profile.mirrored?10:4;
 const minLat=Math.max(-88,Math.floor(Math.min(start.lat,center.lat)-lo));
 const maxLat=Math.min(88,Math.floor(Math.max(start.lat,center.lat)+hi));
 const minLon=Math.floor(Math.min(start.lon,endLon)-10),maxLon=Math.ceil(Math.max(start.lon,endLon)+5);
 const limit=east?endLon:center.lat,margin=goal.type==='gate'?Math.max(.05,east?Math.abs(lonNorm(goal.a.lon-goal.b.lon)):.5*Math.abs(goal.a.lat-goal.b.lat)):.1;
 return {
  center,east,direction,
  row:p=>east?p.lat:unwrapped(p),
  along:p=>east?unwrapped(p):p.lat,
  allowed:p=>{
   const l=unwrapped(p);
   if(east){if(p.lat<minLat||p.lat>maxLat)return false;}
   else if(l<minLon||l>maxLon||p.lat<minLat||p.lat>maxLat)return false;
   // Do not discard the approach to a slanted gate; actual crossing and
   // directed side are adjudicated by the integration kernel.
   return direction*((east?l:p.lat)-limit)<=margin;
  }
 };
}
function materialize(chain,start,goal,o,leg){
 let p={...start},path=[p];
 for(const node of chain){
  const z=integrateCommand(p,node.cmd,(node.time-p.time)/MIN+(node.finished?2:0),o.wind,o.boat,o.land,goal,true);
  if(!z?.samples?.length||z.finish!==node.finished)return null;
  let total=p.total??0;
  for(const [i,s] of z.samples.entries()){
   const done=z.finish&&i===z.samples.length-1;
   path.push({...s,mode:node.cmd.mode,signed:node.cmd.signed,hdg:node.cmd.h,actualHdg:s.hdg,leg,finished:done,gateCrossed:done&&(goal.type==='gate'||!!goal.buoy),buoy:done&&!!goal.buoy,total:total+s.nm,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),goal)))*R)});
  }
  p=path.at(-1);
 }
 return path;
}
export async function searchLeg(start,goal,o,leg,profile,progress){
 const geometryInfo=geometry(start,goal,profile),{row,along,allowed,direction,center}=geometryInfo;
 const d=distance(start,center),speedFactor=o.boat.simulationSpeed??1;
 // Coarse ocean bands are refined automatically on shorter legs. A 20 min
 // ocean search and independent 30 min challenger use the same 2 min TWA
 // physics kernel. No time-based timeout influences the result.
 const short=d<100,medium=d<500;
 const dt=short?Math.min(profile.step,5):medium?Math.min(profile.step,10):profile.step;
 const bin=short?Math.min(profile.bin,.025):medium?Math.min(profile.bin,.08):profile.bin;
 const keep=profile.keep;
 // Keep a finite deterministic number of cross-track bands, scaled only by
 // geometry and profile; allow additional width in long ocean legs.
 const cap=profile.cap??(short?240:medium?480:900);
 let front=[start],best=null,viable=start,iteration=0,tested=0,lastYield=Date.now();
 while(front.length&&front[0].time<o.maxTime&&!best){
  if(o.cancel?.())return null;
  const step=Math.min(dt/Math.max(1,speedFactor),(o.maxTime-front[0].time)/MIN);
  if(step<1e-6)break;
  const cells=new Map(),arrivals=[];
  for(const p of front){
   if(o.cancel?.())return null;
   const w=o.wind(p.lat,p.lon,p.time);if(!w)continue;
   for(const cmd of commandList(p,w,goal,o,profile)){
    tested++;
    const z=integrateCommand(p,cmd,step,o.wind,o.boat,o.land,goal,false,w);
    if(!z?.first||z.time>o.maxTime+1)continue;
    const node={lat:z.lat,lon:z.lon,time:z.time,total:(p.total??0)+z.nm,parent:p,cmd,actualHdg:z.last.hdg,mode:cmd.mode,signed:cmd.signed,finished:z.finish};
    if(z.finish){arrivals.push(node);continue;}
    if(!allowed(z))continue;
    if(profile.approachCorridor&&goal.approachSide&&rem(z,goal)<=profile.approachCorridor&&sideNM(goal,z)*goal.approachSide<-.001)continue;
    const y=Math.floor(row(z)/bin),x=Math.floor(along(z)/(bin*1.1)),key=y+','+x;
    const projected=z.bsp*Math.cos(diff(z.last.hdg,sailingBearing(z,targetPosition(z,goal)))*R);
    node.score=direction*along(z)+.007*(node.mode===p.mode&&node.signed===p.signed?1:0)+(profile.vmgWeight??0)*projected/60;

    const old=cells.get(key);if(!old||node.score>old.score)cells.set(key,node);
   }
   if(Date.now()-lastYield>70){await new Promise(r=>setTimeout(r,0));lastYield=Date.now();}
  }
  if(arrivals.length){best=arrivals.sort((a,b)=>a.time-b.time)[0];break;}
  if(!cells.size)break;
  const bands=new Map();
  for(const n of cells.values()){
   const k=Math.floor(row(n)/bin);if(!bands.has(k))bands.set(k,[]);bands.get(k).push(n);}
  front=[];
  for(const q of bands.values()){q.sort((a,b)=>b.score-a.score);front.push(...q.slice(0,keep));}
  if(front.length>cap){
   // Take one best node from as many separate rows as possible before
   // adding additional nodes; never collapse to a single direct corridor.
   const sorted=[...bands.values()].sort((a,b)=>rem(a[0],goal)-rem(b[0],goal));
   front=[];for(let i=0;i<keep&&front.length<cap;i++)for(const band of sorted){if(i<band.length&&front.length<cap)front.push(band[i]);}
  }
  while(front.length&&front[0].time>o.maxTime+1)front.shift();
  if(front.length)viable=front.reduce((a,b)=>rem(a,goal)<=rem(b,goal)?a:b);
  iteration++;
  if(iteration%12===0)progress({phase:'whale-search',profile:profile.id,leg,remaining:rem(viable,goal),tested,frontier:front.length});
 }
 const reached=!!best;best??=viable;
 if(best===start)return null;
 const chain=[];for(let p=best;p.parent;p=p.parent)chain.push(p);chain.reverse();
 const path=materialize(chain,start,goal,o,leg);
 return path?{path,reached,tested,iterations:iteration}:null;
}

// Compare against the already verified 7.17.91 route, never replace by a
// slower/infeasible one. The new pass may revisit the previous gate instead
// of permanently freezing its crossing location.
import {whaleBetter} from './whale-vmg-71791.js';
const priorProfile={id:'gate-rot30',step:30,bin:.25,keep:4,vmg:true,vmgWeight:.04,rotated:true};
const afterProfile={id:'gate-exit-rot20',step:20,bin:.18,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true};
const angleProfile={...afterProfile,id:'angle-corridor',rotate:-15};
const prefixAt=(base,n,o)=>n>0?base.path.slice(0,base.path.indexOf(marks(base)[n-1])+1):[{...o.start,time:o.departure,total:0}];
function gateExit(prefix,g,next,o,leg){
 const a=prefix.at(-1),prev=prefix.at(-2);
 if(g.type!=='gate')return prefix;
 const approach=Math.sign(sideNM(g,prev));
 if(!approach)return null;
 const cmd=a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:a.actualHdg}:{mode:'HDG',h:a.hdg};
 // Keep actual incoming command for short periods to physically clear the
 // gate line, not snap the boat to a new point. The audit demands exit-side
 // movement, and crossing timings remain the previous leg's actual timing.
 for(const minutes of [2,4,6,8,10]){
  if(a.time+minutes*MIN>o.maxTime||o.cancel?.())return null;
  const z=integrateCommand(a,cmd,minutes,o.wind,o.boat,o.land,null,true);
  if(!z?.samples?.length)return null;
  if(sideNM(g,z)*approach>-.02)continue;
  const path=prefix.slice();
  for(const s of z.samples)path.push({...s,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:s.hdg,leg,finished:false,gateCrossed:false,buoy:false,total:(a.total??0)+s.nm,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),next)))*R)});
  return path;
 }
 return null;
}
async function remainingRoute(prefix,leg,o,profile,progress){
 let path=prefix.slice(),completedLegs=leg,tested=0;
 for(;completedLegs<o.targets.length;completedLegs++){
  if(o.cancel?.())return null;
  const r=await searchLeg(path.at(-1),o.targets[completedLegs],o,completedLegs,profile,progress);
  if(!r)break;
  path.push(...r.path.slice(1));tested+=r.tested;
  if(!r.reached)break;
  if(completedLegs+1<o.targets.length){
   const exit=gateExit(path,o.targets[completedLegs],o.targets[completedLegs+1],o,completedLegs+1);
   if(!exit)return null;
   path=exit;
  }
 }
 if(path.length<=prefix.length)return null;
 const partial=completedLegs<o.targets.length;
 return {path,iso:[],partial,completedLegs,remaining:partial?rem(path.at(-1),o.targets[completedLegs]):0,stopReason:partial?(o.maxTime-path.at(-1).time<1000?'horizon':'blocked'):undefined,horizon:o.maxTime,tested};
}
export async function challengeWhaleGate(base,o,{progress=()=>{}}={}){
 if(!isWhale(o)||!base?.path?.length||!o.targets?.length||o.cancel?.()||o.avoid&&!o.land)return base;
 const begun=Date.now(),trials=[];let winner=base;
 const consider=async(candidate,profile)=>{
  if(!candidate){trials.push({profile,status:'no-route'});return;}
  const a=await verifyFinal(candidate,o);
  const better=a.checked&&whaleBetter(candidate,winner,o);
  trials.push({profile,status:a.checked?'verified':'rejected',reason:a.reason,partial:candidate.partial,completedLegs:candidate.completedLegs,remaining:candidate.remaining,eta:end(candidate).time,gateTimes:marks(candidate).map(p=>p.time),better});
  if(better&&!o.cancel?.())winner={...candidate,risk:routeRisk(candidate.path,o.wind,o.boat),gateAudit:a.gateAudit,commandAudit:{...a,scheduleVerified:true,adopted:true},whaleSearch:base.whaleSearch,whaleVMG:base.whaleVMG};
 };
 const leg=Math.max(0,Math.min(marks(base).length,o.targets.length-1));
 try{
  // Independent prior-gate approach, strictly checked against the existing
  // result including all subsequent marks or progress at the common horizon.
  if(leg>0&&o.targets[leg-1].type==='gate'){
   const prefix=prefixAt(base,leg-1,o);
   const r=await searchLeg(prefix.at(-1),o.targets[leg-1],o,leg-1,priorProfile,progress);
   if(r?.reached&&(!base.partial||r.path.at(-1).time<=marks(base)[leg-1].time+1000)){
    prefix.push(...r.path.slice(1));
    const exit=gateExit(prefix,o.targets[leg-1],o.targets[leg],o,leg);
    await consider(exit?await remainingRoute(exit,leg,o,afterProfile,progress):null,'gate-exit');
   }else trials.push({profile:'gate-exit',status:'no-better-gate'});
  }
  // Alternate angle corridor only if the gate-exit challenger did not help;
  // avoids paying for both ocean searches after a verified gain.
  if(winner===base&&!o.cancel?.())await consider(await remainingRoute(prefixAt(base,leg,o),leg,o,angleProfile,progress),angleProfile.id);
 }catch(e){if(o.cancel?.())return base;trials.push({status:'error',reason:String(e?.message??e)});}
 if(o.cancel?.())return base;
 const adopted=winner!==base;
 return {...winner,whaleGate:{status:adopted?'adopted':'retained',trials,elapsedMs:Date.now()-begun,
  savedMs:adopted&&!winner.partial&&!base.partial?end(base).time-end(winner).time:0,
  gateSavedMs:adopted?marks(winner).map((p,i)=>marks(base)[i]?marks(base)[i].time-p.time:null):[],
  progressGainNM:adopted&&winner.partial&&base.partial&&winner.completedLegs===base.completedLegs?rem(end(base),o.targets[base.completedLegs])-winner.remaining:null
 }};
}

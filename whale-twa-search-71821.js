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
 const out=[],seen=new Set();
 const addT=s=>{s=sign(s);if(profile.noTree150&&Math.abs(s)>=145&&Math.abs(s)<=165)return;if(seen.has('T'+s))return;seen.add('T'+s);out.push({mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s?p.actualHdg:norm(Math.round(w.twd-s))});};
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
  for(const {s} of local.slice(0,4)){addT(s);}
  // Probe true instantaneous maximum VMG (integer angles); memoizable
  // with the narrow polar set, avoid expensive scans over 360° per node.
  for(const {s} of local.slice(0,2)){addT(s-2);addT(s+2);}
 }

 for(const s of peakAngles)addT(s);if(p.mode==='TWA')addT(p.signed);
 const center=goal.type==='gate'?gatePoint(goal,.5):goal;
 const east=Math.abs(lonNorm(center.lon-p.lon))<4,near=rem(p,goal)<240;
 // The wide longitude/latitude band search handles either principal axis.
 // Near the target also aim at different points of the whole gate.
 if(east||near||Math.abs(center.lat-p.lat)<.5){
  const aims=goal.type==='gate'?[.1,.5,.9].map(f=>gatePoint(goal,f)):[goal];
  for(const a of aims){const h=sailingBearing(p,a),s=sign(w.twd-h);
   addT(s);if(rem(p,goal)<60){addT(s-1);addT(s+1);}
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
 const dt=short?Math.min(profile.step,4):medium?Math.min(profile.step,10):profile.step;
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
    if(z.finish){if(!profile.minMargin||Math.min(distance(z,goal.a),distance(z,goal.b))>=profile.minMargin-1e-8)arrivals.push(node);continue;}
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


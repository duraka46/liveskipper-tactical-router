// Xmas Whale only. Fixed-work physical challengers; never replace the
// checked incumbent until the entire continuation has passed its audit.
import {distance,targetPosition,sailingBearing,integrateCommand,norm,diff,R,lonNorm} from './core-71750.js';
import {sideNM} from './gate-direction-71740.js';
import {searchLeg} from './whale-gate-71792.js';
const M=60000,H=60*M;
const eligible=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.steeringMode!=='heading';
const cmd=(p,n,o)=>({mode:'TWA',signed:n,h:p.mode==='TWA'&&p.signed===n?p.actualHdg:norm(Math.round(o.wind(p.lat,p.lon,p.time).twd-n))});
const append=(path,c,z,leg,goal)=>{
 const base=path.at(-1).total??0;
 for(const x of z.samples)path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg,finished:false,gateCrossed:false,buoy:false,total:base+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),goal)))*R)});
};
// A virtual transverse line is only a comparison checkpoint. It is never
// reported as a mark or added to the race. Demand a close physical rejoin.
function checkpoint(s,e){
 const rad=(sailingBearing(s,e)+90)*R,dy=Math.cos(rad)/(3440.065*R),dx=Math.sin(rad)/(3440.065*R*Math.max(.02,Math.cos(e.lat*R)));
 return {line:{type:'gate',a:{lat:e.lat-dy*60,lon:e.lon-dx*60},b:{lat:e.lat+dy*60,lon:e.lon+dx*60}},offset:p=>(p.lat-e.lat)*dy+(lonNorm(p.lon-e.lon))*dx*Math.cos(e.lat*R)**2};
}
function angleGroups(path,i,j){
 const peaks=[-180,-150,-110,-35,35,110,150],weights=new Map(peaks.map(n=>[n,0]));
 let turns=0,last=null;
 for(let k=i+1;k<=j;k++){
  const p=path[k],a=p.mode==='TWA'?p.signed:p.twd-p.actualHdg;
  if(!Number.isFinite(a))continue;
  const n=peaks.reduce((a,b)=>diff(p.mode==='TWA'?p.signed:p.twd-p.actualHdg,b)<diff(p.mode==='TWA'?p.signed:p.twd-p.actualHdg,a)?b:a);
  weights.set(n,weights.get(n)+p.time-path[k-1].time);
  if(last!=null&&n!==last)turns++;
  last=n;
 }
 return {turns,angles:peaks.sort((a,b)=>weights.get(b)-weights.get(a)).filter(n=>weights.get(n)>0).slice(0,3)};
}
export async function findWhaleExitShortcut(seed,o,{progress=()=>{}}={}){
 if(!eligible(o)||o.cancel?.()||!seed?.path?.length||o.targets.length<2)return null;
 const path=seed.path,mark=path.findIndex(p=>p.finished&&p.leg===0);
 if(mark<0||mark+2>=path.length)return null;
 // Preserve the physically checked exit across the actual gate, including
 // the first command on the next side. Never change that gate's ETA.
 const approach=Math.sign(sideNM(o.targets[0],path[mark-1]));
 const i=path.findIndex((p,k)=>k>mark&&p.leg===1&&!p.finished&&sideNM(o.targets[0],p)*approach<=-.02);
 if(i<=mark||!approach)return null;
 const s=path[i],leg=s.leg,g=o.targets[leg];
 if(leg!==1||!g||!o.wind(s.lat,s.lon,s.time))return null;
 let winner=null, tested=0;
 for(const hours of [6,8,10,12]){
  if(o.cancel?.())return null;
  const j=path.findIndex((p,k)=>k>i&&p.time>=s.time+hours*H);
  if(j<=i||path.slice(i+1,j+1).some(p=>p.finished||p.leg!==leg))continue;
  const e=path[j],dur=(e.time-s.time)/M,group=angleGroups(path,i,j);
  if(group.turns<6||group.angles.length<2||distance(s,e)<5)continue;
  const {line,offset}=checkpoint(s,e);
  function trial(a,b,m,trace=false){
   tested++;
   if(o.cancel?.()||m<2||m>=dur-2)return null;
   const c=cmd(s,a,o),z=integrateCommand(s,c,m,o.wind,o.boat,o.land,g,trace);
   if(!z?.last||z.finish)return null;
   const p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg};
   if(!o.wind(p.lat,p.lon,p.time))return null;
   const d=cmd(p,b,o),q=integrateCommand(p,d,dur-m,o.wind,o.boat,o.land,line,trace);
   if(!q?.finish)return null;
   const error=distance(e,q),gain=e.time-q.time;
   return {a,b,m,c,z,d,q,offset:offset(q),error,gain,j};
  }
  let best=null;
  const keep=r=>{if(r&&r.error<=.009&&r.gain>=M&&(!best||r.gain>best.gain))best=r;};
  for(const a of group.angles)for(const b of group.angles){
   if(a===b)continue;
   let last=null;
   for(let m=15;m<dur-2;m+=15){
    const v=trial(a,b,m);keep(v);
    if(v&&last&&v.offset*last.offset<=0){
     let lo=last,hi=v;
     for(let q=0;q<15;q++){
      const n=trial(a,b,(lo.m+hi.m)/2);if(!n)break;
      keep(n);if(n.offset*lo.offset<=0)hi=n;else lo=n;
     }
    }
    last=v;
   }
  }
  if(best&&(!winner||best.gain>winner.gain)){
   const r=trial(best.a,best.b,best.m,true);
   if(r){
    // Repeat the final physical leg against the actual next mark as well:
    // cannot accidentally cross that mark during the synthetic benchmark.
    const real=integrateCommand({...r.z,actualHdg:r.z.last.hdg},r.d,(r.q.time-r.z.time)/M,o.wind,o.boat,o.land,g,true);
    if(real?.last&&!real.finish&&distance(real,e)<=.01){const prefix=path.slice(0,i+1);append(prefix,r.c,r.z,leg,g);append(prefix,r.d,real,leg,g);winner={prefix,gain:r.gain,offset:distance(real,e),turns:group.turns,hours,angles:[r.a,r.b],checkpointTime:e.time};}
   }
  }
  progress({phase:'whale-exit-refine',leg,tested,remaining:distance(s,g.type==='gate'?targetPosition(s,g):g),frontier:0});
  await new Promise(r=>setTimeout(r,0));
 }
 return winner?{...winner,tested}:null;
}
// Broader ocean search can pass the infinite gate-line outside its buoys,
// then turn back. Refine the approach from several already-sailed anchors,
// both from the natural approach side (when rules allow it) and without
// changing physical gate geometry. The actual original gate remains the
// final audit authority.
export async function refineWhaleGate(seed,o,leg,{progress=()=>{},exitGate}={}){
 if(o?.boat?.name!=='Xmas Whale'||o.boat.referenceOnly!==true||o.cancel?.()||leg<1||o.targets[leg]?.type!=='gate')return [];
 const path=seed.path,g=o.targets[leg],mark=path.findIndex(p=>p.finished&&p.leg===leg);
 if(mark<0)return [];
 const e=path[mark],out=[];
 for(const hours of [8,4,12]){
  if(o.cancel?.())break;
  const i=path.findIndex(p=>p.leg===leg&&!p.finished&&p.time>=e.time-hours*H);
  if(i<1||i>=mark)continue;
  const s=path[i],side=Math.sign(sideNM(g,s));
  if(!side||g.approachSide&&g.approachSide!==side)continue;
  const distanceTo=distance(s,targetPosition(s,g));
  if(distanceTo>180||distanceTo<1)continue;
  const q={...o,maxTime:Math.min(o.maxTime,e.time)},goal={...g,approachSide:side};
  const profile={id:'gate-local-'+hours,step:5,bin:.025,keep:5,vmg:true,vmgWeight:.02,rotated:true,extra:true,rotate:0,cap:280};
  const r=await searchLeg(s,goal,q,leg,profile,p=>progress({...p,phase:'whale-gate-refine'}));
  if(!r?.reached||r.path.at(-1).time>=e.time-M)continue;
  let prefix=path.slice(0,i+1).concat(r.path.slice(1));
  // Exit with a real sailed segment, not a coordinate displacement.
  if(leg+1<o.targets.length){prefix=exitGate(prefix,g,o.targets[leg+1],o,leg+1);if(!prefix)continue;}
  out.push({prefix,hours,gain:e.time-r.path.at(-1).time});
 }
 return out.sort((a,b)=>b.gain-a.gain||a.hours-b.hours);
}

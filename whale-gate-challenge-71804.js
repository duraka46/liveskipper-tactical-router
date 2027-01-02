// Physical exit challengers for Xmas Whale. A line mark is satisfied at the
// actual integrator intersection; a new order may begin at that exact point.
// Existing verified approaches and strategic detours are never removed.
import {distance,targetPosition,sailingBearing,integrateCommand,norm,diff,R,speed} from './core-71750.js';
import {sideNM} from './gate-direction-71740.js';
import {searchLeg} from './whale-gate-71792.js';
const M=60000,H=60*M, angles=[-35,35,-109,110,-180,-149,149];
const eligible=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.steeringMode!=='heading'&&o.whaleNextGate!==true&&o.targets?.length>1;
const rem=(p,g)=>distance(p,targetPosition(p,g));
const marks=r=>r.path.filter(p=>p.finished);
const end=r=>r.path.at(-1);
export function noGateRegression(candidate,incumbent){
 if(!candidate?.partial||!incumbent?.partial)return true;
 const a=marks(candidate),b=marks(incumbent);
 return b.every((p,i)=>a[i]&&a[i].time<=p.time+1);
}
function command(p,a,o){
 const w=o.wind(p.lat,p.lon,p.time);
 return w&&{mode:'TWA',signed:a,h:p.mode==='TWA'&&p.signed===a?p.actualHdg:norm(Math.round(w.twd-a))};
}
function simulate(p,a,m,o,g,trace=false){
 const c=command(p,a,o);if(!c)return null;
 const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);
 if(!z?.last||z.finish)return null;
 return {c,z:{...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg}};
}
function score(p,g,o){
 const w=o.wind(p.lat,p.lon,p.time);
 if(!w)return -Infinity;
 const aim=sailingBearing(p,targetPosition(p,g));
 const v=Math.max(0,...angles.map(a=>speed(w.tws,Math.abs(a),o.boat)*(o.boat.simulationSpeed??1)*Math.cos(diff(w.twd-a,aim)*R)));
 return -rem(p,g)+1.5*v;
}
function append(prefix,r,leg,g){
 const p=prefix.at(-1),c=r.c,total=p.total??0;
 for(const x of r.z.samples)prefix.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg,finished:false,gateCrossed:false,buoy:false,total:total+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prefix.at(-1),targetPosition(prefix.at(-1),g)))*R)});
 return prefix;
}
// Screen fixed 3h TWA exits and shorter forward holds followed by another
// polar peak. The forward test only selects supplemental challengers;
// the incumbent may legitimately go backwards to find better wind.
export function exitProbe(prefix,o,leg,{short=false}={}){
 const p=prefix.at(-1),g=o.targets[leg];
 if(!eligible(o)||!g||o.cancel?.()||p.time+3*H>o.maxTime||rem(p,g)<35)return null;
 let best=null;
 for(const m of short?[30,60]:[180])for(const a of angles){
  const first=simulate(p,a,m,o,g);if(!first)continue;
  const gain=rem(p,g)-rem(first.z,g);if(gain<=.1)continue;
  if(m===180){
   const value=score(first.z,g,o);
   if(!best||value>best.value)best={a,m,value,gain};
   continue;
  }
  for(const b of angles){
   const second=simulate(first.z,b,180-m,o,g);if(!second)continue;
   const value=score(second.z,g,o);
   if(!best||value>best.value)best={a,m,b,value,gain};
  }
 }
 if(!best)return null;
 const r=simulate(p,best.a,best.m,o,g,true);if(!r?.z.samples?.length)return null;
 return {...best,prefix:append(prefix.slice(),r,leg,g)};
}
function evaluateExit(path,anchor,leg,o){
 const p=path[anchor],g=o.targets[leg];
 const j=path.findIndex((x,k)=>k>anchor&&x.time>=p.time+3*H);
 if(j<0||path.slice(anchor+1,j+1).some(x=>x.finished||x.leg!==leg))return null;
 let backwards=0,prev=rem(p,g);
 for(const x of path.slice(anchor+1,j+1)){
  const next=rem(x,g);backwards+=Math.max(0,next-prev);prev=next;
 }
 return {backwards,score:score(path[j],g,o),gain:rem(p,g)-rem(path[j],g)};
}
// Local continuation to an analysis-only line near the original 3h position.
// Reintegrate every order against the real next mark: the synthetic line
// is never inserted into the route, counted as a gate, or snapped to.
export async function rejoinExitProbe(path,mark,leg,o,angle,progress=()=>{}){
 if(!eligible(o)||o.cancel?.()||!Number.isFinite(angle))return null;
 const s=path[mark],g=o.targets[leg],j=path.findIndex((p,i)=>i>mark&&p.time>=s.time+3*H);
 if(j<0||path.slice(mark+1,j+1).some(p=>p.finished||p.leg!==leg))return null;
 const e=path[j];
 if(distance(s,e)<5||rem(e,g)<20)return null;
 const rad=(sailingBearing(s,e)+90)*R,dy=Math.cos(rad)/(3440.065*R),dx=Math.sin(rad)/(3440.065*R*Math.max(.02,Math.cos(e.lat*R)));
 const line={type:'gate',a:{lat:e.lat-dy*.5,lon:e.lon-dx*.5},b:{lat:e.lat+dy*.5,lon:e.lon+dx*.5}};
 const first=simulate(s,angle,20,o,g,true);
 if(!first?.z.samples?.length||rem(first.z,g)>=rem(s,g))return null;
 const prefix=append(path.slice(0,mark+1),first,leg,g);
 const local={id:'whale-exit-rejoin',step:3,bin:.01,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:280};
 const r=await searchLeg(prefix.at(-1),line,{...o,maxTime:Math.min(o.maxTime,e.time-M)},leg,local,p=>progress({...p,phase:'whale-exit-refine'}));
 if(!r?.reached||e.time-end(r).time<5*M)return null;
 // Preserve genuine steering commands and integrate their exact durations,
 // using the real next mark and land; the last fraction is sailed afresh.
 const groups=[];
 for(const a of r.path.slice(1)){
  const key=a.mode==='TWA'?'T'+a.signed:'H'+a.hdg;
  if(groups.at(-1)?.key===key)groups.at(-1).time=a.time;
  else groups.push({key,mode:a.mode,signed:a.signed,h:a.hdg,time:a.time});
 }
 for(const a of groups){
  if(o.cancel?.())return null;
  const p=prefix.at(-1),c=a.mode==='TWA'?command(p,a.signed,o):{mode:'HDG',h:a.h};
  if(!c||a.time<=p.time)return null;
  const z=integrateCommand(p,c,(a.time-p.time)/M,o.wind,o.boat,o.land,g,true);
  if(!z?.samples?.length||z.finish)return null;
  append(prefix,{c,z},leg,g);
 }
 const offset=distance(prefix.at(-1),e),gain=e.time-prefix.at(-1).time;
 return offset<=.55&&gain>=5*M?{prefix,angle,gain,offset}:null;
}
// Inspect a 12h approach only when a substantial detour exists. This is
// another corridor, not an instruction to force a particular buoy.
export async function approachProbe(seed,o,leg,progress=()=>{}){
 if(!eligible(o)||leg<1||o.cancel?.()||o.targets[leg]?.type!=='gate')return null;
 const path=seed.path,g=o.targets[leg],mark=path.findIndex(p=>p.finished&&p.leg===leg);
 if(mark<0)return null;
 const e=path[mark],i=path.findIndex(p=>p.leg===leg&&!p.finished&&p.time>=e.time-12*H);
 if(i<1||i>=mark)return null;
 const s=path[i],d=distance(s,e),side=Math.sign(sideNM(g,s));
 if(d<5||d>200||e.time-s.time<4*H||!side||(g.approachSide&&g.approachSide!==side)||(e.total-s.total)<d*1.08)return null;
 const profile={id:'whale-approach-rotated',step:5,bin:.018,keep:5,vmg:true,vmgWeight:.04,rotated:true,extra:true,rotate:-20,cap:400};
 // No artificial side rule on ordinary line gates. Respect configured
 // directional gates and keep both the original and the new crossing.
 const r=await searchLeg(s,g,{...o,maxTime:Math.min(o.maxTime,e.time)},leg,profile,p=>progress({...p,phase:'whale-gate-refine'}));
 if(!r?.reached||end(r).time>=e.time-1000)return null;
 return {prefix:path.slice(0,i+1).concat(r.path.slice(1)),gain:e.time-end(r).time};
}
const profile={id:'whale-exit-rotated',step:20,bin:.18,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,rotate:-10,cap:320};
export async function challengeGateExits(seed,o,{search,consider,progress=()=>{},exitGate,getWinner=()=>seed}={}){
 if(!eligible(o)||!seed?.path?.length||o.cancel?.()||typeof search!=='function'||typeof consider!=='function')return {tested:0};
 let tested=0;
 const attempt=async(proposal,leg,id,source)=>{
  if(!proposal||o.cancel?.())return;
  tested++;
  const deadlines=source.partial?Object.fromEntries(marks(source).filter(p=>p.leg>=leg).map(p=>[p.leg,p.time])):null;
  const opts={...profile,gateDeadlines:deadlines};
  // Every actual gate and the entire horizon are checked by the existing
  // continuation and final audit. Never snap to a synthetic waypoint.
  const r=await search(proposal.prefix,o,opts,progress);
  if(r)await consider(r,id,true);
 };
 for(let leg=1;leg<o.targets.length;leg++){
  if(o.cancel?.())break;
  const source=getWinner()??seed,path=source.path,mark=path.findIndex(p=>p.finished&&p.leg===leg-1);
  if(mark<0)break;
  const g=o.targets[leg-1],s=path[mark],side=Math.sign(sideNM(g,path[mark-1]));
  const i=path.findIndex((p,k)=>k>mark&&p.leg===leg&&!p.finished&&sideNM(g,p)*side<=-.02);
  const old=evaluateExit(path,mark,leg,o);
  if(!old)continue;
  const cleared=i>mark?path.slice(0,i+1):null;
  const long=cleared?exitProbe(cleared,o,leg):null;
  const pause=cleared?evaluateExit(path,i,leg,o):null;
  // A clear, efficient exit does not trigger extra ocean searches.
  // When the incumbent initially returns, test an immediate turn at
  // a correctly reached ordinary line, without mandatory 2 minute extension.
  const touch=!g.approachSide&&o.markSettings?.[leg-1]?.passMode==='line'?exitProbe(path.slice(0,mark+1),o,leg,{short:true}):null;
  const longUseful=long&&pause&&(long.value>pause.score+3||long.gain>pause.gain+5);
  // A backtrack is best challenged by a local, earlier rejoin before a
  // costly ocean search. For slow exits without real backtracking,
  // prioritize the high-scoring longer TWA and avoid duplicate tails.
  if(touch&&old.backwards>2){
   const rejoin=await rejoinExitProbe(path,mark,leg,o,touch.a,progress);
   await attempt(rejoin??touch,leg,rejoin?'whale-gate-rejoin-'+leg+'-'+touch.a:'whale-touch-exit-'+leg+'-'+touch.a+'-'+touch.m,source);
  }else if(!longUseful&&touch&&touch.value>old.score+4){
   await attempt(touch,leg,'whale-touch-exit-'+leg+'-'+touch.a+'-'+touch.m,source);
  }
  if(longUseful){
   await attempt(long,leg,'whale-forward-exit-'+leg+'-'+long.a,source);
  }
  // An earlier approach and a more efficient exit may help only together.
  // Try the pair from the same verified first-gate prefix.
  if(leg>1&&!o.cancel?.()){
   const ref=getWinner()??source;
   const refined=await approachProbe(ref,o,leg-1,progress);
   if(refined){
    const pre=exitGate?.(refined.prefix,o.targets[leg-1],o.targets[leg],o,leg);
    const trial=pre&&exitProbe(pre,o,leg);
    if(trial)await attempt(trial,leg,'whale-approach-exit-'+leg+'-'+trial.a,ref);
   }
  }
 }
 return {tested};
}

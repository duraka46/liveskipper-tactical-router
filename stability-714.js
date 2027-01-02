import {localHoldRoute} from './local-holds-714.js';
import {anchoredRoute} from './gate-approach-714.js';
import {integrateCommand,sailingBearing,targetPosition,distance,diff,R,sameCommand,gateCrossing,bestVMG,norm,lonNorm,compareRoutes,route} from './core-714.js';

// Only use the small ETA margin when the actual, re-simulated route has fewer
// commands. No artificial loss of sail speed or maneuver time.
export function stabilityAllowance(duration){return Math.min(90000,Math.max(0,duration*.003))}
export function commandCount(path){let n=0,last=null;for(const p of path.slice(1)){if(!sameCommand(last,p))n++;last=p;}return n}
// Prefer long, uninterrupted holds on ETA-equivalent paths. Wind-induced HDG
// changes inside one locked TWA are not new commands or zigzags.
export function shortHolds(path){let n=0,last=null,start=path[0]?.time;for(let i=1;i<path.length;i++){const p=path[i];if(!sameCommand(last,p)){if(last&&path[i-1].time-start<30*60000)n++;start=path[i-1].time;}last=p;}return n}
// A sharp turn followed very soon by another large course change is more
// disruptive than a minor trim correction. This ranking applies only inside
// the existing ETA allowance; all search and physical motion stay unrestricted.
export function rapidChanges(path){let n=0,last=null,start=path[0]?.time;for(let i=1;i<path.length;i++){const p=path[i];if(!sameCommand(last,p)){if(last&&path[i-1].time-start<30*60000&&diff(p.actualHdg??p.hdg,last.actualHdg??last.hdg)>20)n++;start=path[i-1].time;}last=p;}return n}
const complexity=r=>commandCount(r.path)+2*rapidChanges(r.path);
const stableOrder=(a,b)=>complexity(a)-complexity(b)||rapidChanges(a.path)-rapidChanges(b.path)||commandCount(a.path)-commandCount(b.path)||shortHolds(a.path)-shortHolds(b.path)||a.path.at(-1).time-b.path.at(-1).time;
// A forecast-limited route has no final ETA; compare already completed gates
// and distance to the next mark at nearly the same horizon. At most 0.15 NM,
// and no more than the distance sailed during the existing ETA allowance.
export function progressAllowance(r){if(r.stopReason!=='horizon')return 0;const path=r.path,t=stabilityAllowance(path.at(-1).time-path[0].time),v=Math.max(0,path.at(-1).bsp||0);return Math.min(.15,v*t/3600000);}
export function chooseStableRoute(results){
 const finished=results.filter(r=>!r.partial);
 if(!finished.length){
   const best=results.slice().sort(compareRoutes)[0];
   const allowance=progressAllowance(best),time=best.path.at(-1).time;
   const same=results.filter(r=>r.partial&&r.completedLegs===best.completedLegs&&r.remaining<=best.remaining+allowance+.000001&&(r.stopReason==='horizon'&&best.stopReason==='horizon'?r.path.at(-1).time>=time-stabilityAllowance(time-best.path[0].time):distance(r.path.at(-1),best.path.at(-1))<.00001));
   const chosen=same.sort(stableOrder)[0]||best;
   return {...chosen,stabilityProgress:{commands:commandCount(chosen.path),fastestCommands:commandCount(best.path),extraNM:Math.max(0,chosen.remaining-best.remaining),marginNM:allowance}};
 }
 const fastest=finished.reduce((a,b)=>a.path.at(-1).time<=b.path.at(-1).time?a:b),end=fastest.path.at(-1).time;
 const budget=stabilityAllowance(end-fastest.path[0].time);
 const best=finished.filter(r=>r.path.at(-1).time<=end+budget+.001).sort(stableOrder)[0];
 return {...best,stability:{commands:commandCount(best.path),fastestCommands:commandCount(fastest.path),extraMs:Math.max(0,best.path.at(-1).time-end),marginMs:budget,shortHolds:shortHolds(best.path),rapidChanges:rapidChanges(best.path)}};
}

// Try direct travel and a single tactical turn across a leg. This removes
// repeated tacks/gybes when a two-course solution sails the same leg as quickly.
// The planar construction is only a candidate generator; actual integrations
// decide whether it reaches the target safely and on time.
function simpleLeg(p,original,i,end,goal,{wind,boat,land,maxTime,limit,activeGate=null,includeTWA=true}){
 const aim=original[end],duration=aim.time-original[i].time;
 const deadline=Math.min(maxTime,aim.time+limit,p.time+duration+Math.min(limit,duration*.003));
 if(deadline<=p.time||distance(p,aim)<1e-6)return null;
 const bearing=sailingBearing(p,aim),c=Math.max(.02,Math.cos((p.lat+aim.lat)*R/2)),x=lonNorm(aim.lon-p.lon)*c,y=aim.lat-p.lat;
 const hdgs=[],add=h=>{h=norm(h);if(hdgs.every(a=>diff(a,h)>1.5))hdgs.push(h)};
 const counts=new Map();
 for(let j=i+1;j<=end;j++){const h=Math.round((original[j].actualHdg??original[j].hdg)/3)*3;counts.set(h,(counts.get(h)||0)+original[j].time-original[j-1].time)}
 for(let [h] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,6))add(h);
 for(const q of [p,original[Math.floor((i+end)/2)]]){
   const w=wind(q.lat,q.lon,q.time);if(!w)continue;
   const opt=bestVMG(w.tws,boat);for(const a of [opt.up.a,opt.down.a]){add(w.twd+a);add(w.twd-a)}
 }
 const candidates=[];
 const crosses=(from,z,g)=>!!g&&z.samples.some((s,k)=>gateCrossing(k?z.samples[k-1]:from,s,g));
 function addCandidate(parts){let from=p;for(let j=0;j<parts.length;j++){let {z}=parts[j];if(crosses(from,z,activeGate)||(j<parts.length-1&&goal.type==='gate'&&crosses(from,z,goal)))return;from=z;}candidates.push(parts)}
 function sail(from,cmd,target){const minutes=(deadline-from.time)/60000;if(minutes<=0)return null;const z=integrateCommand(from,cmd,minutes,wind,boat,land,target,true);return z?.finish&&z.samples.length?z:null}
 const direct={mode:'HDG',h:bearing},d=sail(p,direct,goal);
 if(d)addCandidate([{z:d,cmd:direct,finish:true}]);
 // Avoid expensive/poor planar intersection on ocean-scale or polar legs.
 if(distance(p,aim)<=180&&Math.abs(p.lat)<75){
 for(const h1 of hdgs)for(const h2 of hdgs){
   if(diff(h1,h2)<8||diff(h1,h2)>172)continue;
   const ux=Math.sin(h1*R),uy=Math.cos(h1*R),vx=Math.sin(h2*R),vy=Math.cos(h2*R),det=ux*vy-uy*vx;
   if(Math.abs(det)<.01)continue;
   const d1=(x*vy-y*vx)/det,d2=(ux*y-uy*x)/det;
   if(d1<=.001||d2<=.001||d1+d2>Math.hypot(x,y)*3.2)continue;
   const turn={lat:p.lat+d1*uy,lon:lonNorm(p.lon+d1*ux/c)};
   const cmd1={mode:'HDG',h:sailingBearing(p,turn)},z1=sail(p,cmd1,turn);
   if(!z1)continue;
   if(crosses(p,z1,goal.type==='gate'?goal:activeGate))continue;
   const cmd2={mode:'HDG',h:sailingBearing(z1,aim)},z2=sail(z1,cmd2,goal);
   if(z2)addCandidate([{z:z1,cmd:cmd1,finish:false},{z:z2,cmd:cmd2,finish:true}]);
 }
 }
 // Re-sail a single locked TWA for most of the leg. Its heading follows
 // wind rotation, but this is exactly one steering command. A final HDG
 // interception may be necessary for a precise point or gate crossing.
 if(includeTWA&&boat.sail&&boat.sail!=='auto'){
   const angles=new Map();for(let j=i+1;j<=end;j++){const v=original[j];if(v.mode==='TWA'&&Number.isFinite(v.signed))angles.set(v.signed,(angles.get(v.signed)||0)+v.time-original[j-1].time)}
   if(p.mode==='TWA')angles.set(p.signed,(angles.get(p.signed)||0)+duration);
   const w=wind(p.lat,p.lon,p.time);
   if(w)for(const [signed] of [...angles].sort((a,b)=>b[1]-a[1]).slice(0,3)){
     const cmd={mode:'TWA',signed,h:p.mode==='TWA'&&p.signed===signed?p.actualHdg:norm(Math.round(w.twd-signed))};
     if(goal.type==='gate'){const z=sail(p,cmd,goal);if(z)addCandidate([{z,cmd,finish:true}]);}
     for(const f of [.5,.75,.9]){
       const dt=Math.min((deadline-p.time)/60000,duration*f/60000);if(dt<2)continue;
       const z=integrateCommand(p,cmd,dt,wind,boat,land,goal.type==='gate'?goal:null,true);
       if(!z?.samples.length)continue;
       if(z.finish){addCandidate([{z,cmd,finish:true}]);continue;}
       if(crosses(p,z,activeGate))continue;
       const last={mode:'HDG',h:sailingBearing(z,aim)},arrival=sail(z,last,goal);
       if(arrival)addCandidate([{z,cmd,finish:false},{z:arrival,cmd:last,finish:true}]);
     }
   }
 }
 if(!candidates.length)return null;
 const fastest=Math.min(...candidates.map(x=>x.at(-1).z.time)),budget=Math.min(limit,stabilityAllowance(fastest-p.time));
 return candidates.filter(x=>x.at(-1).z.time<=fastest+budget).sort((a,b)=>a.length-b.length||a.at(-1).z.time-b.at(-1).z.time)[0];
}

// Greedy, geographically anchored shortcut test. Every proposed shortcut is
// actually sailed with the original forecast, polars, land mask and time horizon.
// All marked gates and point targets are still mandatory; nothing is drawn by
// simply deleting points or interpolating a straight display line.
async function stabilizeLegacy(result,{targets,wind,boat,land=null,maxTime,cancel=()=>false}){
 if(result.partial||result.path.length<3)return result;
 const original=result.path,limit=stabilityAllowance(original.at(-1).time-original[0].time);
 const output=[{...original[0]}];
 let i=0,work=0,changed=false;
 const endFor=(start)=>{let j=start+1;while(j<original.length-1&&!original[j].finished&&original[j+1].leg===original[j].leg)j++;return j};
 function append(z,cmd,leg,goal,finish){
   const start=output.at(-1);
   for(let k=0;k<z.samples.length;k++){
     const v=z.samples[k],prev=output.at(-1),last=k===z.samples.length-1,done=finish&&last;
     const c={mode:cmd.mode,signed:cmd.signed,hdg:cmd.h},same=sameCommand(prev,c);
     output.push({...v,...c,actualHdg:v.hdg,total:start.total+v.nm,commands:(prev.commands??0)+(same?0:1),lastTurn:same?prev.lastTurn:prev.time,
      vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R),leg,
      gateCrossed:done&&(goal.type==='gate'||!!goal.buoy),buoy:done&&!!goal.buoy,finished:done});
   }
 }
 while(i<original.length-1){
   if(cancel())throw Error('Izračun zaustavljen.');
   if(++work%24===0){await new Promise(r=>setTimeout(r,0));if(cancel())throw Error('Izračun zaustavljen.')}
   const p=output.at(-1),leg=original[i+1].leg,goal=targets[leg],end=endFor(i);
   if(!goal)return result;
   if((i===0||original[i].finished)&&original[end].finished&&commandCount(original.slice(i,end+1))>1){
     const simple=simpleLeg(p,original,i,end,goal,{wind,boat,land,maxTime,limit});
     if(simple){for(const x of simple)append(x.z,x.cmd,leg,goal,x.finish);changed=true;i=end;continue}
   }
   // Include the farthest feasible anchor, then sample intermediate possible
   // turn points about every 15 minutes. Keep a wide enough window to remove
   // repeated +/- small course corrections in open water.
   let far=end;
   while(far>i+1&&original[far].time-original[i].time>12*3600000)far--;
   let candidates=[far],last=original[far].time;
   for(let j=far-1;j>i+1;j--)if(last-original[j].time>=1800000){candidates.push(j);last=original[j].time}
   let chosen=null,paired=null;
   for(const j of candidates){
     if(j<=i+1)continue;
     // Only consider a chord that removes at least one command boundary.
     if(commandCount(original.slice(i,j+1))<2)continue;
     const a=original[j],finish=j===end&&!!a.finished,target=finish?goal:{lat:a.lat,lon:a.lon},cmd={mode:'HDG',h:sailingBearing(p,a)};
     const duration=a.time-original[i].time,deadline=Math.min(maxTime,a.time+limit,p.time+duration+Math.min(limit,Math.max(1500,duration*.003)));
     if(deadline<=p.time||distance(p,a)<1e-7)continue;
     const z=integrateCommand(p,cmd,(deadline-p.time)/60000,wind,boat,land,target,true);
     if(!z?.finish||!z.samples.length||z.time>deadline+.01){
       if(j===far&&commandCount(original.slice(i,j+1))>=4&&distance(p,a)<=180){
         const pair=simpleLeg(p,original,i,j,target,{wind,boat,land,maxTime,limit,activeGate:!finish&&goal.type==='gate'?goal:null});
         if(pair&&pair.length<=2)paired={j,pair,finish};
       }
       if(paired)break;
       continue;
     }
     // A shortcut to an intermediate anchor must not cross the active gate
     // before its planned crossing. Coast checks were made in integration.
     if(!finish&&goal.type==='gate'&&z.samples.some((s,k)=>gateCrossing(k?z.samples[k-1]:p,s,goal)))continue;
     // A point arrival is checked directly by the integrator. Also guard against
     // the tiny numerical endpoint correction becoming large.
     if(!finish&&distance(z,a)>1e-6)continue;
     chosen={j,z,cmd,finish};break;
   }
   if(paired){for(const x of paired.pair)append(x.z,x.cmd,leg,goal,x.finish&&paired.finish);i=paired.j;changed=true;continue}
   if(chosen){append(chosen.z,chosen.cmd,leg,goal,chosen.finish);i=chosen.j;changed=true;continue}
   // No useful shortcut: replay the original control at the new time/location.
   // Preserve legitimate TWA arcs and meaningful tacks, including coast checks.
   const a=original[i+1],finish=!!a.finished,cmd={mode:a.mode||'HDG',h:a.mode==='TWA'?(p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:a.actualHdg??a.hdg):a.hdg,signed:a.signed};
   let dt=(a.time-original[i].time)/60000,deadline=Math.min(maxTime,a.time+limit);
   if(finish&&cmd.mode==='HDG'&&goal.type!=='gate')cmd.h=sailingBearing(p,goal);
   if(finish)dt=Math.min((deadline-p.time)/60000,dt+Math.max(0,(deadline-a.time)/60000)+2);
   else dt=Math.min(dt,(maxTime-p.time)/60000);
   if(dt<=0)return result;
   const z=integrateCommand(p,cmd,dt,wind,boat,land,goal,true);
   if(!z?.samples?.length||z.finish!==finish)return result;
   append(z,cmd,leg,goal,finish);i++;
 }
 if(!changed||output.at(-1).time>original.at(-1).time+limit+.001||output.at(-1).time>maxTime)return result;
 if(output.filter(p=>p.finished).length!==targets.length)return result;
 const after=commandCount(output),before=commandCount(original);
 if(after>before&&output.at(-1).time>=original.at(-1).time)return result;
 if(after===before&&shortHolds(output)>=shortHolds(original)&&output.at(-1).time>=original.at(-1).time)return result;
 return {...result,path:output,originalCommands:before,stabilized:true,originalETA:original.at(-1).time};
}

// If physical simplification saves time on a partial horizon route, use that
// time to sail onward. Do not compare a prematurely stopped route to one
// sailed all the way to the forecast limit.
async function extendPartial(r,opts){
 if(!r.partial||r.stopReason!=='horizon')return r;const end=r.path.at(-1),maxTime=opts.maxTime??r.horizon,leg=r.completedLegs??0;
 if(end.time>=maxTime-1000||!opts.targets[leg]||opts.cancel?.())return r;
 try{const tail=await route({...opts,start:{lat:end.lat,lon:end.lon,mode:end.mode,signed:end.signed,hdg:end.hdg,actualHdg:end.actualHdg,lastTurn:end.lastTurn,commands:end.commands},targets:opts.targets.slice(leg),departure:end.time,maxTime,quality:opts.quality==='max'?'fine':opts.quality||'fast',step:opts.step||10,smart:true,race:false,collect:1});
  const path=r.path.concat(tail.path.slice(1).map(p=>({...p,leg:p.leg+leg,total:end.total+p.total})));return {...r,path,partial:tail.partial,stopReason:tail.stopReason,completedLegs:leg+tail.completedLegs,remaining:tail.remaining,horizon:maxTime,extendedHorizon:true};
 }catch(e){if(opts.cancel?.())throw e;return r;}
}
export async function stabilizeRoute(result,opts){
 const {searchAlternatives=[],...primary}=result,candidates=[primary,...searchAlternatives],evaluated=[];
 for(let [i,raw] of candidates.entries()){
  evaluated.push(raw);
  const local=await localHoldRoute(raw,opts);if(local!==raw)evaluated.push(local);
  const a=await anchoredRoute(raw,opts,stabilityAllowance,commandCount,progressAllowance);if(a!==raw){const expanded=await extendPartial(a,opts);evaluated.push(expanded);const tidy=await localHoldRoute(expanded,opts);if(tidy!==expanded)evaluated.push(tidy);}
  if(i===0){const legacy=await stabilizeLegacy(raw,opts);if(legacy!==raw){evaluated.push(legacy);const tidy=await localHoldRoute(legacy,opts);if(tidy!==legacy)evaluated.push(tidy);}}
 }
 const best=chooseStableRoute(evaluated),alternatives=evaluated.filter((r,i,a)=>r.path!==primary.path&&r.path!==best.path&&a.findIndex(x=>x.path===r.path)===i);
 if(best.path===primary.path&&!alternatives.length&&!searchAlternatives.length)return result;
 return {...best,optimizationCandidates:alternatives};
}

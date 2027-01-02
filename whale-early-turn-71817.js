// Whale next-gate tactical refinement: test executing the next distinct
// locked TWA before the current one. Rejoin a genuine point of the
// incumbent and replay *all* remaining commands in the changed weather.
// A local wind/VMG gain or a faster checkpoint alone is never a winner.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {northGate,northQuality} from './whale-north-gate-71813.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),pack=(path,o)=>({path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime});
const key=c=>c.mode+':'+c.s;
function compact(cs){const out=[];for(const c of cs){if(c.m<=1e-8)continue;if(out.length&&key(out.at(-1))===key(c))out.at(-1).m+=c.m;else out.push({...c});}return out;}
function append(path,c,z,g){
 const total=path.at(-1).total??0;
 for(let i=0;i<z.samples.length;i++){
  const x=z.samples[i],done=z.finish&&i===z.samples.length-1;
  path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,finished:done,gateCrossed:done,buoy:false,total:total+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),g)))*R)});
 }
}
const twa=(s,m)=>({mode:'TWA',s,m});
export async function polishEarlyWhaleTurns(base,o,{progress=()=>{}}={}){
 const begun=Date.now(),report={status:'skipped',rejoins:0,tested:0,verified:0,trials:[]},finish=(route,status)=>({route,report:{...report,status,elapsedMs:Date.now()-begun}});
 if(!northGate(o)||!o.whaleNextGate||o.steeringMode==='heading'||o.cancel?.()||!o.land?.segment||!o.wind||!base?.path?.length||base.partial||!end(base).finished||!northQuality(base,o.targets[0]).normal)return finish(base,'skipped');
 const origin=base.path[0],eta=end(base).time,g=o.targets[0],deadline=Math.min(o.maxTime,eta+H),groups=displayedGroups(base.path);
 const plan=groups.map(v=>({mode:v.mode,s:v.mode==='TWA'?base.path[v.first].signed:base.path[v.first].hdg,m:(v.end.time-v.start.time)/M}));
 // Only an actual short-to-long TWA transition with distinct courses is
 // eligible. No broad recomputation on an already straight or short leg.
 if(plan.length<7||eta-origin.time<12*H||plan[0].mode!=='TWA'||plan[0].m<5||plan[0].m>120||plan[1].mode!=='TWA'||diff(plan[0].s,plan[1].s)<20)return finish(base,'not-applicable');
 let block=1;while(block+1<plan.length-4&&plan[block+1].mode==='TWA'&&diff(plan[1].s,plan[block+1].s)<=3)block++;
 const blockEnd=groups[block].end.time;
 if(blockEnd-origin.time<2*H)return finish(base,'short-transition');
 if(!(await verifyFinal(base,o)).checked)return finish(base,'unverified-base');
 report.baselineEta=eta;report.originalFirstMinutes=plan[0].m;report.originalTwa=plan[0].s;
 let winner=base;
 function run(p,a,m,trace=false,path=null){
  if(m<=1e-8)return p;const w=o.wind(p.lat,p.lon,p.time);if(!w)return null;
  if(a.mode==='TWA'&&(!Number.isInteger(a.s)||Math.abs(a.s)>180))return null;
  const c=a.mode==='TWA'?{mode:'TWA',signed:a.s,h:p.mode==='TWA'&&p.signed===a.s?p.actualHdg:norm(Math.round(w.twd-a.s))}:{mode:'HDG',h:norm(a.s)};
  const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);if(!z?.last)return null;
  if(trace)append(path,c,z,g);
  return {...z,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:z.last.hdg};
 }
 function replay(p,cs,trace=false,path=null,last=false){
  for(let i=0;i<cs.length;i++){
   const v=cs[i],m=last&&i===cs.length-1?(deadline-p.time)/M:v.m;if(m<=0)return null;
   p=run(p,v,m,trace,path);if(!p||p.finish)return p;
  }
  return p;
 }
 // Only spend time when the distinct next course is materially different
 // in actual wind or gate progress over a short real simulation.
 const probeMinutes=Math.min(45,plan[0].m),east=run(origin,plan[0],probeMinutes),next=run(origin,plan[1],probeMinutes);
 if(!east||!next||east.finish||next.finish)return finish(base,'probe-unavailable');
 const we=o.wind(east.lat,east.lon,east.time),wn=o.wind(next.lat,next.lon,next.time);
 if(!we||!wn)return finish(base,'probe-weather');
 report.probe={minutes:probeMinutes,originalWind:we.tws,alternativeWind:wn.tws};
 if(wn.tws<we.tws+.15&&distance(next,targetPosition(next,g))>=distance(east,targetPosition(east,g))-.25)return finish(base,'no-local-opportunity');
 const angle0=plan[0].s,angles=[...new Set(plan.slice(1,block+1).map(a=>a.s))].slice(0,3),joins=[];
 const windows=[2,3,4,6,9,11].filter(h=>origin.time+h*H<=blockEnd);
 if(!windows.length)return finish(base,'short-transition');
 for(const hours of windows){
  const k=base.path.findIndex(x=>x.time>=origin.time+hours*H),target=base.path[k],mins=(target.time-origin.time)/M,follow=target.mode==='TWA'?target.signed:plan[block].s;
  for(const first of [15,30,45,60,90,120,180,240]){
   if(first>mins-45)continue;
   for(const s of angles){
    if(o.cancel?.())return finish(base,'cancelled');
    const p=run(origin,twa(s,first),first);if(!p||p.finish)continue;
    let a=plan[0].m,b=mins-first-a,closest=null;
    function evaluate(a,b){
     if(a<.1||b<.1)return null;
     const p2=run(p,twa(angle0,a),a);if(!p2||p2.finish)return null;
     const p3=run(p2,twa(follow,b),b);if(!p3||p3.finish)return null;
     return {p:p3,err:distance(p3,target),a,b};
    }
    // Finite differences merely propose durations; every resulting plan
    // is actually simulated. Never snap to the intended rejoin point.
    for(let i=0;i<20;i++){
     const z=evaluate(a,b);if(!z)break;if(!closest||z.err<closest.err)closest=z;
     if(z.err<.005)break;
     const za=evaluate(a+.5,b),zb=evaluate(a,b+.5);if(!za||!zb)break;
     const dx=((target.lon-z.p.lon+540)%360)-180,dy=target.lat-z.p.lat,A=(((za.p.lon-z.p.lon+540)%360)-180)/.5,B=(((zb.p.lon-z.p.lon+540)%360)-180)/.5,C=(za.p.lat-z.p.lat)/.5,D=(zb.p.lat-z.p.lat)/.5,det=A*D-B*C;
     if(Math.abs(det)<1e-10)break;
     const da=(D*dx-B*dy)/det,db=(A*dy-C*dx)/det;
     a=Math.max(.2,a+Math.max(-20,Math.min(20,da)));b=Math.max(.2,b+Math.max(-40,Math.min(40,db)));
    }
    if(closest?.err<.06){const gain=target.time-closest.p.time;joins.push({hours,k,first,s,follow,a:closest.a,b:closest.b,gain,err:closest.err});}
   }
  }
  progress({phase:'whale-early-turn',window:hours,tested:joins.length});await new Promise(r=>setTimeout(r,0));
 }
 report.rejoins=joins.length;joins.sort((a,b)=>b.gain-a.gain);
 for(const a of joins.slice(0,8)){
  if(o.cancel?.())return finish(base,'cancelled');
  const anchor=base.path[a.k],prefix=[twa(a.s,a.first),twa(angle0,a.a),twa(a.follow,a.b)];
  const rest=groups.filter(x=>x.end.time>anchor.time).map(x=>({mode:x.mode,s:x.mode==='TWA'?base.path[x.first].signed:base.path[x.first].hdg,m:(x.end.time-Math.max(x.start.time,anchor.time))/M}));
  if(rest.length<5)continue;
  const pre=compact(prefix.concat(rest.slice(0,-4))),tail=rest.slice(-4);
  const p=replay(origin,pre);if(!p||p.finish)continue;
  let best=null,tries=0;
  function offer(q){
   tries++;report.tested++;
   if(q.slice(0,-1).some(x=>x.m<2)||q.some((x,i)=>i>0&&key(x)===key(q[i-1]))||key(pre.at(-1))===key(q[0]))return;
   const r=replay(p,q,false,null,true);if(!r?.finish||Math.min(distance(r,g.a),distance(r,g.b))<.35||best&&r.time>=best.eta)return;
   const path=[p],s=replay(p,q,true,path,true);
   if(!s?.finish||!northQuality(pack(path,o),g).normal)return;
   best={eta:r.time,q};
  }
  offer(tail);
  for(let x=-60;x<=60;x+=15){
   if(o.cancel?.())return finish(base,'cancelled');
   for(let y=-60;y<=60;y+=15)for(let z=-30;z<=30;z+=15){
    const q=tail.map(v=>({...v}));q[0].m+=x;q[1].m+=y;q[2].m+=z;offer(q);
   }
   await new Promise(r=>setTimeout(r,0));
  }
  if(best)for(const dt of [10,5,2,1,.25])for(let sweep=0;sweep<2;sweep++){
   if(o.cancel?.())return finish(base,'cancelled');
   for(let i=0;i<3;i++){
    const q0=best.q;
    for(const dx of [-dt,dt]){const q=q0.map(v=>({...v}));q[i].m+=dx;offer(q);}
    for(const ds of [-1,1]){const q=q0.map(v=>({...v}));q[i].s+=ds;offer(q);}
   }
   await new Promise(r=>setTimeout(r,0));
  }
  const trial={firstTwa:a.s,firstMinutes:a.first,checkpointHours:a.hours,checkpointGainMs:a.gain,tested:tries};report.trials.push(trial);
  if(!best||best.eta>=end(winner).time-1)continue;
  const path=[origin],r=replay(origin,pre.concat(best.q),true,path,true);
  if(!r?.finish)continue;
  const candidate=pack(path,o),q=northQuality(candidate,g),audit=await verifyFinal(candidate,o);
  Object.assign(trial,{eta:end(candidate).time,checked:audit.checked,normal:q.normal,marginNM:q.marginNM,reason:audit.reason});
  if(!audit.checked||!q.normal||q.marginNM<.35||end(candidate).time>=end(winner).time-1)continue;
  report.verified++;winner={...candidate,gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true}};
  report.selected={firstTwa:a.s,firstMinutes:a.first,marginNM:q.marginNM,checkpointHours:a.hours};
  progress({phase:'whale-early-turn',window:a.hours,tested:report.tested});
 }
 if(o.cancel?.())return finish(base,'cancelled');
 report.selectedEta=end(winner).time;report.savedMs=eta-end(winner).time;
 return finish(winner,winner===base?'retained':'adopted');
}

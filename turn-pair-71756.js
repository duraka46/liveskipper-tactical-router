// Challenge the incumbent at important tacks/gybes with joint turn timing
// and executable whole-degree commands on both sides. Never replace a
// verified route unless its entire remaining race is independently faster.
import {integrateCommand,diff,norm,lonNorm,distance,sailingBearing,targetPosition,routeRisk,R} from './core-71750.js';
import {displayedGroups,repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const M=60000,pos=p=>({lat:p.lat,lon:p.lon}),eta=r=>r.path.at(-1).time;
const eligible=(b,o)=>b?.commandAudit?.checked&&!b.partial&&!o.cancel?.()&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false;
function command(p,ref,offset,o){
 const w=o.wind(p.lat,p.lon,p.time);if(!w)return null;
 if(ref.mode==='TWA'){
  const signed=lonNorm(Math.round(ref.signed+offset)),h=p.mode==='TWA'&&p.signed===signed?p.actualHdg:norm(Math.round(w.twd-signed));return {mode:'TWA',h,signed};
 }
 return {mode:'HDG',h:norm(Math.round(ref.hdg+offset))};
}
function recount(path){let last=null,count=0,turn=path[0].time;return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=path[i-1].time;}return {...p,commands:count,lastTurn:turn};});}
export function turnWindows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),out=[];
 for(let i=0;i<gs.length-1;i++){
  const a=gs[i],b=gs[i+1];if(a.leg!==b.leg||a.end.finished)continue;
  const angle=diff(a.end.actualHdg??a.end.hdg,p[b.first].actualHdg??p[b.first].hdg);
  const d1=(a.end.time-a.start.time)/M,d2=(b.end.time-b.start.time)/M;
  if(angle<8||Math.min(d1,d2)<12)continue;
  // Do not cut inside the last step of a gate-crossing command.
  const anchor=a.first-1,index=b.end.finished?b.last-1:b.last;
  if(index<=b.first||p[index].finished||(p[index].time-a.end.time)/M<10)continue;
  const score=Math.min(100,d1,d2)*Math.min(120,angle);
  out.push({anchor,index,leg:a.leg,turn:a.last,d1,d2:(p[index].time-a.end.time)/M,angle,score});
 }
 // This is a supplemental bounded challenger; the original search is intact.
 // Retain distinct legs when competing for the two highest-leverage windows.
 const sorted=out.sort((a,b)=>b.score-a.score),picked=[];
 for(const w of sorted){if(!picked.some(x=>x.leg===w.leg)){picked.push(w);if(picked.length===2)return picked;}}
 for(const w of sorted){if(!picked.includes(w)){picked.push(w);if(picked.length===2)break;}}
 return picked;
}
function advance(p,cmd,m,o,goal,trace=false){return cmd&&integrateCommand(p,cmd,m,o.wind,o.boat,o.land,goal,trace);}
function scan(base,o,w){
 const p=base.path,a=p[w.anchor],cut=p[w.index],goal=o.targets[w.leg],r1=p[w.anchor+1],r2=p[w.turn+1],rows=[];
 const aim=p[Math.min(p.length-1,w.index+Math.max(1,Math.floor(60/(o.step??5))))],aimH=sailingBearing(cut,aim),oldWind=o.wind(cut.lat,cut.lon,cut.time);
 if(!oldWind)return [];
 const times=[-30,-20,-10,-5,-2,0,2,5,10,20,30].filter(d=>w.d1+d>=5&&w.d2-d>=5);
 for(const dt of times){
  for(const off1 of (Math.abs(dt)<=10?[-2,0,2]:[0])){
   const c1=command(a,r1,off1,o),z1=advance(a,c1,w.d1+dt,o,goal);
   if(!z1||z1.finish)continue;
   for(const off2 of (Math.abs(dt)<=10?[-2,0,2]:[0])){
    if(o.cancel?.())return [];
    if(dt===0&&off1===0&&off2===0)continue;
    const c2=command(z1,r2,off2,o),z2=advance(z1,c2,w.d2-dt,o,goal);
    if(!z2||z2.finish)continue;
    const shift=distance(z2,cut),h=sailingBearing(cut,z2),lateral=shift*Math.sin(lonNorm(h-aimH)*R),next=o.wind(z2.lat,z2.lon,z2.time);
    if(!next||shift<.008)continue;
    rows.push({dt,off1,off2,shift,lateral,forward:distance(cut,aim)-distance(z2,aim),strength:next.tws-oldWind.tws,gate:distance(cut,targetPosition(cut,goal))-distance(z2,targetPosition(z2,goal))});
   }
  }
 }
 return rows;
}
export function shortlistTurns(rows,limit=5){
 const out=[],seen=new Set();function add(r){if(!r||out.length>=limit)return;const k=[r.dt,r.off1,r.off2].join(',');if(!seen.has(k)){seen.add(k);out.push(r)}}
 const best=(rs,score)=>rs.slice().sort((a,b)=>score(b)-score(a))[0],rank=r=>r.forward+.15*r.strength;
 for(const sign of [-1,1])add(best(rows.filter(r=>r.dt*sign>0),rank));
 for(const sign of [-1,1])add(best(rows.filter(r=>r.lateral*sign>=0),rank));
 for(const score of [r=>r.forward,r=>r.gate,r=>r.strength])add(best(rows,score));
 return out;
}
function append(path,z,c,leg,goal){
 const a=path.at(-1);
 for(const [i,p] of z.samples.entries())path.push({...p,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:p.hdg,leg,total:a.total+p.nm,finished:false,gateCrossed:false,buoy:false,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(i?z.samples[i-1]:a,targetPosition(i?z.samples[i-1]:a,goal)))*R)});
}
async function stitch(base,o,w,r){
 const p=base.path,a=p[w.anchor],cut=p[w.index],head=p.slice(0,w.anchor+1),goal=o.targets[w.leg];
 const c1=command(a,p[w.anchor+1],r.off1,o),z1=advance(a,c1,w.d1+r.dt,o,goal,true);
 if(!z1?.samples?.length||z1.finish)return null;append(head,z1,c1,w.leg,goal);
 const c2=command(head.at(-1),p[w.turn+1],r.off2,o),z2=advance(head.at(-1),c2,w.d2-r.dt,o,goal,true);
 if(!z2?.samples?.length||z2.finish)return null;append(head,z2,c2,w.leg,goal);
 const from=head.at(-1),tailOpts={...o,start:pos(from),departure:from.time,targets:o.targets.slice(w.leg),maxTime:Math.min(o.maxTime,eta(base)),etaFirst:true};
 const tailSeed={path:[{...from,total:0},...p.slice(w.index+1).map(q=>({...q,leg:q.leg-w.leg,total:q.total-cut.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
 const tail=await repairExecutablePlan(tailSeed,tailOpts);if(!tail||o.cancel?.())return null;
 head.push(...tail.path.slice(1).map(q=>({...q,leg:q.leg+w.leg,total:q.total+from.total})));
 const candidate={...base,path:recount(head),iso:[],partial:false,remaining:0,completedLegs:o.targets.length};
 if(eta(candidate)>=eta(base))return null;
 const audit=await verifyFinal(candidate,o);if(!audit.checked)return null;
 return {...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(candidate)-eta(base)},gateAudit:audit.gateAudit,risk:routeRisk(candidate.path,o.wind,o.boat)};
}
export async function challengeTurnPairs(base,o,{progress=()=>{},limit=5}={}){
 const windows=turnWindows(base,o);if(!windows.length)return base;
 let winner=base;const t=Date.now(),report={baselineEta:eta(base),probes:0,tested:0,verified:0,windows:[]};
 for(const w of windows){
  if(o.cancel?.())return base;const rows=scan(base,o,w),short=shortlistTurns(rows,limit),entry={leg:w.leg+1,angle:w.angle,turn:base.path[w.turn].time,probes:rows.length,trials:[]};
  report.probes+=rows.length;report.windows.push(entry);
  for(const r of short){if(o.cancel?.())return base;report.tested++;const trial={...r};entry.trials.push(trial);
   try{progress({phase:'turn-pair',tested:report.windows.length,total:windows.length});const c=await stitch(base,o,w,r);if(!c){trial.status='not-faster-or-invalid';continue;}trial.gainMs=eta(base)-eta(c);report.verified++;if(eta(c)<eta(winner))winner=c;}catch{trial.status='failed';}
  }
 }
 return {...winner,turnPairs:{...report,status:winner===base?'retained':'adopted',savedMs:eta(base)-eta(winner),elapsedMs:Date.now()-t}};
}

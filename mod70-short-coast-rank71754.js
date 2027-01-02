// Additional short coastal command search, isolated to MOD70.
// A gate gain alone never overrides the full-course audited incumbent.
import {distance,sailingBearing,sailingMove,gateFraction,gatePoint,integrateCommand,diff,norm,lonNorm,bestVMG,R,routeRisk,targetPosition} from './core-71750.js';
import {repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const M=60000,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const near=(p,land)=>[0,45,90,135,180,225,270,315].some(h=>land.segment(p,sailingMove(p,h,5)));
const sim=(p,h,m,o,g,trace=false)=>integrateCommand(p,{mode:'HDG',h},m,o.wind,o.boat,o.land,g,trace);
function append(path,h,z,completed,g){
 const a=path.at(-1);
 for(const [i,p] of z.samples.entries()){
  const done=completed&&i===z.samples.length-1,previous=i?z.samples[i-1]:a;
  path.push({...p,mode:'HDG',hdg:h,actualHdg:p.hdg,leg:0,total:(a.total??0)+p.nm,finished:done,gateCrossed:done,buoy:done&&!!g.buoy,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(previous,targetPosition(previous,g)))*R)});
 }
}
function recount(path){let last=null,count=0,turn=path[0].time;return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=path[i-1].time;}return {...p,commands:count,lastTurn:turn};});}
function gateHeadings(p,g){
 const a=Math.round(sailingBearing(p,g.a)),b=Math.round(sailingBearing(p,g.b)),d=lonNorm(b-a),out=[];
 // Gate bearing interval (including a small numerical margin).
 for(let i=Math.min(0,d)-1;i<=Math.max(0,d)+1;i++)out.push(norm(a+i));
 return out;
}
export async function scanShortCoast(start,baseHeading,gate,o,deadline){
 const w=o.wind(start.lat,start.lon,start.time);if(!w)return {hits:[],probes:0};
 const firsts=new Set(),vmg=bestVMG(w.tws,o.boat);
 const add=h=>firsts.add(norm(Math.round(h)));
 for(let h=0;h<360;h+=6)add(h);
 for(const c of [baseHeading,w.twd-vmg.up.a,w.twd+vmg.up.a,w.twd-vmg.down.a,w.twd+vmg.down.a])
  for(let d=-9;d<=9;d++)add(c+d);
 const zones=new Map();let best=null,probes=0;
 function offer(a,h1,m,h2){
  if(o.cancel?.())return;
  const remaining=(deadline-a.time)/M;if(remaining<=0)return;
  probes++;
  const z=sim(a,h2,remaining,o,gate);if(!z?.finish)return;
  const h={h1,m,h2,time:z.time,point:pos(z)};
  const zone=Math.max(0,Math.min(11,Math.floor(gateFraction(z,gate)*12)));
  if(!zones.has(zone)||zones.get(zone).time>z.time)zones.set(zone,h);
  if(!best||best.time>z.time)best=h;
 }
 for(const h2 of gateHeadings(start,gate))offer(start,null,0,h2);
 for(const h1 of firsts){
  if(o.cancel?.())return {hits:[],probes};
  for(const m of [2,3,4,5,6,9,12,15,20,25,30,36]){
   if(start.time+m*M>=deadline)continue;
   const a=sim(start,h1,m,o,gate);if(!a||a.finish)continue;
   for(const h2 of gateHeadings(a,gate)){if(h1!==h2)offer(a,h1,m,h2);}
  }
  if(firsts.size>0)await new Promise(r=>setTimeout(r,0));
 }
 return {hits:best?[best,...[...zones.values()].filter(h=>h!==best).sort((a,b)=>a.time-b.time)]:[],probes};
}
async function build(base,o,endIndex,hit,deadline){
 const g=o.targets[0],end=base.path[endIndex],head=[base.path[0]];
 if(hit.m){
  const z=sim(head[0],hit.h1,hit.m,o,g,true);if(!z?.samples?.length||z.finish)return null;
  append(head,hit.h1,z,false,g);
 }
 const a=head.at(-1),z=sim(a,hit.h2,(deadline-a.time)/M,o,g,true);
 if(!z?.finish)return null;
 append(head,hit.h2,z,true,g);
 const cross=head.at(-1),shift=cross.time-end.time;
 if(endIndex<base.path.length-1){
  const tailOpts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(1),maxTime:Math.min(o.maxTime,eta(base))};
  const tailSeed={path:[{...pos(cross),time:cross.time,total:0},...base.path.slice(endIndex+1).map(p=>({...p,leg:p.leg-1,time:p.time+shift,total:p.total-end.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
  const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});if(!tail)return null;
  head.push(...tail.path.slice(1).map(p=>({...p,leg:p.leg+1,total:p.total+cross.total})));
 }
 const seed={path:recount(head),partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};
 const audit=await verifyFinal(seed,o);
 if(!audit.checked)return null;
 return {...seed,commandAudit:audit};
}
export async function challengeShortCoast(base,o,{progress=()=>{}}={}){
 if(!base?.commandAudit?.checked||base.partial||o.cancel?.()||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.boat?.name!=='MOD70'||!o.land||o.targets?.[0]?.type!=='gate')return base;
 const endIndex=base.path.findIndex(p=>p.finished&&p.gateCrossed&&p.leg===0);
 if(endIndex<1)return base;
 const start=base.path[0],end=base.path[endIndex],gate=o.targets[0];
 // Short coastal approaches only. The existing primary search is never constrained.
 if(end.time-start.time>4*60*M||distance(start,targetPosition(start,gate))>85||!near(start,o.land))return base;
 const begun=Date.now(),deadline=Math.min(o.maxTime,end.time+10*M);
 const {hits,probes}=await scanShortCoast(start,base.path[1].actualHdg??base.path[1].hdg,gate,o,deadline);
 if(o.cancel?.())return base;
 let winner=base;const trials=[];
 for(const h of hits){
  if(o.cancel?.())return base;
  // Avoid replaying an identical crossing and time; preserve different gate exits.
  if(Math.abs(h.time-end.time)<1000&&distance(h.point,end)<.01)continue;
  const row={...h,gateGainMs:end.time-h.time};trials.push(row);
  progress({phase:'mod70-short-coast',tested:trials.length,total:hits.length});
  try{
   const r=await build(base,o,endIndex,h,deadline);if(!r){row.status='invalid';continue;}
   row.gainMs=eta(base)-eta(r);
   if(eta(r)>=eta(winner)){row.status='not-faster';continue;}
   row.status='adopted';winner={...base,...r,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:r.commandAudit.gateAudit,commandAudit:{...r.commandAudit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:r.commandAudit.maxDriftNM,deltaMs:-row.gainMs}};
  }catch{row.status='failed';}
 }
 return {...winner,shortCoastal:{status:winner===base?'retained':'adopted',baselineEta:eta(base),savedMs:eta(base)-eta(winner),probes,trials,elapsedMs:Date.now()-begun}};
}

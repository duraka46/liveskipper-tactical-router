// Experimental additional same-time tactical corridor scan. The existing
// 7.17.54 winner is never replaced without a complete executable ETA audit.
// No changes to the search beam, wind, polars, physics, or gate constraints.
import {integrateCommand,bestVMG,diff,norm,lonNorm,distance,sailingBearing,speed,targetPosition,routeRisk,R} from './core-71750.js';
import {displayedGroups,repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const M=60000,H=60*M,pos=p=>({lat:p.lat,lon:p.lon}),eta=r=>r.path.at(-1).time;
const eligible=(b,o)=>b?.commandAudit?.checked&&!b.partial&&!o.cancel?.()&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false;
function recount(path){let last=null,count=0,turn=path[0].time;return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=path[i-1].time;}return {...p,commands:count,lastTurn:turn};});}
function choices(a,baseline,o,angles=true){
 const w=o.wind(a.lat,a.lon,a.time);if(!w)return [];
 const cs=new Map(),add=(mode,v)=>{
  const signed=mode==='TWA'?lonNorm(Math.round(v)):undefined,h=mode==='TWA'?norm(Math.round(w.twd-signed)):norm(Math.round(v));
  if(speed(w.tws,diff(h,w.twd),o.boat)>.05)cs.set(mode==='TWA'?'T'+signed:'H'+h,{mode,h,signed});
 };
 for(const v of [-10,-6,-3,0,3,6,10])add('HDG',baseline+v);
 if(o.steeringMode==='auto'){
  const signed=lonNorm(w.twd-baseline);
  add('TWA',signed);
  const vm=bestVMG(w.tws,o.boat),optimal=Math.sign(signed||1)*(Math.abs(signed)<90?vm.up.a:vm.down.a);
  add('TWA',optimal);
  if(angles){for(const v of [-5,-3,-2,-1,1,2,3,5]){add('TWA',signed+v);add('TWA',optimal+v);}}
 }
 return [...cs.values()];
}
// Compare equal-clock positions, rather than requiring the new trajectory
// to intersect a prior point/gate earlier. Choose both sides of the old
// corridor independently; keep distinct command families.
export function positionWindows(base,o){
 if(!eligible(base,o))return [];
 const groups=displayedGroups(base.path),out=[];
 for(let leg=0;leg<o.targets.length;leg++){
  const gs=groups.filter(g=>g.leg===leg);if(gs.length<2)continue;
  const anchor=gs[0].first-1,begin=base.path[anchor],last=gs.at(-1).last;
  const indices=[];
  for(const minutes of [30,75,150]){
   const i=base.path.findIndex((p,i)=>i>anchor&&i<last&&p.time>=begin.time+minutes*M);
   if(i>anchor&&base.path[last].time-base.path[i].time>20*M)indices.push(i);
  }
  // Existing maneuver boundary, including long holds. For performance
  // this adds one distinct cut per leg, not a limit on the original search.
  const boundary=gs.find(g=>!g.end.finished&&g.end.time-begin.time>=15*M&&g.end.time-begin.time<=4*H);
  if(boundary)indices.push(boundary.last);
  const cuts=[...new Set(indices)].sort((a,b)=>a-b);
  if(cuts.length)out.push({anchor,leg,cuts});
 }
 return out;
}
function scan(base,o,w,angles){
 const path=base.path,a=path[w.anchor],g=o.targets[w.leg],baseline=path[w.anchor+1].actualHdg??path[w.anchor+1].hdg,cs=choices(a,baseline,o,angles),out=[],narrow=new Set(choices(a,baseline,o,false).map(c=>c.mode+':'+(c.signed??c.h)));
 for(const index of w.cuts){
  const cut=path[index],minutes=(cut.time-a.time)/M,aimIndex=Math.min(path.length-1,index+Math.max(1,Math.floor(60/Math.max(1,o.step??5)))),aim=path[aimIndex];
  const aimH=sailingBearing(cut,aim),oldWind=o.wind(cut.lat,cut.lon,cut.time);
  for(const c of cs){
   if(o.cancel?.())return [];
   const z=integrateCommand(a,c,minutes,o.wind,o.boat,o.land,g);
   if(!z||z.finish||distance(z,cut)<.015)continue;
   const shift=distance(z,cut),h=sailingBearing(cut,z),lateral=shift*Math.sin(lonNorm(h-aimH)*R);
   const along=shift*Math.cos(lonNorm(h-aimH)*R),nextWind=o.wind(z.lat,z.lon,z.time);
   if(!nextWind||!oldWind)continue;
   // Screen the local endpoint with no hard ETA or wind threshold.
   // Preserve the best positions on both sides, even if they are behind.
   const forward=distance(cut,aim)-distance(z,aim);
   const strength=nextWind.tws-oldWind.tws;
   const gate=distance(cut,targetPosition(cut,g))-distance(z,targetPosition(z,g));
   out.push({index,c,narrow:narrow.has(c.mode+':'+(c.signed??c.h)),minutes,shift,lateral,along,forward,strength,gate,point:pos(z)});
  }
 }
 return out;
}
export function shortlistPositions(rows,limit=12){
 const out=[],seen=new Set(),key=r=>r.index+'|'+r.c.mode+'|'+(r.c.signed??r.c.h);
 function add(r){if(r&&!seen.has(key(r))&&out.length<limit){seen.add(key(r));out.push(r)}}
 const indexes=[...new Set(rows.map(r=>r.index))];
 for(const index of indexes){
  const rs=rows.filter(r=>r.index===index);
  for(const sign of [-1,1]){
   const side=rs.filter(r=>r.lateral*sign>=0);
   add(side.sort((a,b)=>(b.forward+b.strength*.22)-(a.forward+a.strength*.22))[0]);
  }
 }
 for(const rank of [r=>r.forward,r=>r.gate,r=>r.strength,r=>r.along]){
  const list=rows.slice().sort((a,b)=>rank(b)-rank(a));
  for(const r of list){if(!seen.has(key(r))){add(r);break;}}
 }
 return out;
}
export async function stitchPositionCandidate(base,o,w,hit){
 const a=base.path[w.anchor],g=o.targets[w.leg],end=base.path[hit.index],head=base.path.slice(0,w.anchor+1);
 const z=integrateCommand(a,hit.c,hit.minutes,o.wind,o.boat,o.land,g,true);
 if(!z?.samples?.length||z.finish)return null;
 for(const [i,p] of z.samples.entries())head.push({...p,mode:hit.c.mode,hdg:hit.c.h,signed:hit.c.signed,actualHdg:p.hdg,leg:w.leg,total:a.total+p.nm,finished:false,gateCrossed:false,buoy:false,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(i?z.samples[i-1]:a,targetPosition(i?z.samples[i-1]:a,g)))*R)});
 const from=head.at(-1),tailOpts={...o,start:pos(from),departure:from.time,targets:o.targets.slice(w.leg),maxTime:Math.min(o.maxTime,eta(base)),etaFirst:true};
 // Use the incumbent continuation as a seed, not a waypoint constraint.
 // Its times are re-integrated and all remaining gates physically crossed.
 const tailSeed={path:[{...pos(from),time:from.time,total:0},...base.path.slice(hit.index+1).map(p=>({...p,leg:p.leg-w.leg,total:p.total-end.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
 const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});if(!tail||o.cancel?.())return null;
 head.push(...tail.path.slice(1).map(p=>({...p,leg:p.leg+w.leg,total:p.total+from.total})));
 const candidate={...base,path:recount(head),iso:[],partial:false,remaining:0,completedLegs:o.targets.length};
 // Strict whole-race independent audit. A faster nominal time is not enough.
 const audit=await verifyFinal(candidate,o);
 if(!audit.checked)return null;
 return {...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(candidate)-eta(base)},gateAudit:audit.gateAudit,risk:routeRisk(candidate.path,o.wind,o.boat)};
}
export async function challengePositions(base,o,{angles=true,progress=()=>{},limit=8,balanced=true,solvePositions=null}={}){
 const windows=positionWindows(base,o);if(!windows.length)return base;
 let winner=base;
 const report={status:'retained',baselineEta:eta(base),probes:0,tested:0,verified:0,adopted:0,windows:[]},t=Date.now();
 for(const w of windows){
  if(o.cancel?.())return base;
  const rows=scan(base,o,w,angles),short=shortlistPositions(rows,limit),r={leg:w.leg+1,probes:rows.length,trials:[]};
  if(angles&&balanced){
   const keys=new Set(short.map(x=>x.index+'|'+x.c.mode+'|'+(x.c.signed??x.c.h)));
   for(const a of shortlistPositions(rows.filter(x=>x.narrow),Math.min(6,limit))){
    const k=a.index+'|'+a.c.mode+'|'+(a.c.signed??a.c.h);
    if(!keys.has(k)){keys.add(k);short.push(a);}
   }
  }
  report.probes+=rows.length;report.windows.push(r);
  let answers=null;
  if(solvePositions)progress({phase:'strategic-position',tested:report.windows.length,total:windows.length});
  if(solvePositions)try{answers=await solvePositions(base,o,w,short);}catch{}
  for(const [j,h] of short.entries()){
   if(o.cancel?.())return base;
   const trial={mode:h.c.mode,h:h.c.h,signed:h.c.signed,hold:h.minutes,shift:h.shift,forward:h.forward,lateral:h.lateral};r.trials.push(trial);report.tested++;
   progress({phase:'strategic-position',tested:report.windows.length,total:windows.length});
   try{
    let c=answers?.[j];
    if(c!==undefined&&c!==null){try{if(!c.path?.length||c.path[0].lat!==base.path[0].lat||c.path[0].lon!==base.path[0].lon||c.path[0].time!==base.path[0].time||!(await verifyFinal(c,o)).checked)c=undefined;}catch{c=undefined;}}
    if(c===undefined)c=await stitchPositionCandidate(base,o,w,h);if(!c){trial.status='audit-failed';continue;}
    const gain=eta(base)-eta(c);trial.gainMs=gain;report.verified++;
    if(eta(c)<eta(winner)){winner=c;trial.status='adopted';report.adopted++;}else trial.status='not-faster';
   }catch(e){trial.status='failed';}
  }
 }
 return {...winner,strategicPositions:{...report,status:winner===base?'retained':'adopted',savedMs:eta(base)-eta(winner),elapsedMs:Date.now()-t}};
}

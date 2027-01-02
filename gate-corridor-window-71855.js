// Independent diversified single-leg search. The remaining route is rebuilt
// from each real crossing; no synthetic gate, shortcut or cached ETA.
import {route,distance,gatePoint} from './core-71750.js';
import {pathKey} from './route-candidates-71750.js';
import {commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715-rank71754.js';
import {stabilizeRoute} from './stability-716.js';
const pos=p=>({lat:p.lat,lon:p.lon});
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
export async function stitchGateCandidate(base,opts,w,seed,q,tailCache=new Map()){
 const path=base.path,anchor=path[w.index],originalEnd=path[w.end];
 const one=await repairExecutablePlan(await stabilizeRoute(seed,q),q)??await repairExecutablePlan(seed,q);
 if(!one||opts.cancel?.())return null;
 const head=path.slice(0,w.index+1);
 for(const a of one.path.slice(1))head.push({...a,leg:w.leg,total:anchor.total+a.total});
 const cross=head.at(-1),shift=cross.time-originalEnd.time,nextLeg=w.leg+1;
 let joined=head;
 if(w.end<path.length-1){
  const tailOpts={...opts,start:pos(cross),departure:cross.time,targets:opts.targets.slice(nextLeg)};
  const tailPath=[{...pos(cross),time:cross.time,total:0},...path.slice(w.end+1).map(a=>({...a,leg:a.leg-nextLeg,time:a.time+shift,total:a.total-originalEnd.total}))];
  const tailSeed={path:tailPath,partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
  // Same real crossing state + same baseline suffix = identical deterministic
  // continuation. Never round coordinates or crossing time for reuse.
  const key=JSON.stringify([cross.lat,cross.lon,cross.time]);
  let tail;
  if(tailCache.has(key))tail=tailCache.get(key);
  else{
   tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});
   if(!opts.cancel?.())tailCache.set(key,tail);
  }
  if(!tail||opts.cancel?.())return null;
  joined=[...head,...tail.path.slice(1).map(a=>({...a,leg:a.leg+nextLeg,total:a.total+cross.total}))];
 }
 return {path:recount(joined),partial:false,iso:[],completedLegs:opts.targets.length,remaining:0};
}
// Every gate is eligible, including the final crossing and short legs. Split
// the gate into independent zones; the original gate remains the crossing test.
// Discovery resolution is not final command resolution.
export async function resolveGateCorridors(base,opts,w,solveZones,solveStitches=null){
 const anchor=base.path[w.index],goal=opts.targets[w.leg],end=base.path[w.end],hours=(end.time-anchor.time)/3600000;
 const q={...opts,start:pos(anchor),departure:anchor.time,targets:[goal],quality:opts.quality,step:opts.step,collect:3,gateLookahead:opts.targets[w.leg+1],race:opts.race!==false,smart:true,refine:false,variant:0,recordIso:false,maxTime:Math.min(opts.maxTime,base.path.at(-1).time),onProgress:()=>{}};
 const out=[],legacyRows=[],legacySeen=[],seen=new Set(),tailCache=new Map(),localVmgCache=new Map(),jobs=[];
 const precise=goal.type==='gate'?[[0,.25],[.25,.5],[.5,.75],[.75,1]].map(([lo,hi])=>({...q,targets:[{...goal,a:gatePoint(goal,lo),b:gatePoint(goal,hi)}],gateConstraint:goal})):[{...q,collect:1}];
 const zones=hours>10?[...precise.map(z=>({...z,quality:'fast',step:30,race:false})),...precise]:precise;
 let answers=null;
 if(solveZones)try{answers=await solveZones(zones);}catch{}
 for(let i=0;i<zones.length;i++){
  if(opts.cancel?.())return [];
  let raw=answers?.[i];if(!raw)try{raw=await route({...zones[i],sharedVmgCache:localVmgCache});}catch{continue;}
  if(raw.partial)continue;
  for(const p of [raw.path,...(raw.candidates??[])]){
   if(opts.cancel?.())return [];
   // Endpoints < 0.015 NM / 60 seconds apart are NOT necessarily
   // equivalent: position, timing and preceding commands affect the next leg.
   // Only skip genuinely identical trajectories.
   const legacy=!legacySeen.some(s=>distance(p.at(-1),s.at(-1))<.015&&Math.abs(p.at(-1).time-s.at(-1).time)<60000);
   if(legacy)legacySeen.push(p);
   const k=pathKey(p);if(seen.has(k))continue;seen.add(k);
   const seed={path:p,partial:false,completedLegs:1,remaining:0,iso:[]};
   if(solveStitches)jobs.push({seed,legacy});
   else try{const r=await stitchGateCandidate(base,opts,w,seed,q,tailCache);if(r){out.push(r);if(legacy)legacyRows.push(r);}}catch{}
  }
 }
 if(solveStitches&&jobs.length){
  let results=null;try{results=await solveStitches(base,opts,w,jobs.map(x=>x.seed),q);}catch{}
  for(const [i,{seed,legacy}] of jobs.entries()){
   if(opts.cancel?.())return [];
   try{
    let r=results?.[i];
    if(r!==undefined&&r!==null&&(!r.path?.length||r.partial||r.path[0].lat!==base.path[0].lat||r.path[0].lon!==base.path[0].lon||r.path[0].time!==base.path[0].time||r.path.filter(p=>p.finished).length!==opts.targets.length))r=undefined;
    if(r===undefined)r=await stitchGateCandidate(base,opts,w,seed,q,tailCache);
    if(r){out.push(r);if(legacy)legacyRows.push(r);}
   }catch{}
  }
 }
 // The legacy search chain is preserved for a no-regression comparison;
 // additional complete paths compete only after that chain has finished.
 Object.defineProperty(out,'legacyRows',{value:legacyRows});
 return out;
}

// Independent diversified single-leg search. The remaining route is rebuilt
// from each real crossing; no synthetic gate, shortcut or cached ETA.
import {route,distance} from './core-71743.js';
import {commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {stabilizeRoute} from './stability-716.js';
const pos=p=>({lat:p.lat,lon:p.lon});
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
async function stitch(base,opts,w,seed,q){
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
  const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});
  if(!tail||opts.cancel?.())return null;
  joined=[...head,...tail.path.slice(1).map(a=>({...a,leg:a.leg+nextLeg,total:a.total+cross.total}))];
 }
 return {path:recount(joined),partial:false,iso:[],completedLegs:opts.targets.length,remaining:0};
}
export async function resolveCorridors(base,opts,w){
 const anchor=base.path[w.index],goal=opts.targets[w.leg];
 // A distinct, coarse solver for candidate discovery only. Actual
 // commands are reintegrated and checked with the unchanged physics.
 const q={...opts,start:pos(anchor),departure:anchor.time,targets:[goal],quality:'fast',step:30,collect:3,gateLookahead:opts.targets[w.leg+1],race:false,smart:true,refine:false,variant:0,corridorDiversity:true,maxTime:Math.min(opts.maxTime,base.path.at(-1).time),onProgress:()=>{}};
 let raw;try{raw=await route(q);}catch{return [];}
 if(raw.partial||opts.cancel?.())return [];
 const seeds=[raw.path,...(raw.candidates??[])],selected=[],out=[];
 for(const p of seeds){
  if(selected.some(s=>distance(p.at(-1),s.at(-1))<.08&&Math.abs(p.at(-1).time-s.at(-1).time)<60000))continue;
  selected.push(p);if(selected.length>=3)break;
 }
 for(const p of selected){
  if(opts.cancel?.())return [];
  try{const r=await stitch(base,opts,w,{path:p,partial:false,completedLegs:1,remaining:0,iso:[]},q);if(r)out.push(r);}catch{}
 }
 return out;
}

// Open independent ocean corridors before the Galapagos approach, rather
// than treating the original route's first 40+ hours as immutable. Virtual
// search gates are internal probes ONLY: they are never race marks and
// cannot survive into the displayed/verified route.
import {distance,gatePoint,lonNorm,norm,integrateCommand,targetPosition,sailingBearing,diff,R} from './core-71750.js';
import {searchLeg} from './whale-gate-71813-search.js';
import {northGate,northQuality,galapagosSide} from './whale-north-gate-71813.js';
import {displayedGroups,repairExecutablePlan} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
const complete=r=>r?.path?.length>1&&!r.partial&&r.path.at(-1).finished;
const prefixProfile={step:25,bin:.18,keep:4,cap:330,vmg:true,vmgWeight:.04,rotated:true,rotate:0,extra:true,approachCorridor:80};
const tailProfile={...prefixProfile,step:15,bin:.10};
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
export function oceanCorridorProbes(o){
 if(!northGate(o)||!o.whaleNextGate||!o.start||!o.wind||o.avoid&&!o.land)return [];
 const g=o.targets[0],mid=gatePoint(g,.5);
 if(distance(o.start,mid)<350||lonNorm(mid.lon-o.start.lon)<4.0)return [];
 // Open two adjoining sections of an offshore line ~190 NM west of
 // the actual gate. The line lies far outside the island passages.
 // Relative geometry, independent of start tick, forecast or player's ID.
 const lon=lonNorm(mid.lon-3.2);
 return [{id:'offshore-southwest',lo:-1.55,hi:-.45},{id:'offshore-west',lo:-.45,hi:.75}].map(t=>({id:t.id,goal:{type:'gate',a:{lat:mid.lat+t.lo,lon},b:{lat:mid.lat+t.hi,lon}}}));
}
function append(path,z,c,g){
 const total=path.at(-1).total??0;
 for(const [i,x] of z.samples.entries()){
  const prev=path.at(-1),done=z.finish&&i===z.samples.length-1;
  path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,total:total+x.nm,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,g)))*R)});
 }
}
// Replay grouped whole-degree commands to the ACTUAL target. Crossing a
// synthetic line can truncate an integration step. Recompute that endpoint
// rather than snapping it to the probe or carrying a fake gate crossing.
export function replayProbePrefix(raw,o){
 if(!raw?.reached||!raw.path?.length)return null;
 const g=o.targets[0],path=[{...o.start,time:o.departure,total:0}];
 for(const group of displayedGroups(raw.path)){
  if(o.cancel?.())return null;
  const p=path.at(-1),x=raw.path[group.first],w=o.wind(p.lat,p.lon,p.time);
  if(!w||group.end.time<=p.time)return null;
  const c=group.mode==='TWA'?{mode:'TWA',signed:x.signed,h:p.mode==='TWA'&&p.signed===x.signed?p.actualHdg:norm(Math.round(w.twd-x.signed))}:{mode:'HDG',h:x.hdg};
  const z=integrateCommand(p,c,(group.end.time-p.time)/M,o.wind,o.boat,o.land,g,true);
  if(!z?.samples?.length)return null;append(path,z,c,g);
  if(z.finish)break;
 }
 return path;
}
export async function searchNorthOceanCorridors(base,o,{progress=()=>{},search=searchLeg}={}){
 const probes=oceanCorridorProbes(o);
 if(!probes.length||o.cancel?.())return {candidates:[],trials:[]};
 const g={...o.targets[0],approachSide:galapagosSide(o.targets[0])};o={...o,targets:[g]};
 const start={...o.start,time:o.departure,total:0},width=distance(g.a,g.b),inset=Math.min(.09,Math.max(.015,.2/width)),actual={...g,a:gatePoint(g,inset),b:gatePoint(g,1-inset)};
 const trials=[],candidates=[];
 // Both probes get the same incumbent deadline. No pruning based on another
 // corridor's early arrival, device speed, or timing of worker completion.
 const deadline=complete(base)?Math.min(o.maxTime,eta(base)+(northQuality(base,g).normal?0:4*H)):o.maxTime;
 if(deadline<=start.time)return {candidates,trials};
 for(const [i,probe] of probes.entries()){
  if(o.cancel?.())return {candidates:[],trials};
  progress({phase:'whale-ocean-corridor',sector:i+1,sectors:probes.length,stage:'ocean'});
  const trial={id:probe.id};trials.push(trial);
  try{
   const first=await search(start,probe.goal,{...o,maxTime:deadline},0,{...prefixProfile,id:probe.id+'-prefix'},p=>progress({...p,phase:'whale-ocean-corridor',sector:i+1,sectors:probes.length,stage:'ocean'}));
   if(!first?.reached){trial.reason='probe-not-reached';continue;}
   const prefix=replayProbePrefix(first,o);
   if(!prefix?.length||prefix.length<2){trial.reason='prefix-not-executable';continue;}
   trial.probeTime=prefix.at(-1).time;
   let r;
   if(prefix.at(-1).finished)r=pack(prefix,o);
   else{
    progress({phase:'whale-ocean-corridor',sector:i+1,sectors:probes.length,stage:'gate'});
    const tail=await search(prefix.at(-1),actual,{...o,maxTime:deadline},0,{...tailProfile,id:probe.id+'-tail'},p=>progress({...p,phase:'whale-ocean-corridor',sector:i+1,sectors:probes.length,stage:'gate'}));
    if(!tail?.reached){trial.reason='gate-not-reached';continue;}
    r=pack(prefix.concat(tail.path.slice(1)),o);
   }
   let a=await verifyFinal(r,o);
   if(!a.checked&&!o.cancel?.()){try{const repaired=await repairExecutablePlan(r,{...o,etaFirst:true});if(repaired){r=repaired;a=await verifyFinal(r,o);}}catch{}}
   const q=northQuality(r,g);Object.assign(trial,{eta:eta(r),checked:a.checked,normal:q.normal,marginNM:q.marginNM,reason:a.reason});
   if(!a.checked||!q.normal||eta(r)>deadline||o.cancel?.())continue;
   candidates.push({...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit});
  }catch(e){trial.reason=String(e?.message??e);}
 }
 return o.cancel?.()?{candidates:[],trials}:{candidates,trials};
}

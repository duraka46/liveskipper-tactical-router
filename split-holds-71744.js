// Challenge lengthy single-command gate approaches using two distinct holds.
// The search is independent of the primary isochrone beam. Candidates are
// ranked by verified whole-course arrival, not predicted gate ETA alone.
import {distance,diff,norm,integrateCommand,sailingBearing,targetPosition,gateFraction,R,route,routeRisk} from './core-71740.js';
import {displayedGroups,commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {stabilizeRoute} from './stability-716.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
export function splitWindows(base,o){
 if(!base?.commandAudit?.checked||base.partial||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!o.targets?.length)return [];
 if(base.path.filter(p=>p.finished).length!==o.targets.length)return [];
 const groups=displayedGroups(base.path).filter(g=>g.mode==='HDG'&&g.end.finished&&o.targets[g.leg]?.type==='gate'&&(o.etaFirst?g.end.time>g.start.time:g.end.time-g.start.time>=5*H&&distance(g.start,g.end)>=40));
 return (o.etaFirst?groups:groups.sort((a,b)=>(b.end.time-b.start.time)-(a.end.time-a.start.time)).slice(0,2)).sort((a,b)=>a.leg-b.leg);
}
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
function append(head,p,h,z,leg,goal){
 for(const [i,x] of z.samples.entries()){
  const done=z.finish&&i===z.samples.length-1,prev=i?z.samples[i-1]:p;
  head.push({...x,hdg:h,actualHdg:x.hdg,mode:'HDG',leg,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,total:(p.total??0)+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R)});
 }
}
function result(path,o){return {path:recount(path),partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};}
export async function resolveSplit(base,o,g,progress=()=>{}){
 const anchor=g.start,goal=o.targets[g.leg],next=o.targets[g.leg+1],old=g.end,head=base.path,limit=Math.min(o.maxTime,eta(base)),orig=Math.round(head[g.first].hdg),rows=[];
 const minutes=(old.time-anchor.time)/M,turns=[...new Set([1,2,3,4,5].map(i=>o.etaFirst?Math.round(minutes*i/6*60)/60:Math.round(minutes*i/6/30)*30))].filter(t=>t>0&&t<minutes);
 // Estimate the remaining leg's speed only for shortlisting diverse crossings;
 // all decisions are made from actual re-sailed finish ETA.
 const nextMark=next?head.slice(g.last+1).find(p=>p.finished):null;
 const proxySpeed=nextMark?Math.max(1,Math.round((nextMark.total-old.total)/((nextMark.time-old.time)/H))):12;
 for(const mins of turns){
  for(const off of [-5,-3,-1,0,1,3,5]){
   if(o.cancel?.())return [];
   const h=norm(orig+off),a=integrateCommand(anchor,{mode:'HDG',h},mins,o.wind,o.boat,o.land,goal,false);if(!a||a.finish)continue;
   const p={...a,total:(anchor.total??0)+a.nm};
   for(const d of [-4,-3,-2,-1,0,1,2,3,4]){
    const h2=norm(orig+d); if(h2===h)continue;
    const b=integrateCommand(p,{mode:'HDG',h:h2},(limit-p.time)/M,o.wind,o.boat,o.land,goal,false);if(!b?.finish)continue;
    rows.push({mins,h,h2,score:b.time+(next?distance(b,targetPosition(b,next))/proxySpeed*H:0),zone:Math.floor(gateFraction(b,goal)*8)});
   }
  }
  await new Promise(r=>setTimeout(r,0));
 }
 rows.sort((a,b)=>a.score-b.score);
 const selected=[],out=[],zones=new Map();
 for(const r of rows){
  if((zones.get(r.zone)??0)>=8)continue;
  selected.push(r);zones.set(r.zone,(zones.get(r.zone)??0)+1);if(selected.length>=36)break;
 }
 // Finished routes need no downstream repair; for earlier gates, re-sail
 // remaining commands from their changed crossing and reject impossible tails.
 for(const [i,r] of selected.entries()){
  if(o.cancel?.())return [];
  progress(i+1,selected.length,rows.length);
  const a=integrateCommand(anchor,{mode:'HDG',h:r.h},r.mins,o.wind,o.boat,o.land,goal,true);if(!a?.samples?.length||a.finish)continue;
  const joined=head.slice(0,g.first);append(joined,anchor,r.h,a,g.leg,goal);
  const p=joined.at(-1),b=integrateCommand(p,{mode:'HDG',h:r.h2},(limit-p.time)/M,o.wind,o.boat,o.land,goal,true);if(!b?.finish||!b.samples?.length)continue;
  append(joined,p,r.h2,b,g.leg,goal);
  const cross=joined.at(-1);
  if(next){
   const nextLeg=g.leg+1,shift=cross.time-old.time,tailOpts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(nextLeg),maxTime:limit};
   const tailSeed={path:[{...pos(cross),time:cross.time,total:0},...head.slice(g.last+1).map(x=>({...x,leg:x.leg-nextLeg,time:x.time+shift,total:x.total-old.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
   const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});if(!tail)continue;
   joined.push(...tail.path.slice(1).map(x=>({...x,leg:x.leg+nextLeg,total:x.total+cross.total})));
  }
  if(joined.at(-1).time<eta(base))out.push(result(joined,o));
 }
 return out;
}
// Once a new gate crossing wins, let the last short leg find a new topology
// instead of merely adjusting the old commands to the displaced crossing.
export async function resolveFinish(base,o){
 const last=o.targets.length-1,marks=base.path.map((p,i)=>p.finished?i:-1).filter(i=>i>0),index=last?marks[last-1]:0,a=base.path[index],end=base.path.at(-1);
 if(last<1||(!o.etaFirst&&(end.time-a.time>16*H||distance(a,end)>200))||o.cancel?.())return [];
 const q={...o,start:pos(a),departure:a.time,targets:[o.targets[last]],quality:o.etaFirst?o.quality:'fine',step:o.etaFirst?o.step:10,smart:true,race:true,collect:3,refine:false,variant:0,maxTime:Math.min(o.maxTime,eta(base)+H),onProgress:()=>{}};
 const r=await route(q);if(r.partial||o.cancel?.())return [];
 const out=[];
 for(const p of [r.path,...(r.candidates??[])].slice(0,4)){
  if(o.cancel?.())return [];
  const seed={path:p,partial:false,completedLegs:1,remaining:0,iso:[]};
  const one=await repairExecutablePlan(await stabilizeRoute(seed,q),q)??await repairExecutablePlan(seed,q);if(!one)continue;
  out.push(result(base.path.slice(0,index+1).concat(one.path.slice(1).map(x=>({...x,leg:last,total:a.total+x.total}))),o));
 }
 return out;
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(s.maxTime??Infinity,o.maxTime)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeSplitHolds(base,o,{scenarios=[],progress=()=>{},solver=resolveSplit,finishSolver=resolveFinish}={}){
 const windows=splitWindows(base,o);if(!windows.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,windows:[],tested:0,verified:0},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;old.push({s,p});}
 }
 let winner=base,changedEarlier=false;
 async function consider(rows,row,incumbent){
  for(const r of rows??[]){
   if(o.cancel?.())return;report.tested++;
   const trial={eta:r?.path?.at(-1)?.time??null};row.candidates.push(trial);
   try{
    if(!r?.path?.length||r.partial||r.path.filter(p=>p.finished).length!==o.targets.length||distance(r.path[0],o.start)>.00001||Math.abs(r.path[0].time-o.departure)>1||!r.path.slice(1).every(p=>p.mode==='TWA'?Number.isInteger(p.signed):Number.isInteger(p.hdg))){trial.status='invalid';continue;}
    trial.gainMs=eta(incumbent)-eta(r);
    if(!betterManeuver(r,winner,incumbent).accept){trial.status='not-faster-or-steering';continue;}
    const a=await auditPrintedSchedule(r,o),gate=checkGateDirections(r,o.targets);
    if(!a.checked||!gate.ok||a.marks!==o.targets.length||a.maxDriftNM>.01||(o.avoid&&!a.landChecked)){trial.status='audit-failed';continue;}
    let ok=true;for(const {s,p} of old){const t=await replay(r,o,s);if(!t||t.eta>p.eta){ok=false;break;}}
    if(!ok){trial.status='adaptive-guard';continue;}
    trial.status='verified';report.verified++;
    const {rawRoute,optimizationCandidates,searchAlternatives,...meta}=winner;
    winner={...meta,...r,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:gate,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(r)-eta(base)}};
   }catch{trial.status='failed';}
  }
 }
 for(const item of windows){
  if(o.cancel?.())return base;
  const g=splitWindows(winner,o).find(x=>x.leg===item.leg);if(!g)continue;
  const row={leg:g.leg+1,candidates:[]},incumbent=winner;report.windows.push(row);
  progress({phase:'split-holds',tested:0,total:36});
  try{const rows=await solver(winner,o,g,(tested,total,combinations)=>{row.combinations=combinations;progress({phase:'split-holds',tested,total});});await consider(rows,row,incumbent);}catch{}
  if(winner!==incumbent&&g.leg<o.targets.length-1)changedEarlier=true;
 }
 if(changedEarlier&&!o.cancel?.()){
  const row={leg:o.targets.length,finishResolve:true,candidates:[]},incumbent=winner;report.windows.push(row);
  progress({phase:'split-holds',tested:0,total:1});
  try{await consider(await finishSolver(winner,o),row,incumbent);}catch{}
 }
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';return {...winner,splitHolds:report};
}

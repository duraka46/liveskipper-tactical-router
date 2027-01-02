import {resolveGateCorridors} from './gate-corridor-window-71746.js';
import {distance,routeRisk,bearing,move,diff} from './core-71745.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
// Wind contrast, not class, duration or distance, determines whether extra
// independent cross-gate searches are useful. Every complete gate is inspected.
export function corridorWindows(base,o){
 if(o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!base?.commandAudit?.checked||base.partial||!o.targets?.length)return [];
 const marks=base.path.map((p,i)=>p.finished?i:-1).filter(i=>i>0);if(marks.length!==o.targets.length)return [];
 return marks.map((end,leg)=>{const index=leg?marks[leg-1]:0,a=base.path[index],b=base.path[end];return {leg,index,end,hours:(b.time-a.time)/H,nm:distance(a,b)};}).filter(w=>o.targets[w.leg]?.type==='gate');
}
export function windContrast(base,o,w){
 const a=base.path[w.index],b=base.path[w.end],az=bearing(a,b),width=distance(o.targets[w.leg].a,o.targets[w.leg].b);
 let tws=0,twd=0,samples=0;
 for(let i=0;i<=12;i++){
  const p=base.path[w.index+Math.round((w.end-w.index)*i/12)],c=o.wind(p.lat,p.lon,p.time);if(!c)continue;
  for(const nm of [Math.min(10,w.nm*.20+width*.2),Math.min(30,w.nm*.4+width*.3)]){
   for(const side of [-1,1]){
    const q=move(p,az+side*90,nm),z=o.wind(q.lat,q.lon,p.time);if(!z)continue;
    samples++;tws=Math.max(tws,Math.abs(z.tws-c.tws));twd=Math.max(twd,diff(z.twd,c.twd));
   }
  }
 }
 // Missing flank data cannot establish uniformity: still attempt discovery.
 return {tws,twd,samples,search:samples<24||tws>=.75||twd>=6};
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(s.maxTime??Infinity,o.maxTime)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeCorridors(base,o,{scenarios=[],progress=()=>{},solver=resolveGateCorridors,solveCorridorZones}={}){
 const windows=corridorWindows(base,o);if(!windows.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,windows:[],tested:0,verified:0},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const p=await replay(base,o,s);if(!p)return base;old.push({s,p});}
 }
 let winner=base;
 // Each new leg starts from the actual incumbent gate crossing. A winning
 // earlier branch cannot invalidate the next window's position or time.
 for(const item of windows){
  if(o.cancel?.())return base;
  const ends=winner.path.map((p,i)=>p.finished?i:-1).filter(i=>i>0),w={...item,index:item.leg?ends[item.leg-1]:0,end:ends[item.leg]};
  const contrast=windContrast(winner,o,w),row={leg:w.leg+1,nm:w.nm,hours:w.hours,contrast,candidates:[]};report.windows.push(row);
  if(!contrast.search){row.status='uniform-wind';continue;}
  progress({phase:'strategic-corridors',tested:report.windows.length,total:windows.length});
  let rows=[];try{rows=await solver(winner,o,w,solveCorridorZones);}catch{}
  const incumbent=winner;
  for(const r of rows??[]){
   if(o.cancel?.())return base;report.tested++;
   const trial={eta:r?.path?.at(-1)?.time??null};row.candidates.push(trial);
   try{
    if(!r?.path?.length||r.partial||r.path.filter(p=>p.finished).length!==o.targets.length||distance(r.path[0],o.start)>.00001||Math.abs(r.path[0].time-o.departure)>1||!r.path.slice(1).every(p=>(p.mode==='TWA'?Number.isInteger(p.signed):Number.isInteger(p.hdg)))){trial.status='invalid';continue;}
    if(r.path.filter(p=>p.finished).some((p,i)=>{const g=o.targets[i];return g.type==='gate'&&Math.min(distance(p,g.a),distance(p,g.b))<Math.min(.1,distance(g.a,g.b)*.1)-1e-8;})){trial.status='gate-clearance';continue;}
    trial.gainMs=eta(incumbent)-eta(r);
    const m=betterManeuver(r,winner,incumbent);if(!m.accept){trial.status='not-faster-or-steering';continue;}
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
 if(o.cancel?.())return base;
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,gateCorridors:report};
}

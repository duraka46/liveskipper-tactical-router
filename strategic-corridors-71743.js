import {resolveCorridors} from './strategic-window-71743.js';
import {distance,routeRisk} from './core-71740.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,eta=r=>r.path.at(-1).time;
// Conservative first rollout: long VOR65/Class40 races. Do not disturb the
// established dedicated MOD70 engine, other classes, short or locked routes.
export function corridorWindows(base,o){
 if(!['VOR65','Class40'].includes(o.boat?.name)||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.cancel?.()||!base?.commandAudit?.checked||base.partial||!o.targets?.length||eta(base)-base.path[0].time<24*H)return [];
 const marks=base.path.map((p,i)=>p.finished?i:-1).filter(i=>i>0);if(marks.length!==o.targets.length)return [];
 const legs=marks.map((end,leg)=>{const index=leg?marks[leg-1]:0,a=base.path[index],b=base.path[end];return {leg,index,end,hours:(b.time-a.time)/H,nm:distance(a,b)};}).filter(w=>w.hours>=10&&w.nm>=65&&o.targets[w.leg]?.type==='gate');
 const chosen=[legs[0],legs.at(-1),...legs.slice().sort((a,b)=>b.hours-a.hours)].filter(Boolean);
 return [...new Map(chosen.map(w=>[w.leg,w])).values()].slice(0,3).sort((a,b)=>a.leg-b.leg);
}
async function replay(r,o,s){try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(s.maxTime??Infinity,o.maxTime)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}}
export async function challengeCorridors(base,o,{scenarios=[],progress=()=>{},solver=resolveCorridors}={}){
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
  const row={leg:w.leg+1,candidates:[]};report.windows.push(row);
  progress({phase:'strategic-corridors',tested:report.windows.length,total:windows.length});
  let rows=[];try{rows=await solver(winner,o,w);}catch{}
  const incumbent=winner;
  for(const r of rows??[]){
   if(o.cancel?.())return base;report.tested++;
   const trial={eta:r?.path?.at(-1)?.time??null};row.candidates.push(trial);
   try{
    if(!r?.path?.length||r.partial||r.path.filter(p=>p.finished).length!==o.targets.length||distance(r.path[0],o.start)>.00001||Math.abs(r.path[0].time-o.departure)>1||!r.path.slice(1).every(p=>(p.mode==='TWA'?Number.isInteger(p.signed):Number.isInteger(p.hdg)))){trial.status='invalid';continue;}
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
 return {...winner,strategicCorridors:report};
}

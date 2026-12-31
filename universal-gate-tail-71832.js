// Independent bounded final-approach challenger for every non-Whale class.
// The class, reference polar, steering mode, current forecast, coastline,
// strategy, and previously audited solution remain unchanged.
import {route} from './core-coastal-71823.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {replayArchived} from './stable-history-71761.js';
import {distance,gateFraction,routeRisk} from './core-71750.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,M=60000,eta=r=>r.path.at(-1).time;
export function universalTailAnchors(path,leg){
 if(!path?.length)return [];
 const groups=displayedGroups(path).filter(g=>g.leg===leg),last=groups.at(-1);
 if(!last||!last.end.finished)return [];
 const end=last.end.time,hours=(end-groups[0].start.time)/H;
 if(hours<1.5)return [];
 const used=new Set(),out=[];
 for(const [max,fraction,variant] of [[6,.65,0],[3,.35,1]]){
  const cutoff=end-Math.min(max,hours*fraction)*H;
  const g=groups.find(g=>g.first>1&&g.start.time>=cutoff-2*M&&g.start.time<=end-15*M);
  if(!g||used.has(g.first-1))continue;
  used.add(g.first-1);out.push({index:g.first-1,variant});
 }
 return out;
}
const allowed=(r,o)=>r?.path?.length>1&&r.path.slice(1).every(p=>o.steeringMode==='twa'?p.mode==='TWA'&&Number.isInteger(p.signed):o.steeringMode==='heading'?p.mode!=='TWA':true);
async function adaptiveGuard(base,o,config){
 const scenarios=config.scenarios??[];
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const reference=makeRouteReference(base,o.targets),old=[];
 if(!reference)return null;
 for(const s of scenarios.slice(0,-1)){
  const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)};
  const r=await replayPreviousRoute(reference,q);
  if(!r?.ok)return null;old.push({q,eta:r.eta});
 }
 return async candidate=>{
  const ref=makeRouteReference(candidate,o.targets);if(!ref)return false;
  for(const a of old){const r=await replayPreviousRoute(ref,a.q);if(!r?.ok||r.eta>a.eta+1)return false;}
  return true;
 };
}
export async function challengeUniversalGateTail(base,o,config={}){
 if(o.boat?.name==='Xmas Whale'||o.cancel?.()||o.tacticalOptimizer===false||!base?.commandAudit?.checked||base.partial||!base.path?.length)return base;
 const goal=o.targets?.at(-1),leg=o.targets?.length-1;
 if(goal?.type!=='gate'||!allowed(base,o)||base.path.filter(p=>p.finished).length!==o.targets.length)return base;
 const anchors=universalTailAnchors(base.path,leg);if(!anchors.length)return base;
 if(!(await verifyFinal(base,o)).checked)return base;
 const guard=await adaptiveGuard(base,o,config);if(!guard)return base;
 const report={status:'retained',baselineEta:eta(base),selectedEta:eta(base),savedMs:0,trials:[]},search=config.searchUniversalTail??route,verify=verifyFinal;
 let best=base;
 const priorMarks=base.path.filter(p=>p.finished);
 const clearance=(p,g)=>{const f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b);};
 const margins=o.targets.map((g,i)=>g.type==='gate'?Math.max(Math.min(.01,distance(g.a,g.b)*.05),Math.min(.10,distance(g.a,g.b)*.05,Math.max(0,clearance(priorMarks[i],g)))):0);
 const safeMarks=r=>{const marks=r.path.filter(p=>p.finished);return marks.length===o.targets.length&&o.targets.every((g,i)=>g.type!=='gate'||clearance(marks[i],g)>=margins[i]-1e-7);};
 for(const {index,variant} of anchors){
  if(o.cancel?.())return base;
  const p=base.path[index],deadline=Math.min(o.maxTime,eta(best));if(p.time>=deadline-15*M)continue;
  const trial={start:p.time,variant};report.trials.push(trial);
  const emit=q=>config.progress?.({...q,phase:'universal-gate-tail',tested:report.trials.length,total:anchors.length});
  emit({});
  try{
   const r=await search({...o,start:{lat:p.lat,lon:p.lon},departure:p.time,targets:[goal],markSettings:o.markSettings?.slice(leg),maxTime:deadline,step:Math.min(10,Math.max(5,o.step??5)),quality:'standard',variant,refine:false,collect:1,race:false,smart:o.steeringMode==='auto',recordIso:false,onProgress:emit});
   if(!r?.path?.length||r.partial||!r.path.at(-1).finished||eta(r)>=eta(best)-1){trial.status='not-faster';continue;}
   const path=base.path.slice(0,index+1).concat(r.path.slice(1).map(x=>({...x,leg,total:(p.total??0)+(x.total??0)})));
   let candidate={...base,path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
   let a=await verify(candidate,o);
   if(!a.checked){
    const replay=await replayArchived(candidate,{...o,maxTime:deadline},false);
    if(!replay){trial.status='replay-rejected';continue;}
    candidate={...candidate,...replay};a=await verify(candidate,o);
   }
   if(!a.checked||!allowed(candidate,o)||candidate.partial||eta(candidate)>=eta(best)-1||!safeMarks(candidate)||!await guard(candidate)){trial.status='audit-rejected';continue;}
   if(o.cancel?.())return base;
   best={...candidate,risk:routeRisk(candidate.path,o.wind,o.boat),gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true,deltaMs:eta(candidate)-eta(base)}};
   trial.status='adopted';trial.eta=eta(best);report.selectedEta=eta(best);report.savedMs=eta(base)-eta(best);
  }catch(e){if(o.cancel?.())return base;trial.status='retained-error';trial.reason=String(e?.message??e);}
 }
 if(o.cancel?.())return base;
 report.status=best===base?'retained':'adopted';
 return {...best,universalGateTail:report};
}

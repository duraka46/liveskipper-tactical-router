// Challenge individual gate-to-gate corridors without abandoning the verified
// prefix or copying another boat's ETA. Replay and repair every command from
// the incumbent's actual crossing; final acceptance is an independent audit.
import {archivedSeeds,replayArchived} from './stable-history-71761.js';
import {displayedGroups,repairExecutablePlan} from './commands-71750-rank71754.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {distance,gateFraction,routeRisk} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const eta=r=>r.path.at(-1).time,M=60000;
const sig=(p,leg)=>displayedGroups(p).filter(g=>g.leg===leg).map(g=>g.key+':'+Math.round((g.end.time-g.start.time)/1000)).join('|');
const lock=(p,leg)=>Math.max(0,...displayedGroups(p).filter(g=>g.leg===leg&&g.mode==='TWA').map(g=>(g.end.time-g.start.time)/M));
const marks=r=>r.path.map((x,i)=>x.finished?i:-1).filter(i=>i>0);
export async function challengeGateLegGrafts(base,q,config={}){
 if(!base?.commandAudit?.checked||base.partial||q.steeringMode!=='auto'||q.tacticalOptimizer===false||q.cancel?.()||!q.targets?.length||q.targets.length<2||q.targets.some(g=>g.type!=='gate')||q.avoid&&!q.land||(eta(base)-base.path[0].time)<3*3600000)return base;
 const begun=performance.now(),N=q.targets.length,margins=gateMarginRequirements(base,q),bc=marks(base);
 if(bc.length!==N)return base;
 const report={status:'retained',baselineEta:eta(base),selectedEta:eta(base),savedMs:0,records:0,trials:[],verified:0,elapsedMs:0};
 let best=base,queries=[],seen=new Set();
 const consider=(r,source)=>{
  if(!r?.path?.length||r.partial||marks(r).length!==N)return;
  for(let leg=1;leg<N;leg++){
   const minutes=lock(r.path,leg),current=lock(base.path,leg);
   if(minutes<90||minutes<current-30||sig(r.path,leg)===sig(base.path,leg))continue;
   const k=leg+':'+sig(r.path,leg);if(seen.has(k))continue;seen.add(k);
   const p=r.path,c=marks(r),a=p[c[leg-1]],b=p[c[leg]],ownA=base.path[bc[leg-1]],ownB=base.path[bc[leg]];
   const shift=(b.time-a.time)-(ownB.time-ownA.time);
   queries.push({r,leg,minutes,shift,source});
  }
 };
 for(const [i,r] of [...(config.searchSeeds??[]),...(config.alternatives??[])].slice(0,8).entries())try{
  if(r.path?.length&&r.path[0].time===base.path[0].time&&distance(r.path[0],base.path[0])<.00001)consider(r,'search-'+i);
 }catch{}
 const records=[...(config.peerRouteHistory??[]),...(config.routeHistory??[])].slice(0,10);
 for(const [i,record] of records.entries())try{
  const a=archivedSeeds(record,q);if(a.length){report.records++;consider(a[0].seed,'archive-'+i);}
 }catch{}
 // Large, independently generated locked holds first, then fastest leg. A
 // modestly slower transit may still lead to an earlier overall arrival.
 queries.sort((a,b)=>a.shift-b.shift||b.minutes-a.minutes||a.leg-b.leg||a.source.localeCompare(b.source));
 const chosen=queries.slice(0,3);
 async function offer(candidate,label,leg){
  if(q.cancel?.()||!candidate?.path?.length||eta(candidate)>=eta(best)-1)return false;
  const c=candidate.path.filter(p=>p.finished);
  if(c.length!==N||c.some((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b)+1e-8<margins[i];}))return false;
  const a=await verifyFinal(candidate,q);if(!a.checked)return false;
  report.verified++;
  best={...base,...candidate,iso:[],risk:routeRisk(candidate.path,q.wind,q.boat),gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true,deltaMs:eta(candidate)-eta(base)}};
  delete best.precision;delete best.stability;return true;
 }
 for(const [i,x] of chosen.entries()){
  if(q.cancel?.())return base;
  config.progress?.({phase:'peer-curve-history',stage:'leg-graft',tested:i+1,total:chosen.length});
  const rc=marks(x.r),leg=x.leg,pre=base.path.slice(0,bc[leg-1]+1),cross=pre.at(-1),subQ={...q,start:{lat:cross.lat,lon:cross.lon},departure:cross.time,targets:q.targets.slice(leg),etaFirst:true};
  // Keep the entire prior route through this gate. Use the challenger for
  // exactly one leg and the incumbent for the rest, then recompute physics.
  let subPath=[{lat:cross.lat,lon:cross.lon,time:cross.time,total:0}];
  for(let j=leg;j<N;j++){
   const route=j===leg?x.r:base,c=j===leg?rc:bc,a=route.path[c[j-1]],b=subPath.at(-1),dt=b.time-a.time,ds=b.total-a.total;
   subPath.push(...route.path.slice(c[j-1]+1,c[j]+1).map(n=>({...n,time:n.time+dt,total:n.total+ds,leg:j-leg})));
  }
  const sub={path:subPath,partial:false,completedLegs:N-leg,remaining:0,iso:[]};
  const trial={source:x.source,leg:leg+1,lockedMinutes:x.minutes,attempts:[]};report.trials.push(trial);
  for(const [method,run] of [['clock',()=>replayArchived(sub,subQ,true)],['duration',()=>replayArchived(sub,subQ,false)],['repair',()=>repairExecutablePlan(sub,subQ)],['wide',()=>repairExecutablePlan(sub,subQ,{wide:true})]]){
   if(q.cancel?.())return base;
   try{
    const r=await run();if(!r?.path?.length){trial.attempts.push({method,valid:false});continue;}
    const candidate={path:[...pre,...r.path.slice(1).map(n=>({...n,total:n.total+cross.total,leg:n.leg+leg}))],partial:false,completedLegs:N,remaining:0,iso:[]};
    const adopted=await offer(candidate,method,leg);trial.attempts.push({method,eta:eta(candidate),adopted});
   }catch{trial.attempts.push({method,valid:false});}
  }
 }
 if(q.cancel?.())return base;
 if(best!==base&&(config.scenarios?.length??0)>1){
  const ref=makeRouteReference(best,q.targets);report.scenarios=[];
  for(const s of config.scenarios.slice(0,-1)){try{const r=ref&&await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)});report.scenarios.push({id:s.id,ok:!!r?.ok,eta:r?.ok?r.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}
  report.scenarios.push({id:config.scenarios.at(-1)?.id??'Aktualni GFS',ok:true,eta:eta(best)});
 }
 report.selectedEta=eta(best);report.savedMs=eta(base)-eta(best);report.status=best===base?'retained':'adopted';report.elapsedMs=Math.round(performance.now()-begun);
 return q.cancel?.()?base:{...best,gateLegGrafts:report};
}

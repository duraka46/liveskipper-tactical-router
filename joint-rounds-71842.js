import {startIndependent} from './independent-work-71842.js';
// Deterministic iterated search: the incumbent is the input of the next pass.
// Each pass still uses the same complete physical replay and command audit.
// No wall-clock cutoff or changes to the old route engine.
import {challengeJointManeuvers,jointEligible} from './joint-maneuvers-71777.js';
import {challengeJointManeuvers as legacyChallenge} from './joint-legacy-71777.js';
import {distance,gateFraction,diff} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {archivedSeeds,replayArchived} from './stable-history-71761.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const eta=r=>r.path.at(-1).time;
export function gateMarginRequirements(base,q){
 const crossings=base.path.filter(p=>p.finished);
 return q.targets.map((g,i)=>{
  const w=distance(g.a,g.b),f=gateFraction(crossings[i],g),prior=Math.min(f,1-f)*w;
  // Protect existing close passages and reject new sub-resolution grazes.
  // Never require more than 5% of narrow gates; no constraint on the old
  // incumbent itself. All previously accepted routes remain available.
  return Math.max(Math.min(.01,w*.05),Math.min(.10,w*.05,Math.max(0,prior)));
 });
}
export async function searchBranch(base,q,config={}){
 if(!jointEligible(base,q))return base;
 const begun=performance.now(),hours=(eta(base)-base.path[0].time)/3600000;
 const maxRounds=config.maxRounds??(hours>=24?6:hours>=12?4:hours>=2?3:2);
 const minimumGateMargins=config.minimumGateMargins??gateMarginRequirements(base,q),rounds=[];
 let incumbent=base,stale=0,seedOffset=0,trials=0,valid=0,verified=0,budget=0;
 for(let i=0;i<maxRounds;i++){
  if(q.cancel?.())return base;
  config.progress?.({phase:'joint-rounds',round:i+1,total:maxRounds,stage:'start',branch:config.branch??1});
  let result;
  try{
   const passConfig={...config,scenarios:[],minimumGateMargins,seedOffset,progress:p=>config.progress?.({...p,round:i+1,rounds:maxRounds,branch:config.branch??1})};
   // A second independent trajectory also uses the original deterministic
   // search order when suitable. This avoids converging both branches
   // onto one local optimum after tiny numerical improvements.
   if(config.branch===2&&seedOffset===0&&!['heading','hdg','twa'].includes(q.steeringMode)){
    result=await legacyChallenge(incumbent,q,passConfig);
    if(!(eta(result)<eta(incumbent)-1&&result.commandAudit?.checked&&result.jointManeuvers?.gates?.every((g,j)=>g.marginNM+1e-8>=minimumGateMargins[j]))){
     const legacyReport=result.jointManeuvers;
     result=await challengeJointManeuvers(incumbent,q,passConfig);
     if(legacyReport&&result.jointManeuvers&&result!==incumbent){const a=result.jointManeuvers;result={...result,jointManeuvers:{...a,trials:(a.trials??0)+(legacyReport.trials??0),valid:(a.valid??0)+(legacyReport.valid??0),verified:(a.verified??0)+(legacyReport.verified??0),plannedJointTrials:(a.plannedJointTrials??0)+(legacyReport.plannedJointTrials??0),elapsedMs:(a.elapsedMs??0)+(legacyReport.elapsedMs??0)}};}
    }
   }else result=await challengeJointManeuvers(incumbent,q,passConfig);
  }
  catch(e){rounds.push({round:i+1,status:'retained-error',reason:String(e?.message??e)});break;}
  if(q.cancel?.())return base;
  const r=result.jointManeuvers;
  if(!r||result===incumbent)break;
  const gain=eta(incumbent)-eta(result);
  trials+=r.trials??0;valid+=r.valid??0;verified+=r.verified??0;budget+=r.plannedJointTrials??0;
  let accepted=false;
  // Even the challenger cannot replace a prior route unless we independently
  // confirm every gate, exact start, land and full actual command sequence.
  if(gain>1&&result.commandAudit?.checked&&!result.partial&&r.gates?.every((g,j)=>g.marginNM+1e-8>=minimumGateMargins[j])){
   const audit=await verifyFinal(result,q);
   if(audit.checked){incumbent={...result,commandAudit:{...result.commandAudit,...audit,adopted:true,scheduleVerified:true,deltaMs:eta(result)-eta(base)}};accepted=true;}
  }
  rounds.push({round:i+1,branch:config.branch??1,seedOffset,status:accepted?'adopted':'retained',savedMs:accepted?gain:0,eta:eta(incumbent),trials:r.trials,valid:r.valid,elapsedMs:r.elapsedMs,integralCache:r.integralCache});
  if(accepted&&gain>=1000){stale=0;seedOffset=0;}
  else{stale++;seedOffset=(i+1)*104729;}
  // Small courses get at most one retry after a plateau. Never stop a long
  // voyage simply because the first pass found a local optimum.
  if(stale>=2||hours<12&&stale>=1&&i>=1)break;
 }
 if(q.cancel?.())return base;
 const report={status:incumbent===base?'retained':'adopted',baselineEta:eta(base),selectedEta:eta(incumbent),savedMs:eta(base)-eta(incumbent),plannedJointTrials:budget,trials,valid,verified,elapsedMs:Math.round(performance.now()-begun),rounds,minimumGateMargins,maxRounds,gates:incumbent.path.filter(p=>p.finished).map((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return {time:p.time,lat:p.lat,lon:p.lon,marginNM:Math.min(f,1-f)*distance(g.a,g.b)};})};
 if(incumbent!==base&&(config.scenarios?.length??0)>1){const ref=makeRouteReference(incumbent,q.targets);report.scenarios=[];for(const s of config.scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)}):null;report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}}
 return q.cancel?.()?base:{...incumbent,jointManeuvers:report};
}

const signature=r=>displayedGroups(r.path).map(g=>g.key+':'+Math.round(g.end.time)).join('|');
function diversity(a,b,q){
 const ap=a.path,bp=b.path,ag=displayedGroups(ap),bg=displayedGroups(bp);
 let n=diff(ap[1].actualHdg??ap[1].hdg,bp[1].actualHdg??bp[1].hdg),j=1;
 // Compare actual course distributions across the trip, not simply ETA.
 for(let i=1;i<ap.length;i+=Math.max(1,Math.floor(ap.length/24))){
  while(j+1<bp.length&&bp[j].time<ap[i].time)j++;
  n+=diff(ap[i].actualHdg??ap[i].hdg,bp[j].actualHdg??bp[j].hdg)/8;
 }
 return n+Math.abs(ag.length-bg.length)*2;
}
async function independentSeed(base,q,config){
 const seen=new Set([signature(base)]),candidates=[];
 async function add(r){
  if(q.cancel?.()||!r?.path?.length||r.partial||r.path.length<2||Math.abs(r.path[0].time-q.departure)>1||distance(r.path[0],q.start)>.00001)return;
  const k=signature(r);if(seen.has(k))return;seen.add(k);
  const a=await verifyFinal(r,q);if(!a.checked)return;
  const candidate={...r,commandAudit:{...r.commandAudit,...a,scheduleVerified:true},gateAudit:a.gateAudit};
  if(!jointEligible(candidate,q))return;
  candidates.push({candidate,score:diversity(base,candidate,q)});
 }
 for(const r of config.searchSeeds??[])await add(r);
 for(const r of config.alternatives??[])await add(r);
 for(const record of [...(config.routeHistory??[]),...(config.alertHistory??[])]){
  if(q.cancel?.())return null;
  try{for(const {seed} of archivedSeeds(record,q)){const r=await replayArchived(seed,q,true);await add(r);}}catch{}
 }
 candidates.sort((a,b)=>b.score-a.score||eta(a.candidate)-eta(b.candidate));
 // Another geometry, not a numerically identical repeat.
 return candidates.find(x=>x.score>=1)?.candidate??null;
}
export async function iterateJointSearch(base,q,config={}){
 if(!jointEligible(base,q))return base;
 const begun=performance.now(),hours=(eta(base)-base.path[0].time)/3600000;
 const alternative=hours>=12?await independentSeed(base,q,config):null;
 if(q.cancel?.())return base;
 const margins=gateMarginRequirements(base,q);
 const secondConfig={...config,scenarios:[],minimumGateMargins:margins,maxRounds:hours>=24?4:3,branch:2};
 const remote=alternative?startIndependent(config.solveIndependent,'joint-branch',alternative,q,secondConfig):null;
 const first=await searchBranch(base,q,{...config,scenarios:[],minimumGateMargins:margins,maxRounds:alternative?(hours>=24?4:3):undefined,branch:1});
 let second=null,winner=first,parallel=false;
 if(alternative&&!q.cancel?.()){
  const remoteResult=await remote;parallel=!!remoteResult;
  second=remoteResult??await searchBranch(alternative,q,secondConfig);
  const gateOK=second.path.filter(p=>p.finished).every((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b)+1e-8>=margins[i];});
  if(eta(second)<eta(winner)-1&&gateOK&&(await verifyFinal(second,q)).checked)winner=second;
 }
 if(q.cancel?.())return base;
 const reports=[first?.jointManeuvers,second?.jointManeuvers].filter(Boolean);
 const report={status:eta(winner)<eta(base)-1?'adopted':'retained',baselineEta:eta(base),selectedEta:eta(winner),savedMs:eta(base)-eta(winner),trials:reports.reduce((n,r)=>n+(r.trials??0),0),valid:reports.reduce((n,r)=>n+(r.valid??0),0),verified:reports.reduce((n,r)=>n+(r.verified??0),0),plannedJointTrials:reports.reduce((n,r)=>n+(r.plannedJointTrials??0),0),elapsedMs:Math.round(performance.now()-begun),rounds:reports.flatMap(r=>r.rounds??[]),parallel,minimumGateMargins:margins,maxRounds:reports.reduce((n,r)=>n+(r.maxRounds??0),0),branches:reports.map((r,i)=>({branch:i+1,baselineEta:r.baselineEta,selectedEta:r.selectedEta,savedMs:r.savedMs})),gates:winner.path.filter(p=>p.finished).map((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return {time:p.time,lat:p.lat,lon:p.lon,marginNM:Math.min(f,1-f)*distance(g.a,g.b)};})};
 if(winner.path!==base.path&&(config.scenarios?.length??0)>1){const ref=makeRouteReference(winner,q.targets);report.scenarios=[];for(const s of config.scenarios.slice(0,-1)){try{const p=ref?await replayPreviousRoute(ref,{...q,wind:s.wind,maxTime:Math.min(q.maxTime,s.maxTime??Infinity)}):null;report.scenarios.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{report.scenarios.push({id:s.id,ok:false});}}}
 if(report.status==='adopted')return {...winner,commandAudit:{...winner.commandAudit,adopted:true,deltaMs:eta(winner)-eta(base)},jointManeuvers:report};
 return {...base,jointManeuvers:report};
}

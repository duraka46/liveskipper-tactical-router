import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71796.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {polishWhaleLocked} from './whale-lock-polish-71797.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {archivedSeeds,protectBestHistory} from './stable-history-71761.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const eta=r=>r?.path?.at(-1)?.time??Infinity;
const key=r=>displayedGroups(r.path).map(g=>g.key+':'+g.end.time).join('|');
// Optimize the original verified plan as well as the winner of the older
// search. An earlier turn-polish winner can occupy a different local basin
// after TWA consolidation. Neither independently verified result is lost.
export async function selectWhaleLocked(incumbent,seed,opts,config={}){
 if(!whaleGateMode(opts)||opts.cancel?.()||opts.steeringMode==='heading'||!opts.wind||opts.avoid&&!opts.land||incumbent?.partial||!incumbent?.path?.at(-1)?.finished||eta(incumbent)-incumbent.path[0].time<8*3600000)return incumbent;
 const baseline=eta(incumbent),seen=new Set();let winner=incumbent;
 async function tryCandidate(r,source){
  if(opts.cancel?.()||r?.partial||!r?.path?.at(-1)?.finished)return;
  const id=key(r);if(seen.has(id))return;seen.add(id);
  const a=await polishWhaleLocked(r,opts,config);
  if(a.whaleLockedPolish?.status==='adopted'&&a.commandAudit?.checked&&!a.partial&&eta(a)<eta(winner)-1){
   winner={...incumbent,...a,whaleNextGate:incumbent.whaleNextGate,whaleLockedPolish:{...a.whaleLockedPolish,source,sourceBaselineEta:a.whaleLockedPolish.baselineEta,sourceSavedMs:a.whaleLockedPolish.savedMs,baselineEta:baseline,savedMs:baseline-eta(a)}};
  }else if(source==='incumbent'&&a.whaleLockedPolish&&winner===incumbent)winner=a;
 }
 await tryCandidate(incumbent,'incumbent');
 // The unrefined input only competes after its full independent audit.
 if(seed?.path?.length>1&&!seed.partial){try{if((await verifyFinal(seed,opts)).checked)await tryCandidate(seed,'original');}catch{}}
 // A retained, compatible previous plan may be the user's actual accepted
 // route, while the initial engine seed is a different heuristic geometry.
 // Reconstruct it with current position/forecast; never compare cached ETA.
 const record=(config.routeHistory??[]).find(r=>{try{return archivedSeeds(r,opts).length>0;}catch{return false;}});
 if(record&&!opts.cancel?.()){
  try{
   const r=await protectBestHistory({path:[{...opts.start,time:opts.departure,total:0}],partial:true,completedLegs:0},opts,{routeHistory:[record],progress:config.progress??(()=>{})});
   if(r.commandAudit?.checked&&!r.partial)await tryCandidate(r,'history');
  }catch{}
 }
 return opts.cancel?.()?incumbent:winner;
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 const r=await previousFinalize(seed,opts,config);
 return whaleGateMode(opts)?selectWhaleLocked(r,seed,opts,config):r;
}
export async function improveVerifiedPlan(seed,opts,config={}){
 const r=await previousImprove(seed,opts,config);
 return whaleGateMode(opts)?selectWhaleLocked(r,seed,opts,config):r;
}

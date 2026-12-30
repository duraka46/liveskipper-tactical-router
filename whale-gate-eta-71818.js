// Next-gate-only policy: actual audited gate ETA, no forecasts of the
// subsequent leg or distance-to-finish proxy. Keep the existing safety
// policy and directional Galapagos gate. The optional sector search can
// only improve the gate ETA (or rescue an unsafe crossing).
import {distance,gatePoint,gateFraction,routeRisk} from './core-71750.js';
import {searchLeg} from './whale-gate-71810.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {repairExecutablePlan,displayedGroups} from './commands-71750-rank71804.js';
import {collectRoutes} from './route-candidates-71750.js';
import {challengeWhaleApproach,gateClearance,gateMargin} from './whale-approach-71812.js';
import {northGate,northQuality,selectNorthGate,galapagosSide} from './whale-north-gate-71813.js';
import {polishWhaleLockRuns} from './whale-lock-runs-71818.js';
import {polishEarlyWhaleTurns} from './whale-early-turn-71817.js';
import {polishNorthGateManeuvers} from './whale-gate-maneuvers-71816.js';
import {searchNorthOceanCorridors} from './whale-corridors-71815.js';
import {archivedSeeds,replayArchived} from './stable-history-71761.js';
const H=3600000,end=r=>r.path.at(-1),complete=r=>r?.path?.length>1&&!r.partial&&!!end(r).finished;
const line=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&o.targets[0].type==='gate'&&(!o.targets[0].approachSide||northGate(o))&&o.markSettings?.[0]?.passMode==='line'&&(!!o.whaleFollow?.target||northGate(o));
export const gatePositionActive=o=>line(o)&&o.whaleNextGate===true;
const prefixProfile={id:'gate-eta',step:8,bin:.075,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:130};
const fraction=(r,o)=>gateFraction(end(r),o.targets[0]);
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
function safe(r,o){if(!complete(r))return false;if(northGate(o))return northQuality(r,o.targets[0]).valid;return gateMargin(r,o)>=gateClearance(o);}
export async function selectWhaleGatePosition(base,o,{alternatives=[],previousRecord=null,search=searchLeg,progress=()=>{}}={}){
 if(!gatePositionActive(o)||!complete(base)||o.cancel?.()||!o.wind||o.avoid&&!o.land)return base;
 const north=northGate(o);
 if(north)o={...o,targets:[{...o.targets[0],approachSide:galapagosSide(o.targets[0])}]};
 if(!north&&!(await verifyFinal(base,o)).checked)return base;
 const raw=base,approach=north?await selectNorthGate(base,o,{progress,alternatives}):await challengeWhaleApproach(base,o,{progress,search});
 if(o.cancel?.())return raw;
 base=approach.route;alternatives=[...alternatives,...approach.candidates];
 const begun=Date.now(),g=o.targets[0],gateEta=end(base).time,width=distance(g.a,g.b);
 const report={status:'retained',objective:'next-gate-eta',baselineEta:gateEta,selectedEta:gateEta,baselineFraction:fraction(base,o),selectedFraction:fraction(base,o),baselineMarginNM:gateMargin(base,o),selectedMarginNM:gateMargin(base,o),trials:[]};
 let best=base;
 const seen=new Set([end(base).time+':'+fraction(base,o).toFixed(7)]);
 async function consider(candidate,id,repair=false,simplify=false){
  if(o.cancel?.()||!complete(candidate))return;
  const improvesApproach=north&&northQuality(candidate,g).normal&&!northQuality(best,g).normal;
  const equalSimpler=simplify&&end(candidate).time<=end(best).time&&displayedGroups(candidate.path).length<displayedGroups(best.path).length;
  if(!improvesApproach&&!equalSimpler&&safe(best,o)&&end(candidate).time>=end(best).time-1)return;
  let a=await verifyFinal(candidate,o);
  if(!a.checked&&repair){try{candidate=await repairExecutablePlan(candidate,{...o,etaFirst:true})??candidate;a=await verifyFinal(candidate,o);}catch{}}
  if(!a.checked){report.trials.push({id,checked:false,reason:a.reason});return;}
  const f=fraction(candidate,o),k=end(candidate).time+':'+f.toFixed(7);
  if(seen.has(k)&&!equalSimpler||f<0||f>1||!safe(candidate,o))return;seen.add(k);
  if(north&&northQuality(best,g).normal&&!northQuality(candidate,g).normal)return;
  const better=improvesApproach||equalSimpler||!safe(best,o)||end(candidate).time<end(best).time-1;
  report.trials.push({id,checked:true,eta:end(candidate).time,fraction:f,marginNM:gateMargin(candidate,o),better});
  if(better)best={...candidate,gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true},risk:routeRisk(candidate.path,o.wind,o.boat)};
 }
 if(previousRecord)for(const {kind,seed} of archivedSeeds(previousRecord,o)){try{const r=await replayArchived(seed,o,true);if(r)await consider(r,'previous-'+kind);}catch{}}
 const sectors=new Set();
 for(const r of collectRoutes(...alternatives).filter(complete).sort((a,b)=>end(a).time-end(b).time)){
  const s=Math.floor(fraction(r,o)*8);if(sectors.has(s)||sectors.size>=4)continue;sectors.add(s);await consider(r,'independent-'+s);
 }
 // Long ocean alternatives must re-open from the live start, not from
 // the incumbent's final hours. They stay subject to the same full audit
 // and actual ETA ranking; no fixed route, no post-gate positioning.
 if(north&&!o.cancel?.()){
  const ocean=await searchNorthOceanCorridors(base,o,{progress});
  report.oceanCorridors=ocean.trials;
  for(const [i,r] of ocean.candidates.entries())await consider(r,'ocean-'+i);
 }
 // Short sector alternatives now compete only on the actual arrival time.
 // Cut work at the incumbent ETA: no post-gate integration or scoring.
 const inset=Math.min(.08,Math.max(.025,.25/width)),ranges=[[inset,.25],[.25,.5],[.5,.75],[.75,1-inset]];
 const hours=width>=50?[6,12,24]:width>=12?[6,12]:[6],tried=new Set();
 if(width>=.2)for(const h of hours){
  const k=base.path.findIndex(p=>p.time>=gateEta-h*H);if(k<0||tried.has(k))continue;tried.add(k);
  const prefix=base.path.slice(0,k+1),from=prefix.at(-1);if(from.finished)continue;
  for(const [i,[lo,hi]] of ranges.entries()){
   if(o.cancel?.())return raw;
   progress({phase:'whale-gate-eta',window:h,sector:i+1,sectors:4});
   const sub={...g,a:gatePoint(g,lo),b:gatePoint(g,hi)};
   try{
    const z=await search(from,sub,{...o,maxTime:Math.min(o.maxTime,end(best).time+(safe(best,o)?0:4*H))},0,prefixProfile,progress);
    if(z?.reached)await consider(pack([...prefix,...z.path.slice(1)],o),'gate-'+h+'h-'+(i+1),true);
   }catch(e){report.trials.push({id:'gate-'+h+'h-'+(i+1),checked:false,reason:String(e?.message??e)});}
  }
 }
 if(north&&!o.cancel?.()){
  try{const p=await polishNorthGateManeuvers(best,o,{progress});report.maneuvers=p.report;if(p.route!==best)await consider(p.route,'long-twa-finish');}
  catch(e){report.maneuvers={status:'failed',reason:String(e?.message??e)};}
 }
 if(north&&!o.cancel?.()){
  try{const p=await polishEarlyWhaleTurns(best,o,{progress});report.earlyTurns=p.report;if(p.route!==best)await consider(p.route,'early-turn-rejoin');}
  catch(e){report.earlyTurns={status:'failed',reason:String(e?.message??e)};}
 }
 if(north&&!o.cancel?.()){
  try{const p=await polishWhaleLockRuns(best,o,{progress});report.lockRuns=p.report;if(p.route!==best)await consider(p.route,'locked-twa-consolidation',false,true);}
  catch(e){report.lockRuns={status:'failed',reason:String(e?.message??e)};}
 }
 if(o.cancel?.())return raw;
 report.status=best===base?'retained':'adopted';report.selectedEta=end(best).time;report.selectedFraction=fraction(best,o);report.selectedMarginNM=gateMargin(best,o);report.savedMs=gateEta-end(best).time;report.elapsedMs=Date.now()-begun;
 const result={...best,whaleNextGate:best.whaleNextGate??raw.whaleNextGate??{status:'verified'},...(approach.report?{whaleApproach:{...approach.report,finalEta:end(best).time,finalMarginNM:gateMargin(best,o),finalSafe:safe(best,o)}}:{}),whaleGateETA:report};
 delete result.whaleGatePosition;return result;
}
export async function compareGatePositionAlert(oldRoute,newRoute,o){
 if(!gatePositionActive(o)||!complete(oldRoute)||!complete(newRoute))return null;
 if(northGate(o)&&(!northQuality(newRoute,o.targets[0]).valid||northQuality(oldRoute,o.targets[0]).normal&&!northQuality(newRoute,o.targets[0]).normal))return false;
 if(safe(oldRoute,o)&&!safe(newRoute,o))return false;
 return true;
}

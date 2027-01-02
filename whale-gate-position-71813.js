// Short, physically verified look-ahead for Xmas Whale line gates only.
// Keep the pure gate ETA as the reference; evaluate different parts of the
// actual line and compare everyone at THE SAME forecast timestamps.
import {distance,targetPosition,gatePoint,gateFraction,positionAt,routeRisk} from './core-71750.js';
import {searchLeg} from './whale-gate-71810.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {repairExecutablePlan} from './commands-71750-rank71804.js';
import {collectRoutes} from './route-candidates-71750.js';
import {challengeWhaleApproach,gateClearance,gateMargin} from './whale-approach-71812.js';
import {northGate,northQuality,selectNorthGate,galapagosSide} from './whale-north-gate-71813.js';
import {exitGate} from './whale-unified-71811.js';
import {archivedSeeds,replayArchived} from './stable-history-71761.js';
const H=3600000, end=r=>r.path.at(-1);
const complete=r=>r?.path?.length>1&&!r.partial&&!!end(r).finished;
const line=(o)=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&o.targets[0].type==='gate'&&(!o.targets[0].approachSide||northGate(o))&&o.markSettings?.[0]?.passMode==='line'&&(!!o.whaleFollow?.target||northGate(o));
export const gatePositionActive=o=>line(o)&&o.whaleNextGate===true;
const prefixProfile={id:'gate-position',step:8,bin:.075,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:130};
const tailProfile={id:'gate-position-tail',step:15,bin:.075,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:180};
const fraction=(r,o)=>gateFraction(end(r),o.targets[0]);
const margin=(r,o)=>Math.min(distance(end(r),o.targets[0].a),distance(end(r),o.targets[0].b));
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
function followingOptions(o,maxTime){
 return {...o,targets:[o.targets[0],o.whaleFollow.target],markSettings:[o.markSettings[0],o.whaleFollow.setting??{}],maxTime,whaleNextGate:false};
}
// A genuine touch is enough only for an ordinary line gate on this boat.
// No movement forced along the incoming heading after the valid intersection.
export async function gateTailAt(r,o,deadline,midpoint,{search=searchLeg,progress=()=>{}}={}){
 if(!gatePositionActive(o)||!o.whaleFollow?.target||o.cancel?.()||!complete(r)||end(r).time>=midpoint||deadline>o.maxTime+1)return null;
 const q=followingOptions(o,deadline),goal=q.targets[1],a=await verifyFinal(r,o);
 if(!a.checked)return null;
 const prefix=northGate(o)?exitGate(r.path,q.targets[0],goal,q,1):r.path;
 if(!prefix)return null;
 let winner=null;
 // Retry only when the original tail fails command replay; the actual
 // integration and strict audit remain unchanged.
 for(const profile of [tailProfile,{...tailProfile,id:'gate-position-tail-fine',step:10,bin:.05,cap:220},{...tailProfile,id:'gate-position-tail-coarse',step:20,bin:.1}]){
  if(o.cancel?.())return null;
  const z=await search(prefix.at(-1),goal,q,1,profile,progress);
  if(!z?.path?.length)continue;
  const p=z.path.at(-1),joined={...r,path:[...prefix,...z.path.slice(1)],partial:!z.reached,completedLegs:z.reached?2:1,remaining:z.reached?0:distance(p,targetPosition(p,goal)),iso:[],horizon:deadline,stopReason:z.reached?undefined:'horizon'};
  if(!z.reached&&Math.abs(p.time-deadline)>1000)continue;
  const v=await verifyFinal(joined,q);if(!v.checked)continue;
  const at=t=>p.time<=t&&z.reached?0:((x)=>x?distance(x,targetPosition(x,goal)):null)(positionAt(joined.path,t));
  const early=at(midpoint),late=at(deadline);
  if(!Number.isFinite(early)||!Number.isFinite(late))continue;
  const row={early,late,arrival:z.reached?p.time:null,deadline,midpoint,finishPosition:{lat:p.lat,lon:p.lon},checked:true};
  if(!winner||betterGatePosition(row,winner))winner=row;
  if(profile===tailProfile)return winner;
 }
 return winner;
}
export function betterGatePosition(a,b){
 if(!a?.checked||!b?.checked||a.deadline!==b.deadline||a.midpoint!==b.midpoint)return false;
 if(a.arrival!=null||b.arrival!=null)return a.arrival!=null&&(b.arrival==null||a.arrival<b.arrival-1000);
 // No fictional finish ETA. Require improved position at the end of the
 // shared window and no material sacrifice at its intermediate checkpoint.
 return a.late<b.late-.25&&a.early<=b.early+.25;
}
export async function selectWhaleGatePosition(base,o,{alternatives=[],previousRecord=null,search=searchLeg,progress=()=>{}}={}){
 if(!gatePositionActive(o)||!complete(base)||o.cancel?.()||!o.wind||o.avoid&&!o.land)return base;
 const north=northGate(o);
 if(north)o={...o,targets:[{...o.targets[0],approachSide:galapagosSide(o.targets[0])}]};
 if(!north&&!(await verifyFinal(base,o)).checked)return base;
 const raw=base,approach=north?await selectNorthGate(base,o,{progress,alternatives}):await challengeWhaleApproach(base,o,{progress,search});
 if(o.cancel?.())return raw;
 base=approach.route;
 alternatives=[...alternatives,...approach.candidates];
 const begun=Date.now(),g=o.targets[0],gateEta=end(base).time,width=distance(g.a,g.b),deadline=Math.min(gateEta+8*H,o.maxTime),midpoint=gateEta+(deadline-gateEta)/2;
 const report={status:'retained',baselineEta:gateEta,selectedEta:gateEta,baselineFraction:fraction(base,o),selectedFraction:fraction(base,o),baselineMarginNM:margin(base,o),selectedMarginNM:margin(base,o),deadline,midpoint,trials:[]};
 const finish=(r)=>({...r,whaleNextGate:r.whaleNextGate??raw.whaleNextGate??{status:'verified'},...(approach.report?{whaleApproach:{...approach.report,finalEta:end(r).time,finalMarginNM:gateMargin(r,o),finalSafe:gateMargin(r,o)>=gateClearance(o)}}:{}),whaleGatePosition:{...report,elapsedMs:Date.now()-begun}});
 // If there's too little real forecast after the gate, the ETA winner stays.
 if(!o.whaleFollow?.target||width<.2||deadline-gateEta<4*H)return finish(base);
 const baseline=await gateTailAt(base,o,deadline,midpoint,{search,progress});
 if(!baseline)return finish(base);
 report.baselineTail=baseline;
 let best=base,bestTail=baseline;
 const seen=new Set([end(base).time+':'+fraction(base,o).toFixed(7)]);
 async function consider(candidate,id,repair=false){
  if(o.cancel?.()||!complete(candidate)||end(candidate).time>=midpoint)return;
  let a=await verifyFinal(candidate,o);
  if(!a.checked&&repair){
   try{candidate=await repairExecutablePlan(candidate,{...o,etaFirst:true})??candidate;a=await verifyFinal(candidate,o);}catch{}
  }
  if(!a.checked){report.trials.push({id,checked:false,reason:a.reason});return;}
  const f=fraction(candidate,o),k=end(candidate).time+':'+f.toFixed(7);
  if(north){const x=northQuality(candidate,g),y=northQuality(best,g);if(!x.valid||y.normal&&!x.normal)return;}
  if(seen.has(k)||f<0||f>1||margin(candidate,o)<Math.min(.2,width*.08))return;
  seen.add(k);
  const t=await gateTailAt(candidate,o,deadline,midpoint,{search,progress});
  const better=(gateMargin(best,o)<gateClearance(o)&&!!t)||betterGatePosition(t,bestTail)&&betterGatePosition(t,baseline);
  report.trials.push({id,checked:!!t,eta:end(candidate).time,fraction:f,marginNM:margin(candidate,o),tail:t,better});
  if(better){best={...candidate,gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true},risk:routeRisk(candidate.path,o.wind,o.boat)};bestTail=t;}
 }
 // Re-sail the previously adopted tactical path from the current real fix.
 // Never reuse its old ETA or wind; only exact verified replays compete.
 if(previousRecord)for(const {kind,seed} of archivedSeeds(previousRecord,o)){
  try{const r=await replayArchived(seed,o,true);if(r)await consider(r,'previous-'+kind);}catch{}
 }
 // Already available independent trajectories can alter the entire approach.
 const sectors=new Set();
 for(const r of collectRoutes(...alternatives).filter(complete).sort((a,b)=>end(a).time-end(b).time)){
  const s=Math.floor(fraction(r,o)*8);if(sectors.has(s)||sectors.size>=4)continue;sectors.add(s);
  await consider(r,'independent-'+s);
 }
 // Re-open the approach, not the last steering command alone. Search all
 // quarters from six hours out; for wider lines, also open an earlier window.
 const inset=Math.min(.08,Math.max(.025,.25/width)),ranges=[[inset,.25],[.25,.5],[.5,.75],[.75,1-inset]];
 const hours=width>=50?[6,12,24]:width>=12?[6,12]:[6];
 const tried=new Set();
 for(const h of hours){
  const k=base.path.findIndex(p=>p.time>=gateEta-h*H);
  if(k<0||tried.has(k))continue;tried.add(k);
  const prefix=base.path.slice(0,k+1),from=prefix.at(-1);
  if(from.finished)continue;
  for(const [i,[lo,hi]] of ranges.entries()){
   if(o.cancel?.())return raw;
   progress({phase:'whale-gate-position',window:h,sector:i+1,sectors:4});
   const sub={...g,a:gatePoint(g,lo),b:gatePoint(g,hi)};
   try{
    const z=await search(from,sub,{...o,maxTime:midpoint},0,prefixProfile,progress);
    if(z?.reached)await consider(pack([...prefix,...z.path.slice(1)],o),'gate-'+h+'h-'+(i+1),true);
   }catch(e){report.trials.push({id:'gate-'+h+'h-'+(i+1),checked:false,reason:String(e?.message??e)});}
  }
 }
 if(o.cancel?.())return raw;
 report.status=best===base?'retained':'adopted';report.selectedEta=end(best).time;report.selectedFraction=fraction(best,o);report.selectedMarginNM=margin(best,o);report.selectedTail=bestTail;
 report.gateCostMs=end(best).time-gateEta;report.progressGainNM=baseline.late-bestTail.late;
 // Never label a distance proxy as time gained at the final destination.
 return finish(best===base?base:{...best,whaleNextGate:raw.whaleNextGate??{status:'verified'}});
}
// Alerts remain measured in actual gate seconds; a faster gate is not an
// improvement if the verified short continuation would undo the strategy.
export async function compareGatePositionAlert(oldRoute,newRoute,o,config={}){
 if(!gatePositionActive(o)||!complete(oldRoute)||!complete(newRoute))return null;
 if(northGate(o)&&(!northQuality(newRoute,o.targets[0]).valid||northQuality(oldRoute,o.targets[0]).normal&&!northQuality(newRoute,o.targets[0]).normal))return false;
 if(gateMargin(oldRoute,o)>=gateClearance(o)&&gateMargin(newRoute,o)<gateClearance(o))return false;
 const deadline=Math.min(Math.min(end(oldRoute).time,end(newRoute).time)+8*H,o.maxTime),midpoint=Math.min(end(oldRoute).time,end(newRoute).time)+(deadline-Math.min(end(oldRoute).time,end(newRoute).time))/2;
 if(deadline-midpoint<2*H)return null;
 const a=await gateTailAt(oldRoute,o,deadline,midpoint,config),b=await gateTailAt(newRoute,o,deadline,midpoint,config);
 if(!a||!b)return null;
 if(a.arrival!=null||b.arrival!=null)return b.arrival!=null&&(a.arrival==null||b.arrival<=a.arrival+1000);
 return b.early<=a.early+.25&&b.late<=a.late+.25;
}

// Whale-only one-gate solver. Fixed work, distinct early holds, actual
// whole-degree commands, full independent replay and incumbent protection.
import {polishWhaleGate} from './whale-turn-polish-71794.js';
import {searchLeg} from './whale-gate-71792.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {repairExecutablePlan} from './commands-71750-rank71754.js';
import {protectBestHistory} from './stable-history-71761.js';
import {distance,targetPosition,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
export const whaleGateMode=o=>o?.whaleNextGate===true&&o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&o.targets[0].type==='gate';
const M=60000,eta=r=>r.path.at(-1).time;
const basic={id:'gate-rot30',step:30,bin:.25,keep:4,vmg:true,vmgWeight:.04,rotated:true};
const dense={...basic,id:'gate-rot20',step:20,bin:.18,extra:true};
function holdStart(o,signed,minutes){
 const p={...o.start,time:o.departure,total:0},w=o.wind(p.lat,p.lon,p.time);
 if(!w)return null;
 const h=norm(Math.round(w.twd-signed)),cmd={mode:'TWA',signed,h};
 const z=integrateCommand(p,cmd,Math.min(minutes,(o.maxTime-p.time)/M),o.wind,o.boat,o.land,o.targets[0],true);
 if(!z?.samples?.length)return null;
 return [p,...z.samples.map((x,i)=>({...x,mode:cmd.mode,signed,hdg:h,actualHdg:x.hdg,leg:0,total:x.nm,finished:z.finish&&i===z.samples.length-1,gateCrossed:z.finish&&i===z.samples.length-1,buoy:false}))];
}
function asRoute(path,o){
 const complete=!!path.at(-1).finished;
 return {path,iso:[],partial:!complete,completedLegs:complete?1:0,remaining:complete?0:distance(path.at(-1),targetPosition(path.at(-1),o.targets[0])),stopReason:complete?undefined:'horizon',horizon:o.maxTime};
}
export function sameGateBetter(a,b,o){
 if(!a?.path?.length)return false;
 if(!b?.path?.length)return true;
 if(a.partial!==b.partial)return !a.partial;
 if(!a.partial)return eta(a)<eta(b)-1;
 if(Math.abs(eta(a)-eta(b))>1000)return eta(a)>eta(b);
 return distance(a.path.at(-1),targetPosition(a.path.at(-1),o.targets[0]))<distance(b.path.at(-1),targetPosition(b.path.at(-1),o.targets[0]))-.01;
}
export async function selectWhaleNextGate(seed,o,config={}){
 if(!whaleGateMode(o)||o.cancel?.())return seed;
 if(!o.wind||o.avoid&&!o.land)return seed;
 const start=Date.now(),trials=[];let best=null;
 const consider=async(r,id,repair=false)=>{
  if(o.cancel?.()||!r?.path?.length)return;
  let a=await verifyFinal(r,o);
  if(!a.checked&&repair&&!r.partial){
   try{const x=await repairExecutablePlan(r,{...o,etaFirst:true});if(x){r=x;a=await verifyFinal(r,o);}}catch{}
  }
  const better=a.checked&&sameGateBetter(r,best,o);
  trials.push({id,checked:a.checked,reason:a.reason,partial:r.partial,eta:eta(r),remaining:r.remaining,better});
  if(better)best={...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit};
 };
 // Keep existing route engine's candidates; no faster verified incumbent lost.
 await consider(seed,'legacy',true);
 for(const [i,r] of (config.alternatives??[]).slice(0,6).entries())await consider(r,'legacy-'+i,true);
 const initial={...o.start,time:o.departure,total:0},goal=o.targets[0],dist=distance(initial,targetPosition(initial,goal));
 async function search(prefix,profile,id){
  if(!prefix||o.cancel?.())return;
  if(prefix.at(-1).finished){await consider(asRoute(prefix,o),id);return;}
  try{
   const r=await searchLeg(prefix.at(-1),goal,o,0,profile,config.progress??(()=>{}));
   if(r?.path?.length)await consider(asRoute([...prefix,...r.path.slice(1)],o),id);
  }catch(e){trials.push({id,checked:false,reason:String(e?.message??e)});}
 }
 await search([initial],basic,basic.id);
 await search([initial],dense,dense.id);
 // Near-term alternative tack durations are independent, not chosen only
 // from the largest instantaneous VMG or the current route's tack time.
 // For an ocean leg, 60 min at both neighboring upwind polar peaks on
 // both sides catches the missed turn demonstrated by the real 25 Dec race.
 if(dist>100&&o.steeringMode!=='heading'){
  for(const s of [-35,-34,34,35]){
   await search(holdStart(o,s,60),basic,'hold-'+s+'-60');
  }
  // Also probe longer and shorter holds of the best observed initial angle.
  const s=best?.path?.[1]?.mode==='TWA'?best.path[1].signed:null;
  if(Number.isFinite(s))for(const m of [30,90])await search(holdStart(o,s,m),basic,'hold-'+s+'-'+m);
 }
 if(o.cancel?.())return seed;
 if(!best)return {...seed,whaleNextGate:{status:'unverified',trials,elapsedMs:Date.now()-start}};
 // The archive stores COMPLETE paths to this very gate, not to the full race.
 // Re-simulate old commands from new actual position and forecast before use.
 if(!best.partial){
  const histories=[...(config.routeHistory??[]),...(config.alertHistory??[]),...(config.peerRouteHistory??[])];
  if(histories.length){
   try{const r=await protectBestHistory(best,o,{routeHistory:histories,progress:config.progress??(()=>{})});if(r.commandAudit?.checked&&sameGateBetter(r,best,o))best=r;}catch{}
  }
 }
 if(o.cancel?.())return seed;
 if(!best.partial){
  try{const improved=await polishWhaleGate(best,o,{progress:config.progress??(()=>{})});if(improved.whaleTurnPolish&&improved.commandAudit?.checked&&eta(improved)<=eta(best))best=improved;}catch(e){trials.push({id:'turn-polish',checked:false,reason:String(e?.message??e)});}
 }
 if(o.cancel?.())return seed;
 return {...best,risk:routeRisk(best.path,o.wind,o.boat),whaleNextGate:{status:'verified',trials,elapsedMs:Date.now()-start}};
}

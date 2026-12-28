// Whale-only one-gate solver. Fixed work, distinct early holds, actual
// whole-degree commands, full independent replay and incumbent protection.
import {polishWhaleGate} from './whale-turn-polish-71808.js';
import {searchBatch} from './whale-search-batch-71808.js';
import {denseProfile} from './whale-dense-71808.js';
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
 async function run(items,extra=false){
  const work=items.filter(x=>x.prefix&&!x.prefix.at(-1).finished);
  const precompute=extra&&config.solveWhaleSearches&&dist>=100&&seed?.path?.length>1&&!seed.partial&&seed.path.at(-1).time-seed.path[0].time>8*3600000;
  const tasks=work.map(x=>({start:x.prefix.at(-1),goal,leg:0,profile:x.profile}));
  if(precompute)tasks.push({start:initial,goal,leg:0,profile:denseProfile});
  const answers=await searchBatch(tasks,o,config);
  if(precompute)config.precomputedDense=answers.at(-1);
  let i=0;
  for(const {prefix,id} of items){
   if(!prefix||o.cancel?.())continue;
   if(prefix.at(-1).finished){await consider(asRoute(prefix,o),id);continue;}
   const r=answers[i++];
   if(r?.path?.length)await consider(asRoute([...prefix,...r.path.slice(1)],o),id);
  }
 }
 const first=[{prefix:[initial],profile:basic,id:basic.id},{prefix:[initial],profile:dense,id:dense.id}];
 if(dist>100&&o.steeringMode!=='heading')for(const s of [-35,-34,34,35])first.push({prefix:holdStart(o,s,60),profile:basic,id:'hold-'+s+'-60'});
 await run(first,true);
 if(dist>100&&o.steeringMode!=='heading'){
  const s=best?.path?.[1]?.mode==='TWA'?best.path[1].signed:null;
  if(Number.isFinite(s))await run([30,90].map(m=>({prefix:holdStart(o,s,m),profile:basic,id:'hold-'+s+'-'+m})));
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

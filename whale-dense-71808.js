// Independent long-ocean challenger, never a replacement for existing
// profiles. Both the single-gate and full-race UI use the same first-gate
// options. All comparisons use the same immutable forecast and exact replay.
import {whaleGateMode} from './whale-next-gate-71794.js';
import {searchLeg} from './whale-gate-71792.js';
import {polishWhaleGate} from './whale-turn-polish-71808.js';
import {searchWhaleSuffix} from './whale-suffix-71808.js';
import {polishWhaleLocked} from './whale-lock-polish-71808.js';
import {challengeWhaleFinalApproach} from './whale-final-approach-71806.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {distance,targetPosition,sailingBearing,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,H=60*M,eta=r=>r?.path?.at(-1)?.time??Infinity;
export const denseProfile=Object.freeze({id:'whale-free-dense30',step:30,bin:.18,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:320});
const complete=r=>r?.path?.length>1&&!r.partial&&r.path.at(-1).finished;
function valid(o,r){
 return whaleGateMode(o)&&!o.cancel?.()&&o.wind&&(!o.avoid||o.land)&&complete(r)
  &&eta(r)-r.path[0].time>8*H&&distance(o.start,targetPosition(o.start,o.targets[0]))>=100;
}
function shortHold(o,p,s){
 const w=o.wind(p.lat,p.lon,p.time);
 if(!w||p.time+10*M>o.maxTime)return null;
 const h=norm(Math.round(w.twd-s)),c={mode:'TWA',signed:s,h};
 const z=integrateCommand(p,c,10,o.wind,o.boat,o.land,o.targets[0],true,w);
 if(!z?.samples?.length||z.finish)return null;
 const endWind=o.wind(z.lat,z.lon,z.time);
 if(!endWind)return null;
 const path=[p,...z.samples.map(x=>({...x,mode:c.mode,signed:s,hdg:h,actualHdg:x.hdg,leg:0,total:(p.total??0)+x.nm,finished:false,gateCrossed:false,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(x,targetPosition(x,o.targets[0])))*R)}))];
 return {path,s,tws:endWind.tws,remaining:distance(z,targetPosition(z,o.targets[0]))};
}
// Short reach: only try the extra corridor if it actually gains wind at
// the same ten-minute timestamp without sacrificing excessive progress.
// The free profile is always explored, even when no hold qualifies.
export function shortReach(o,p,baseline){
 if(o.steeringMode==='heading'||!baseline)return null;
 const w=o.wind(baseline.lat,baseline.lon,baseline.time);
 if(!w)return null;
 const rem=distance(baseline,targetPosition(baseline,o.targets[0]));
 return [-110,110].filter(s=>!(baseline.mode==='TWA'&&diff(baseline.signed,s)<=1))
  .map(s=>shortHold(o,p,s)).filter(x=>x&&x.tws>=w.tws+.1&&x.remaining<=rem+3)
  .sort((a,b)=>b.tws-a.tws||a.remaining-b.remaining||a.s-b.s)[0]??null;
}
export async function challengeWhaleDense(seed,o,config={}){
 if(!valid(o,seed))return seed;
 if(!(await verifyFinal(seed,o)).checked)return seed;
 const started=Date.now(),trials=[],progress=config.progress??(()=>{}),p={...o.start,time:o.departure,total:0};
 let best=seed,selected='incumbent';
 const consider=async(r,id)=>{
  if(o.cancel?.()||!complete(r))return false;
  const a=await verifyFinal(r,o),better=a.checked&&eta(r)<eta(best)-1;
  trials.push({id,eta:eta(r),checked:a.checked,reason:a.reason,better});
  if(better){best={...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};selected=id;}
  return a.checked;
 };
 const refiners=[['turn',polishWhaleGate],['suffix',searchWhaleSuffix],['lock',polishWhaleLocked],['approach',challengeWhaleFinalApproach]];
 async function search(prefix,id){
  if(o.cancel?.())return;
  try{
   const z=id===denseProfile.id&&config.precomputedDense!==undefined?config.precomputedDense:await searchLeg(prefix.at(-1),o.targets[0],o,0,{...denseProfile,id},progress);
   if(!z?.reached||!z.path?.length){trials.push({id,checked:false,reason:'no-route'});return;}
   let r={path:prefix.concat(z.path.slice(1)),iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime,tested:z.tested};
   if(!await consider(r,id))return;
   for(const [name,fn] of refiners){
    if(o.cancel?.())return;
    try{
     const next=await fn(r,o,{...config,progress});
     if(await consider(next,id+'-'+name)&&eta(next)<=eta(r)+1)r=next;
    }catch(e){trials.push({id:id+'-'+name,checked:false,reason:String(e?.message??e)});}
   }
  }catch(e){trials.push({id,checked:false,reason:String(e?.message??e)});}
 }
 await search([p],denseProfile.id);
 if(o.cancel?.())return seed;
 // Re-evaluate the exact ten-minute point, not a rounded map position.
 const c=best.path[1],w=o.wind(p.lat,p.lon,p.time);
 const k=best.path.findIndex(x=>x.time>=p.time+10*M);
 if(c&&w&&k>0&&best.path.slice(1,k+1).every(x=>x.mode===c.mode&&(c.mode==='TWA'?x.signed===c.signed:x.hdg===c.hdg))){
  const cmd=c.mode==='TWA'?{mode:'TWA',signed:c.signed,h:c.hdg}:{mode:'HDG',h:c.hdg};
  const b=integrateCommand(p,cmd,10,o.wind,o.boat,o.land,o.targets[0],false,w);
  const hold=b&&!b.finish?shortReach(o,p,{...b,time:p.time+10*M,mode:c.mode,signed:c.signed}):null;
  if(hold)await search(hold.path,'whale-short-reach-'+hold.s);
 }
 if(o.cancel?.())return seed;
 // A suffix or gate correction can expose a newly profitable longer
 // locked-TWA hold. Repeat only after a different stage won, or if the
 // incumbent lacks a lock audit. Keep the exact verified winner on ties.
 if(best!==seed||!seed.whaleLockedPolish?.status||seed.whaleFinalApproach?.status==='adopted'){
  try{await consider(await polishWhaleLocked(best,o,{...config,progress}),'whale-lock-recheck');}
  catch(e){trials.push({id:'whale-lock-recheck',checked:false,reason:String(e?.message??e)});}
 }
 if(o.cancel?.())return seed;
 const report={status:best===seed?'retained':'adopted',selected,baselineEta:eta(seed),savedMs:eta(seed)-eta(best),trials,elapsedMs:Date.now()-started};
 if(best===seed)return {...seed,whaleDense:report};
 // Only provenance of the existing search, not its stale per-path audit.
 return {...best,whaleNextGate:seed.whaleNextGate,whaleDense:report};
}

// Supplement the existing audited one-gate solver. Its original route and
// all previous search profiles remain available, including worthwhile detours.
// Each new initial hold is physically sailed, then independently searched
// and compared by verified crossing ETA (never by local VMG alone).
import {whaleGateMode} from './whale-next-gate-71794.js';
import {searchBatch} from './whale-search-batch-71808.js';
import {polishWhaleGate} from './whale-turn-polish-71808.js';
import {searchWhaleSuffix} from './whale-suffix-71808.js';
import {polishWhaleLocked} from './whale-lock-polish-71808.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {referenceSpeed} from './reference-714.js';
import {distance,targetPosition,sailingBearing,speed,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,H=60*M,eta=r=>r?.path?.at(-1)?.time??Infinity;
const peaks=[-35,35,-110,110,-150,150,-175,175,-180,-130,130,0,-90,90];
const baseProfile={id:'whale-reach-hold',step:30,bin:.18,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,rotate:0,cap:320};
const valid=(o,r)=>whaleGateMode(o)&&o.steeringMode!=='heading'&&!o.cancel?.()&&o.wind&&(!o.avoid||o.land)&&r?.path?.length>1&&!r.partial&&r.path.at(-1).finished&&eta(r)-r.path[0].time>8*H;
function preview(o,p,s,m,trace=false){
 const w=o.wind(p.lat,p.lon,p.time);
 if(!w||p.time+m*M>o.maxTime)return null;
 const h=norm(Math.round(w.twd-s)),c={mode:'TWA',signed:s,h};
 const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,o.targets[0],trace,w);
 return z?.last&&!z.finish?{c,z}:null;
}
function potential(p,o){
 const w=o.wind(p.lat,p.lon,p.time),g=o.targets[0];if(!w)return -Infinity;
 const aim=sailingBearing(p,targetPosition(p,g));
 return Math.max(0,...peaks.map(s=>speed(w.tws,Math.abs(s),o.boat)*(o.boat.simulationSpeed??1)*Math.cos(diff(w.twd-s,aim)*R)));
}
function treeV(w,a,o){return referenceSpeed(w,a,{...o.boat,sail:'Xmas Tree'});}
function starV(w,a,o){return referenceSpeed(w,a,{...o.boat,sail:'Xmas Star'});}
export function reachHolds(seed,o){
 if(!valid(o,seed))return [];
 const p=seed.path[0],g=o.targets[0],d0=distance(p,targetPosition(p,g));
 if(d0<100)return [];
 const end=seed.path.find(x=>x.time>=p.time+30*M);
 if(!end)return [];
 const rem=x=>distance(x,targetPosition(x,g)),baseline=d0-rem(end)+potential(end,o),first=seed.path[1];
 const candidates=angles=>angles.flatMap(s=>{
  const r=preview(o,p,s,30);if(!r)return [];
  const gain=d0-rem(r.z),v=potential(r.z,o),w=o.wind(r.z.lat,r.z.lon,r.z.time);
  if(!w||!Number.isFinite(v))return [];
  const tree=treeV(w.tws,Math.abs(s),o),star=starV(w.tws,Math.abs(s),o);
  return [{s,m:30,gain,value:gain+v,treeAdvantage:tree===null||star===null?0:tree-star}];
 }).sort((a,b)=>b.value-a.value||a.s-b.s);
 const reach=candidates([-110,110]).find(c=>c.value>baseline+2||d0-rem(end)<-1&&c.gain>0);
 const tree=candidates([-150,150,-175,175,-180,-130,130,0,-90,90]).find(c=>c.gain>0&&c.treeAdvantage>.25&&c.value>baseline+2);
 // An already-sailed initial hold of the same angle and duration isn't a
 // fresh corridor. Do not spend a duplicate whole-ocean search.
 const different=c=>c&&!(first.mode==='TWA'&&diff(first.signed,c.s)<=1&&seed.path.filter(x=>x.time<=p.time+30*M).slice(1).every(x=>x.mode==='TWA'&&diff(x.signed,c.s)<=1));
 return [different(reach)?{...reach,family:'reach'}:null,different(tree)&&o.boat.sail!=='Xmas Star'?{...tree,family:'tree'}:null].filter(Boolean);
}
function heldPath(o,p,proposal){
 const r=preview(o,p,proposal.s,proposal.m,true);if(!r?.z.samples?.length)return null;
 const {c,z}=r;
 return [p,...z.samples.map(x=>({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,total:(p.total??0)+x.nm,finished:false,gateCrossed:false,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(x,targetPosition(x,o.targets[0])))*R)}))];
}
export async function challengeWhaleReach(seed,o,config={}){
 if(!valid(o,seed))return seed;
 if(!(await verifyFinal(seed,o)).checked)return seed;
 const started=Date.now(),trials=[],proposals=reachHolds(seed,o);
 if(!proposals.length)return seed;
 const progress=config.progress??(()=>{});let winner=seed,bestRaw=null;
 async function consider(r,id){
  if(!r?.path?.length||r.partial||!r.path.at(-1).finished||o.cancel?.())return false;
  const a=await verifyFinal(r,o),better=a.checked&&eta(r)<eta(winner)-1;
  trials.push({id,eta:eta(r),checked:a.checked,reason:a.reason,better});
  if(better)winner={...seed,...r,whaleNextGate:seed.whaleNextGate,whaleTurnPolish:r.whaleTurnPolish,whaleSuffix:r.whaleSuffix,whaleLockedPolish:r.whaleLockedPolish,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};
  return a.checked;
 }
 const work=proposals.flatMap(p=>{
  const prefix=heldPath(o,seed.path[0],p);if(!prefix)return [];
  return [{p,prefix,profile:{...baseProfile,id:'whale-'+p.family+'-'+p.s+'-'+p.m}}];
 });
 const raw=await searchBatch(work.map(({prefix,profile})=>({start:prefix.at(-1),goal:o.targets[0],leg:0,profile})),o,config);
 for(const [i,{p,prefix,profile}] of work.entries()){
  if(o.cancel?.())return seed;
  try{
   const r=raw[i];
   if(!r?.reached||!r?.path?.length){trials.push({id:profile.id,checked:false,reason:'no-route'});continue;}
   const q={path:prefix.concat(r.path.slice(1)),iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
   const ok=await consider(q,profile.id);
   if(ok&&(!bestRaw||eta(q)<eta(bestRaw)))bestRaw=q;
  }catch(e){if(o.cancel?.())return seed;trials.push({id:p.family,checked:false,reason:String(e?.message??e)});}
 }
 // Refine the strongest challenger with the SAME final optimizers the
 // incumbent received. A slightly slower raw search can still win after
 // precise turns, but don't waste a second expensive polish on a clearly
 // inferior corridor. The already verified winner remains protected.
 if(bestRaw&&eta(bestRaw)<=eta(seed)+90*M&&!o.cancel?.()){
  let r=bestRaw;
  for(const [id,polish] of [['turn',polishWhaleGate],['suffix',searchWhaleSuffix],['lock',polishWhaleLocked]]){
   try{r=await polish(r,o,{...config,progress});await consider(r,id);}catch(e){trials.push({id,checked:false,reason:String(e?.message??e)});}
   if(o.cancel?.())return seed;
  }
 }
 return {...winner,whaleReach:{status:eta(winner)<eta(seed)-1?'adopted':'retained',baselineEta:eta(seed),savedMs:eta(seed)-eta(winner),proposals,trials,elapsedMs:Date.now()-started}};
}

import {makeCoastalGuide} from './coastal-guide-71823.js';
import {route} from './core-coastal-71823.js';
import {distance,move,speed,targetPosition,gatePoint,routeRisk} from './core-71750.js';
import {verifyAndSelectPlan} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';

const MIN=60000,H=60*MIN,eta=r=>r.path.at(-1).time;
const canSail=(p,o)=>{
 const w=o.wind(p.lat,p.lon,p.time);
 return w&&[45,60,90,120,150,175].some(a=>speed(w.tws,a,o.boat)*(o.boat.simulationSpeed??1)>.6);
};
function nearCoast(p,land){
 return [0,45,90,135,180,225,270,315].some(h=>land.segment(p,move(p,h,3)));
}
// A forecast horizon alone is NOT a bug. Require a sustained almost
// stationary interval with usable wind near land, or an explicitly blocked
// coastal partial. An open-water calm must not activate this recovery.
export function coastalFailure(seed,o){
 if(!o.land||o.boat?.name==='Xmas Whale'||!seed?.path?.length||seed.path.length<2)return null;
 const path=seed.path;
 let first=-1;
 for(let i=1;i<path.length;i++){
  const p=path[i],a=path[i-1],dt=p.time-a.time;
  if(p.finished||dt<=0||!Number.isFinite(p.bsp)||p.bsp>=.15){first=-1;continue;}
  if(first<0)first=i-1;
  if(p.time-path[first].time>=H&&distance(path[first],p)<.25&&canSail(p,o)&&nearCoast(p,o.land))
   return {index:first,leg:p.leg??0,minutes:(p.time-path[first].time)/MIN,reason:'coastal-stall'};
 }
 const last=path.at(-1);
 if(seed.partial&&seed.stopReason==='blocked'&&nearCoast(last,o.land)&&canSail(last,o))
  return {index:path.length-1,leg:seed.completedLegs??0,minutes:0,reason:'coastal-blocked'};
 return null;
}
const isComplete=(r,o)=>!!r?.path?.length&&!r.partial&&r.completedLegs===o.targets.length&&r.path.filter(p=>p.finished).length===o.targets.length;
async function checked(r,o){
 if(!isComplete(r,o))return null;
 let a=await verifyFinal(r,o);
 if(a.checked)return {...r,commandAudit:{...r.commandAudit,...a,scheduleVerified:true}};
 const v=await verifyAndSelectPlan(r,{...o,etaFirst:true});
 a=await verifyFinal(v,o);
 return a.checked?{...v,commandAudit:{...v.commandAudit,...a,scheduleVerified:true}}:null;
}
export async function recoverCoastalRoute(seed,o,{alternatives=[],progress=()=>{}}={}){
 const failure=coastalFailure(seed,o);
 if(!failure||o.cancel?.()||seed.coastalRecovery?.status==='adopted')return seed;
 const report={status:'not-resolved',...failure,baselineEta:seed.partial?null:eta(seed),trials:[]};
 let best=null;
 const offer=async(r,row)=>{
  if(o.cancel?.()||!isComplete(r,o))return;
  row.eta=eta(r);
  if(!seed.partial&&row.eta>=eta(seed)||best&&row.eta>=eta(best))return;
  const v=await checked(r,o);
  row.verified=!!v;
  if(!v||coastalFailure(v,o)||(!seed.partial&&eta(v)>=eta(seed))||best&&eta(v)>=eta(best))return;
  best=v;row.eta=eta(v);
 };
 // Reuse a completed route from the *same* immutable snapshot first.
 for(const r of alternatives.filter(r=>isComplete(r,o)).sort((a,b)=>eta(a)-eta(b)).slice(0,4)){
  if(o.cancel?.())return seed;
  const row={source:'existing'};report.trials.push(row);await offer(r,row);
 }
 for(const config of [{spacing:5,smart:true},{spacing:4,smart:false}]){
  if(o.cancel?.())return seed;
  const row={source:'water-distance',...config};report.trials.push(row);
  try{
   progress({phase:'coastal-recovery',trial:report.trials.length,stage:'grid'});
   const guides=[];let start=o.start;
   for(const g of o.targets){
    guides.push(await makeCoastalGuide(start,g,o.land,{spacing:config.spacing,padding:70,cancel:o.cancel}));
    start=g.type==='gate'?gatePoint(g,.5):g;
   }
   if(!guides[failure.leg]||o.cancel?.())continue;
   const r=await route({...o,quality:'adaptive',race:false,smart:config.smart,variant:0,collect:1,coastalGuides:guides,recordIso:false,onProgress:p=>progress({...p,phase:'coastal-recovery',trial:report.trials.length,stage:'route'})});
   row.partial=r.partial;row.remaining=r.remaining;
   await offer(r,row);
  }catch(e){row.error=String(e?.message??e);}
 }
 if(o.cancel?.())return seed;
 if(best){return {...best,risk:routeRisk(best.path,o.wind,o.boat),coastalRecovery:{...report,status:'adopted',selectedEta:eta(best),savedMs:seed.partial?null:eta(seed)-eta(best)}};}
 // No invented ETA and no days of stationary commands. Preserve a safe
 // prefix as explicitly incomplete; the actual coast and original time
 // horizon are never relaxed. Do not truncate a completed, verified route.
 if(!seed.partial)return {...seed,coastalRecovery:report};
 const path=seed.path.slice(0,Math.max(2,failure.index+1)),last=path.at(-1),completedLegs=path.filter(p=>p.finished).length;
 const goal=o.targets[completedLegs];
 return {...seed,path,iso:[],risk:undefined,partial:true,stopReason:'coastal-blocked',completedLegs,remaining:goal?distance(last,targetPosition(last,goal)):seed.remaining,coastalRecovery:report,commandAudit:{status:'warning',checked:false,reason:'Zastoj uz obalu: nema potvrđenog obilaska. Prikazan je samo nepotpuni prefiks.'}};
}

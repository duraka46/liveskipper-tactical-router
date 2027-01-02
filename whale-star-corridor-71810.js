// Alternate ocean corridor without deliberate TWA 145..165-degree Tree holds.
// All original candidates, sails, polar speeds and non-Whale classes remain.
// Only a fully verified earlier arrival may replace the incumbent.
import {whaleGateMode} from './whale-next-gate-71794.js';
import {searchLeg} from './whale-gate-71810.js';
import {polishWhaleGate} from './whale-turn-polish-71808.js';
import {polishWhaleLocked} from './whale-lock-polish-71808.js';
import {searchWhaleSuffix} from './whale-suffix-71808.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {makeReplayCache} from './whale-replay-cache-71808.js';
import {distance,targetPosition,sailingBearing,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
const forbidden=s=>Math.abs(s)>=145&&Math.abs(s)<=165;
const groups=r=>displayedGroups(r.path);
export const treeHolds=r=>groups(r).filter(g=>g.mode==='TWA'&&forbidden(r.path[g.first].signed)).length;
export const starCorridorProfile=Object.freeze({id:'whale-star-ocean30',step:30,bin:.16,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:320,rotate:-8,noTree150:true});
export function eligibleStarCorridor(r,o){return !!(whaleGateMode(o)&&o.boat.sail==='auto'&&o.steeringMode!=='heading'&&r?.path?.length>1&&!r.partial&&r.path.at(-1).finished&&eta(r)-r.path[0].time>8*H&&distance(o.start,targetPosition(o.start,o.targets[0]))>=100&&o.wind&&(!o.avoid||o.land)&&!o.cancel?.());}
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
async function fineTune(seed,o,progress=()=>{}){
 const origin=seed.path[0],goal=o.targets[0],deadline=Math.min(o.maxTime,eta(seed)+3*H),cache=makeReplayCache(origin,30000);
 let plan=groups(seed).map(g=>({mode:g.mode,s:g.mode==='TWA'?seed.path[g.first].signed:seed.path[g.first].hdg,m:(g.end.time-g.start.time)/M})),count=0,winner=seed;
 function run(pl,trace=false){
  if(o.cancel?.())return null;
  let p=origin,path=trace?[origin]:null,node=null,i=0,total=0;
  if(!trace){let a=cache.resume(pl);({i,p,node,total}=a);}
  for(;i<pl.length;i++){
   const c=pl[i],last=i===pl.length-1,w=o.wind(p.lat,p.lon,p.time);
   if(!w||p.time>=deadline||c.m<=0)return null;
   let cmd=c.mode==='TWA'?{mode:'TWA',signed:c.s,h:p.mode==='TWA'&&p.signed===c.s?p.actualHdg:norm(Math.round(w.twd-c.s))}:{mode:'HDG',h:norm(c.s)};
   let z=integrateCommand(p,cmd,last?(deadline-p.time)/M:c.m,o.wind,o.boat,o.land,goal,trace);
   if(last&&!z?.finish&&o.steeringMode!=='twa'){
    const h=sailingBearing(p,targetPosition(p,goal));
    for(let x=-3;x<=3;x++){const cc={mode:'HDG',h:norm(Math.round(h+x))},a=integrateCommand(p,cc,(deadline-p.time)/M,o.wind,o.boat,o.land,goal,trace);
     if(a?.finish&&(!z?.finish||a.time<z.time)){z=a;cmd=cc;}}
   }
   if(!z?.last)return null;
   if(trace)for(const [j,x] of z.samples.entries()){
    const done=z.finish&&j===z.samples.length-1,previous=path.at(-1);
    path.push({...x,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:x.hdg,leg:0,finished:done,gateCrossed:done,buoy:false,total:total+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(previous,targetPosition(previous,goal)))*R)});
   }
   total+=z.nm;p={...z,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:z.last.hdg,total};
   if(z.finish)return {time:z.time,path,pl};
   if(!trace&&!last)node=cache.remember(node,c,p,total);
  }
  return null;
 }
 let best={pl:plan,time:eta(seed)};
 for(const dt of [5,2,1,.25]){
  for(let i=0;i<best.pl.length-1;i++){
   if(o.cancel?.())return seed;
   for(const z of [-dt,dt]){
    const p=best.pl.map(c=>({...c}));p[i].m+=z;p[i+1].m-=z;if(p[i].m<=.1||p[i+1].m<=.1)continue;
    count++;const a=run(p);if(a&&a.time<best.time-.5)best={pl:p,time:a.time};
   }
   for(const z of [-1,1]){
    const p=best.pl.map(c=>({...c}));p[i].s+=z;
    if(p[i].mode==='TWA'&&(Math.abs(p[i].s)>180||forbidden(p[i].s)))continue;
    count++;const a=run(p);if(a&&a.time<best.time-.5)best={pl:p,time:a.time};
   }
   if(i%16===15){progress({phase:'whale-turn-polish',tested:count,remaining:0,frontier:0,leg:0});await new Promise(r=>setTimeout(r,0));}
  }
  const a=run(best.pl,true);
  if(a?.path&&a.time<eta(winner)-1){
   const r=pack(a.path,o),check=await verifyFinal(r,o);
   if(check.checked&&!treeHolds(r))winner={...r,commandAudit:{...check,adopted:true,scheduleVerified:true},gateAudit:check.gateAudit};
  }
 }
 return winner;
}
// Independent candidate generation uses the same fixed profile and exact
// replay regardless of which incumbent wins the original pipeline.
export async function runStarCandidate(o,config={}){
 if(!whaleGateMode(o)||o.boat.sail!=='auto'||o.steeringMode==='heading'||!o.wind||o.avoid&&!o.land||o.cancel?.())return null;
 const start=Date.now(),progress=config.progress??(()=>{}),trials=[];
 const task={start:{...o.start,time:o.departure,total:0},goal:o.targets[0],leg:0,profile:starCorridorProfile};
 let z=config.precomputedStar;
 if(z===undefined){try{z=await searchLeg(task.start,task.goal,o,0,task.profile,progress);}catch{return null;}}
 if(!z?.reached||!z.path?.length||o.cancel?.())return {route:null,trials,elapsedMs:Date.now()-start};
 let r=pack(z.path,o),winner=null;
 async function consider(x,id){
  const a=await verifyFinal(x,o),n=treeHolds(x),ok=a.checked&&!n&&!x.partial&&!o.cancel?.();
  trials.push({id,eta:eta(x),checked:a.checked,treeHolds:n,groups:groups(x).length});
  if(ok&&(!winner||eta(x)<eta(winner)-1))winner={...x,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(x.path,o.wind,o.boat)};
  return ok;
 }
 if(!await consider(r,'raw'))return {route:null,trials,elapsedMs:Date.now()-start};
 for(const [name,fn] of [['turn',polishWhaleGate],['lock',polishWhaleLocked],['suffix',searchWhaleSuffix],['fine',fineTune]]){
  if(o.cancel?.())return null;
  try{const x=name==='fine'?await fn(r,o,progress):await fn(r,o,{progress});if(await consider(x,name)&&eta(x)<=eta(r))r=x;}catch(e){trials.push({id:name,error:String(e?.message??e)});}
 }
 if(o.cancel?.())return null;
 return {route:winner,trials,elapsedMs:Date.now()-start};
}
export async function chooseStarCandidate(seed,candidate,o){
 if(!candidate||o.cancel?.()||!eligibleStarCorridor(seed,o))return seed;
 // The comparison happens AFTER the original unrestricted search and all
 // its postprocessing. Recheck the actual command schedule, land and gate.
 const challenger=candidate.route;
 const allowed=challenger?.path?.length&&!challenger.partial&&!treeHolds(challenger)&&eta(challenger)<eta(seed)-1;
 const a=allowed?await verifyFinal(challenger,o):null;
 const winner=a?.checked&&!o.cancel?.()?{...challenger,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(challenger.path,o.wind,o.boat)}:seed;
 const report={status:winner===seed?'retained':'adopted',baselineEta:eta(seed),selectedEta:eta(winner),savedMs:eta(seed)-eta(winner),trials:candidate.trials,elapsedMs:candidate.elapsedMs};
 return winner===seed?{...seed,whaleStarCorridor:report}:{...winner,whaleNextGate:seed.whaleNextGate,whaleParallel:seed.whaleParallel,whaleStarCorridor:report};
}
export async function challengeStarCorridor(seed,o,config={}){
 if(!eligibleStarCorridor(seed,o)||!(await verifyFinal(seed,o)).checked)return seed;
 return chooseStarCandidate(seed,await runStarCandidate(o,config),o);
}

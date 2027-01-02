import {makeReplayCache} from './whale-replay-cache-71808.js';
// Independent deterministic suffix searches, restricted to the whale next-gate solver.
// Never replace a verified incumbent with an unverified or slower candidate.
import {whaleGateMode} from './whale-next-gate-71794.js';
import {searchBatch} from './whale-search-batch-71808.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {distance,gateFraction,gatePoint,sailingBearing,targetPosition,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,key=c=>c.mode+':'+c.s;
function schedule(path,after=Infinity){
 return displayedGroups(path).map(g=>{
  const p=path[g.first],m=(g.end.time-g.start.time)/M;
  if(g.mode==='HDG'&&g.start.time>=after&&Number.isFinite(p.twd)){
   const a=norm(p.twd-(p.actualHdg??p.hdg)+180)-180;
   const s=[-35,35,-110,110,-180].reduce((x,y)=>diff(a,x)<diff(a,y)?x:y);
   return {mode:'TWA',s,m};
  }
  return {mode:g.mode,s:g.mode==='TWA'?p.signed:p.hdg,m};
 });
}
function compact(plan){
 const a=[];for(const c of plan){if(c.m<=0)continue;if(a.length&&key(a.at(-1))===key(c))a.at(-1).m+=c.m;else a.push({...c});}return a;
}
export async function searchWhaleSuffix(seed,o,config={}){
 const progress=config.progress??(()=>{});
 if(!whaleGateMode(o)||o.cancel?.()||!o.wind||o.avoid&&!o.land||seed?.partial||!seed?.path?.at(-1)?.finished)return seed;
 if(!(await verifyFinal(seed,o)).checked)return seed;
 const started=Date.now(),origin=seed.path[0],goal=o.targets[0],baseEta=eta(seed),hours=(baseEta-origin.time)/H;
 // Short gate sprints retain the existing exhaustive short-leg solver.
 if(hours<8)return seed;
 const margin=Math.min(.30,distance(goal.a,goal.b)*.1),width=distance(goal.a,goal.b),deadline=Math.min(o.maxTime,baseEta+30*M);
 let winner=seed,count=0,verified=0;const trials=[];
 const cache=makeReplayCache(origin);
 function replay(input,trace=false){
  if(o.cancel?.())return null;
  count++;const plan=compact(input);let p=origin,path=trace?[origin]:null,total=0;
  let i=0,node=null;
  if(!trace){const saved=cache.resume(plan);i=saved.i;node=saved.node;p=saved.p;total=saved.total;}
  for(;i<plan.length;i++){
   const c=plan[i],last=i===plan.length-1,w=o.wind(p.lat,p.lon,p.time);
   if(!w||p.time>=deadline)return null;
   let cmd={mode:c.mode,h:c.mode==='TWA'?(p.mode==='TWA'&&p.signed===c.s?p.actualHdg:norm(Math.round(w.twd-c.s))):norm(c.s),signed:c.mode==='TWA'?c.s:undefined};
   let z=integrateCommand(p,cmd,last?(deadline-p.time)/M:Math.min(c.m,(deadline-p.time)/M),o.wind,o.boat,o.land,goal,trace);
   if(last&&!z?.finish&&o.steeringMode!=='twa'){
    const heads=new Set();for(const f of [.05,.2,.4,.6,.8,.95]){const h=sailingBearing(p,gatePoint(goal,f));heads.add(norm(Math.floor(h)));heads.add(norm(Math.ceil(h)));}
    for(const h of heads){const a=integrateCommand(p,{mode:'HDG',h},(deadline-p.time)/M,o.wind,o.boat,o.land,goal,trace);if(a?.finish&&(!z?.finish||a.time<z.time)){z=a;cmd={mode:'HDG',h};plan[i]={mode:'HDG',s:h,m:c.m};}}
   }
   if(!z?.last)return null;
   if(trace)for(const [j,x] of z.samples.entries()){
    const done=z.finish&&j===z.samples.length-1,prev=path.at(-1);
    path.push({...x,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:x.hdg,leg:0,total:total+x.nm,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R)});
   }
   total+=z.nm;p={...z,mode:cmd.mode,hdg:cmd.h,signed:cmd.signed,actualHdg:z.last.hdg};
   if(z.finish){const f=gateFraction(z,goal);return Math.min(f,1-f)*width>=margin?{eta:z.time,plan:plan.slice(0,i+1),path}:null;}
   if(!trace&&!last)node=cache.remember(node,c,p,total);
  }
  return null;
 }
 async function consider(best,id){
  if(!best||best.eta>=eta(winner)-1||o.cancel?.())return;
  const z=replay(best.plan,true);if(!z||z.eta>=eta(winner)-1)return;
  const r={path:z.path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
  const a=await verifyFinal(r,o);trials.push({id,eta:z.eta,checked:a.checked,groups:z.plan.length});
  if(a.checked){verified++;winner={...seed,...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};}
 }
 async function polish(input,id){
  let best=replay(input);
  const tryPlan=c=>{const v=replay(c);if(v&&(!best||v.eta<best.eta-50)){best=v;return true}return false};
  if(!best){
   for(let a=Math.max(0,input.length-7);a<input.length-1;a++){
    for(const dt of [-10,-5,-3,-2,-1,-.5,.5,1,2,3,5,10]){
     const c=input.map(x=>({...x}));c[a].m+=dt;if(c[a].m>0)tryPlan(c);
    }
    if(o.cancel?.())return;await new Promise(r=>setTimeout(r,0));
   }
  }
  if(!best)return;
  await consider(best,id+'-initial');
  // Full simulation of paired turn-time transfers, including nonadjacent orders.
  const clone=()=>best.plan.map(c=>({...c}));
  for(const dt of [30,15,7.5,3,1,.25]){
   if(o.cancel?.())return;
   const n=best.plan.length;
   for(let a=Math.max(0,n-10);a<n-1;a++){
    for(let b=a+1;b<n;b++)for(const d of [-dt,dt]){
     const c=clone();if(!c[a]||!c[b]||c[a].m+d<=.1||c[b].m-d<=.1)continue;c[a].m+=d;c[b].m-=d;tryPlan(c);
    }
    for(const da of [-2,-1,1,2]){
     const c=clone();if(!c[a])continue;c[a].s+=da;if(c[a].mode==='HDG')c[a].s=norm(c[a].s);else if(Math.abs(c[a].s)>180)continue;tryPlan(c);
    }
    if(a>=n-5&&o.steeringMode!=='heading')for(const s of [-35,35,-109,-110,109,110,-150,150,-180,180]){
     const c=clone();if(!c[a])continue;c[a]={...c[a],mode:'TWA',s};tryPlan(c);
    }
    if(o.cancel?.())return;await new Promise(r=>setTimeout(r,0));
   }
   if(o.steeringMode!=='heading')for(const s of [-35,35,-34,34,-109,-110,109,110,-150,150,-180,180,111,-111,108,112]){
    const c=clone();c[c.length-1]={...c.at(-1),mode:'TWA',s};tryPlan(c);
   }
   await consider(best,id+'-'+dt);
   progress({phase:'whale-turn-polish',pass:1,totalPasses:1,tested:count,remaining:0,frontier:0,leg:0});
  }
 }
 const profiles=[
  {fraction:.72,id:'suffix-wide',step:15,bin:.10,keep:5},
  {fraction:.78,id:'suffix-dense',step:10,bin:.06,keep:6},
 ];
 const tasks=profiles.flatMap(({fraction,...profile})=>{
  const t=origin.time+Math.round(hours*fraction)*H,idx=seed.path.findIndex(p=>p.time>=t);
  if(idx<1||idx>=seed.path.length-1)return [];
  const prefix=seed.path.slice(0,idx+1);
  return [{t,prefix,start:prefix.at(-1),goal,leg:0,profile:{...profile,vmg:true,vmgWeight:.04,rotated:true,extra:true}}];
 });
 const raw=await searchBatch(tasks.map(({start,goal,leg,profile})=>({start,goal,leg,profile})),o,config);
 for(const [i,{t,prefix,profile}] of tasks.entries()){
  if(o.cancel?.())return seed;
  try{
   const r=raw[i];
   if(!r?.reached||!r.path?.length){trials.push({id:profile.id,reached:false});continue;}
   const path=[...prefix,...r.path.slice(1)];
   trials.push({id:profile.id,rawEta:path.at(-1).time,tested:r.tested});
   if(path.at(-1).time>=baseEta+30*M)continue;
   await polish(schedule(path),profile.id);
   if(o.steeringMode!=='heading')await polish(schedule(path,t),profile.id+'-twa');
  }catch(e){trials.push({id:profile.id,error:String(e?.message??e)});}
 }
 if(o.cancel?.())return seed;
 return {...winner,whaleSuffix:{status:winner===seed?'retained':'adopted',baselineEta:baseEta,savedMs:baseEta-eta(winner),tested:count,verified,trials,replayCache:cache.stats(),elapsedMs:Date.now()-started}};
}

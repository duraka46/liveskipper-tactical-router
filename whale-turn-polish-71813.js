import {makeReplayCache} from './whale-replay-cache-71808.js';
// Fixed-work, whale next-gate schedule improvement. All trials use the
// existing whole-degree execution kernel and independent command audit.
// No seeds are embedded; the input is the fastest verified current path.
import {displayedGroups} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {distance,gateFraction,gatePoint,sailingBearing,targetPosition,integrateCommand,norm,diff,R} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time;
const allowed=o=>o?.whaleNextGate===true&&o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&o.targets[0].type==='gate';
const key=c=>c.mode+':'+c.s;
function compact(p){
 const a=[];for(const c of p){if(c.m<=0)continue;if(a.length&&key(a.at(-1))===key(c))a.at(-1).m+=c.m;else a.push({...c});}return a;
}
function schedule(path){return displayedGroups(path).map(g=>({mode:g.mode,s:g.mode==='TWA'?path[g.first].signed:path[g.first].hdg,m:(g.end.time-g.start.time)/M}));}
export async function polishWhaleGate(seed,o,{progress=()=>{},minimumMarginNM=.2}={}){
 if(!allowed(o)||o.cancel?.()||!o.wind||o.avoid&&!o.land||seed?.partial||!seed?.path?.at(-1)?.finished)return seed;
 if(!(await verifyFinal(seed,o)).checked)return seed;
 const started=Date.now(),origin=seed.path[0],goal=o.targets[0],baseEta=eta(seed),deadline=Math.min(o.maxTime,baseEta+30*M),width=distance(goal.a,goal.b);
 let count=0,verified=0,winner=seed;
 const cache=makeReplayCache(origin);
 function replay(input,margin,trace=false){
  if(o.cancel?.())return null;
  count++;const plan=compact(input);let p=origin,path=trace?[origin]:null,total=0;
  let i=0,node=null;
  if(!trace){const saved=cache.resume(plan);i=saved.i;node=saved.node;p=saved.p;total=saved.total;}
  for(;i<plan.length;i++){
   const c=plan[i],last=i===plan.length-1,w=o.wind(p.lat,p.lon,p.time);
   if(!w||p.time>=deadline)return null;
   let cmd={mode:c.mode,h:c.mode==='TWA'?(p.mode==='TWA'&&p.signed===c.s?p.actualHdg:norm(Math.round(w.twd-c.s))):norm(c.s),signed:c.mode==='TWA'?c.s:undefined};
   let z=integrateCommand(p,cmd,last?(deadline-p.time)/M:Math.min(c.m,(deadline-p.time)/M),o.wind,o.boat,o.land,goal,trace);
   // If a timing perturbation misses the finite gate, consider actual whole
   // degree final headings aimed at different points inside the gate.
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
 async function auditBest(best,margin){
  if(!best||best.eta>=eta(winner)-1||o.cancel?.())return;
  const z=replay(best.plan,margin,true);if(!z||z.eta>=eta(winner)-1)return;
  const result={path:z.path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
  const a=await verifyFinal(result,o);if(a.checked){verified++;winner={...result,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit};}
 }
 const phases=[{margin:minimumMarginNM,passes:[[15,1],[5,1],[2,1]],checkpoint:8},{margin:minimumMarginNM,passes:[[30,2],[15,1],[10,1],[5,1],[3,1],[1,1],[.5,1]],checkpoint:16}];
 let pass=0;
 for(const {margin,passes,checkpoint} of phases){
  let best=replay(schedule(winner.path),margin);if(!best)continue;
  for(const [dt,da] of passes){
   ++pass;progress({phase:'whale-turn-polish',pass,totalPasses:10,tested:count,remaining:0,frontier:0,leg:0});
   for(let j=0;j<best.plan.length-1;j++){
    if(o.cancel?.())return seed;
    const p=best.plan;
    // Transfer time between adjacent orders, preserving their combined
    // duration. Change angles independently to exploit steep whale polars.
    for(const delta of [-dt,dt]){
     if(p[j].m+delta<2||p[j+1].m-delta<2)continue;
     const c=p.map(x=>({...x}));c[j].m+=delta;c[j+1].m-=delta;
     const v=replay(c,margin);if(v&&v.eta<best.eta-500)best=v;
    }
    for(const delta of [-da,da]){
     const c=best.plan.map(x=>({...x}));c[j].s+=delta;
     if(c[j].mode==='HDG')c[j].s=norm(c[j].s);else if(Math.abs(c[j].s)>180)continue;
     const v=replay(c,margin);if(v&&v.eta<best.eta-500)best=v;
    }
    if(j%checkpoint===checkpoint-1){await auditBest(best,margin);await new Promise(r=>setTimeout(r,0));}
   }
   await auditBest(best,margin);
   await new Promise(r=>setTimeout(r,0));
  }
 }
 if(o.cancel?.())return seed;
 return {...winner,whaleTurnPolish:{status:winner===seed?'retained':'adopted',tested:count,verified,baselineEta:baseEta,savedMs:baseEta-eta(winner),replayCache:cache.stats(),elapsedMs:Date.now()-started}};
}

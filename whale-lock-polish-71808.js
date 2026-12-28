import {makeReplayCache} from './whale-replay-cache-71808.js';
// Whale-only long TWA consolidation. A candidate may initially be slower
// after merging headings; jointly re-optimize its turns before judging it.
// Adopt only an independently verified earlier crossing of the same gate.
import {whaleGateMode} from './whale-next-gate-71794.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {distance,gateFraction,gatePoint,sailingBearing,targetPosition,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time,key=c=>c.mode+':'+c.s;
function compact(plan){
 const a=[];for(const c of plan){if(c.m<=0)continue;if(a.length&&key(a.at(-1))===key(c))a.at(-1).m+=c.m;else a.push({...c});}return a;
}
export async function polishWhaleLocked(seed,o,{progress=()=>{}}={}){
 if(!whaleGateMode(o)||o.steeringMode==='heading'||o.cancel?.()||!o.wind||o.avoid&&!o.land||seed?.partial||!seed?.path?.at(-1)?.finished)return seed;
 const origin=seed.path[0],baseEta=eta(seed);
 if(baseEta-origin.time<8*60*M)return seed;
 let converted=0;
 const plan=displayedGroups(seed.path).map(g=>{
  const p=seed.path[g.first],m=(g.end.time-g.start.time)/M;
  if(g.mode==='HDG'&&Number.isFinite(p.twd)){
   const angle=norm(p.twd-(p.actualHdg??p.hdg)+180)-180;
   const peak=[-35,35,-110,110,-180].reduce((a,b)=>diff(angle,a)<diff(angle,b)?a:b);
   if(diff(angle,peak)<=2){converted++;return {mode:'TWA',s:peak,m};}
  }
  return {mode:g.mode,s:g.mode==='TWA'?p.signed:p.hdg,m};
 });
 if(!converted||!(await verifyFinal(seed,o)).checked)return seed;
 const start=Date.now(),goal=o.targets[0],width=distance(goal.a,goal.b),margin=Math.min(.30,width*.1),deadline=Math.min(o.maxTime,baseEta+30*M);
 let count=0,verified=0,winner=seed;const trials=[];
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
    const done=z.finish&&j===z.samples.length-1,previous=path.at(-1);
    path.push({...x,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:x.hdg,leg:0,total:total+x.nm,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(previous,targetPosition(previous,goal)))*R)});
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
 let best=replay(plan);
 const tryPlan=c=>{const v=replay(c);if(v&&(!best||v.eta<best.eta-50)){best=v;return true}return false};
 if(!best){
  for(let a=Math.max(0,plan.length-7);a<plan.length-1;a++){
   for(const dt of [-10,-5,-3,-2,-1,-.5,.5,1,2,3,5,10]){
    const c=plan.map(x=>({...x}));c[a].m+=dt;if(c[a].m>0)tryPlan(c);
   }
   if(o.cancel?.())return seed;await new Promise(r=>setTimeout(r,0));
  }
 }
 if(!best)return {...seed,whaleLockedPolish:{status:'retained',baselineEta:baseEta,savedMs:0,converted,tested:count,verified,trials,replayCache:cache.stats(),elapsedMs:Date.now()-start}};
 const firstEta=best.eta;
 await consider(best,'initial');
 const clone=()=>best.plan.map(c=>({...c}));
 let pass=0;
 for(const dt of [30,15,7.5,3,1,.25,15,5,1,.25]){
  if(o.cancel?.())return seed;
  const n=best.plan.length;
  for(let a=Math.max(0,n-15);a<n-1;a++){
   for(let b=a+1;b<n;b++)for(const d of [-dt,dt]){
    const c=clone();if(!c[a]||!c[b]||c[a].m+d<=.1||c[b].m-d<=.1)continue;c[a].m+=d;c[b].m-=d;tryPlan(c);
   }
   for(const da of [-2,-1,1,2]){
    const c=clone();if(!c[a])continue;c[a].s+=da;if(c[a].mode==='HDG')c[a].s=norm(c[a].s);else if(Math.abs(c[a].s)>180)continue;tryPlan(c);
   }
   if(a>=n-5)for(const s of [-35,35,-109,-110,109,110,-150,150,-180,180]){
    const c=clone();if(!c[a])continue;c[a]={...c[a],mode:'TWA',s};tryPlan(c);
   }
   if(o.cancel?.())return seed;await new Promise(r=>setTimeout(r,0));
  }
  for(const s of [-35,35,-34,34,-109,-110,109,110,-150,150,-180,180,111,-111,108,112]){
   const c=clone();c[c.length-1]={...c.at(-1),mode:'TWA',s};tryPlan(c);
  }
  await consider(best,'pass-'+ ++pass);
  progress({phase:'whale-turn-polish',pass,totalPasses:10,tested:count,remaining:0,frontier:0,leg:0});
 }
 if(o.cancel?.())return seed;
 return {...winner,whaleLockedPolish:{status:winner===seed?'retained':'adopted',baselineEta:baseEta,initialMergedEta:firstEta,savedMs:baseEta-eta(winner),converted,tested:count,verified,trials,replayCache:cache.stats(),elapsedMs:Date.now()-start}};
}

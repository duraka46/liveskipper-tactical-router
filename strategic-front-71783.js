import {distance,sailingBearing,gateFraction,gatePoint,norm,lonNorm,R,integrateCommand,targetPosition,routeRisk} from './core-71750.js';
import {repairExecutablePlan} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {replayArchived} from './stable-history-71761.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {challengeJointManeuvers,jointEligible} from './joint-maneuvers-71777.js';
const M=60000,eta=r=>r.path.at(-1).time;
const pos=p=>({lat:p.lat,lon:p.lon});
function interp(path,t){
 let lo=0,hi=path.length-1;while(lo<hi){const m=(lo+hi)>>1;if(path[m].time<t)lo=m+1;else hi=m;}
 if(!lo||t>=path[lo].time)return path[lo];const a=path[lo-1],b=path[lo],f=(t-a.time)/(b.time-a.time);
 return {...b,lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)};
}
function commandKey(c){return c.mode==='TWA'?'T'+c.signed:'H'+c.h;}
export async function searchLegFront(path,goal,q,{margin=0,progress=()=>{},step=60,span=25,grid=.8,headingStep=4,secondState=true}={}){
 const init=path[0],end=path.at(-1),width=distance(goal.a,goal.b),land=q.avoid?q.land:null;
 let front=[{...init,total:0,parent:null}],crosses=[],trials=0,layers=0,firstETA=Infinity;
 const deadline=Math.min(q.maxTime,end.time+120*M);
 let maxBands=0,extreme=[0,0];
 while(front.length&&front[0].time<Math.min(deadline,firstETA+45*M)){
  if(q.cancel?.())return {routes:[],report:{cancelled:true}};
  const t=front[0].time,remaining=Math.min(...front.map(p=>distance(p,targetPosition(p,goal))));
  const dt=Math.min(remaining<8?10:remaining<25?30:step,(deadline-t)/M);
  if(dt<=0)break;
  const ref=interp(path,t+dt*M),here=interp(path,t),before=interp(path,Math.max(init.time,t-30*M)),after=interp(path,Math.min(end.time,t+dt*M+30*M));
  const tangent=distance(before,after)>.01?sailingBearing(before,after):sailingBearing(here,end),h0=Number.isFinite(ref.actualHdg)?ref.actualHdg:tangent;
  let buckets=new Map();
  for(const p of front){
   const w=q.wind(p.lat,p.lon,p.time);if(!w)continue;
   const commands=new Map(),add=(mode,h,signed)=>{if(!Number.isFinite(h))return;const c={mode,h:norm(Math.round(h)),signed};commands.set(commandKey(c),c);};
   for(let off=-36;off<=36;off+=headingStep){add('HDG',h0+off);if(q.steeringMode==='auto'){const a=Math.round(lonNorm(w.twd-h0-off));if(Math.abs(a)>=q.boat.dead&&Math.abs(a)<180)add('TWA',w.twd-a,a);}}
   for(const h of [h0,tangent,sailingBearing(p,ref),sailingBearing(p,gatePoint(goal,.5)),sailingBearing(p,gatePoint(goal,.98)),sailingBearing(p,gatePoint(goal,.02))])for(const d of [-2,0,2])add('HDG',h+d);
   if(p.command)add(p.command.mode,p.command.h,p.command.signed);
   for(const c of commands.values()){
    trials++;const z=integrateCommand(p,c,dt,q.wind,q.boat,land,goal,false);if(!z?.last)continue;
    const node={lat:z.lat,lon:z.lon,time:z.time,total:p.total+z.nm,parent:p,command:c,duration:dt,finish:z.finish};
    if(z.finish){const f=gateFraction(z,goal);if(Math.min(f,1-f)*width+1e-8<margin)continue;crosses.push(node);firstETA=Math.min(firstETA,node.time);continue;}
    const r=distance(ref,z),angle=lonNorm(sailingBearing(ref,z)-tangent)*R,side=r*Math.sin(angle),along=r*Math.cos(angle);
    // Keep distinct cross-track positions even if temporarily behind.
    if(Math.abs(side)>span)continue;
    const key=Math.round(side/grid),row=buckets.get(key)||[];
    const score=along;row.push({node,score,side});buckets.set(key,row);
   }
  }
  front=[];for(const row of buckets.values()){
   row.sort((a,b)=>b.score-a.score);front.push(row[0].node);extreme=[Math.min(extreme[0],row[0].side),Math.max(extreme[1],row[0].side)];
   // Independent second state when physically apart in the same band.
   const second=row.find(x=>distance(x.node,row[0].node)>grid*.65&&x.score>row[0].score-grid*1.25);if(secondState&&second)front.push(second.node);
  }
  maxBands=Math.max(maxBands,buckets.size);
  layers++;if(layers%2===0){progress({phase:'strategic-front',stage:'front',tested:layers,total:Math.ceil((end.time-init.time)/(step*M)),bands:buckets.size,trials});await new Promise(r=>setTimeout(r,0));}
 }
 // Preserve multiple gate crossings, not just the first boat to the line.
 crosses.sort((a,b)=>a.time-b.time);const seen=new Set(),routes=[];
 // Add the fastest candidate in each of eight gate sections before filling
 // with the fastest remaining crossings. The original search is preserved
 // independently and remains the incumbent throughout this extra pass.
 const regional=[],zones=new Set();
 for(const a of crosses){const k=Math.min(7,Math.max(0,Math.floor(gateFraction(a,goal)*8)));if(!zones.has(k)){zones.add(k);regional.push(a);}}
 for(const a of [...regional,...crosses]){const k=Math.round(gateFraction(a,goal)*60);if(seen.has(k))continue;seen.add(k);
  const stack=[];for(let p=a;p.parent;p=p.parent)stack.push(p);stack.reverse();
  // Avoid merging commands: integration interval resets at each command.
  // Consecutive identical commands may merge in the independent audit; only
  // accept a trajectory whose reconstructed commands actually replay.
  const commands=[];for(const n of stack){const last=commands.at(-1);if(last&&commandKey(last.c)===commandKey(n.command))last.d+=n.duration;else commands.push({c:n.command,d:n.duration});}
  let p={...init,total:0},out=[p],valid=true;
  for(let i=0;i<commands.length;i++){
   const {c,d}=commands[i],z=integrateCommand(p,c,d,q.wind,q.boat,land,goal,true);
   if(!z?.samples?.length||z.finish!==(i===commands.length-1)){valid=false;break;}
   for(const [j,x] of z.samples.entries())out.push({...x,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:x.hdg,leg:0,total:p.total+x.nm,finished:z.finish&&j===z.samples.length-1,gateCrossed:z.finish&&j===z.samples.length-1});
   p=out.at(-1);
  }
  if(!valid||Math.min(gateFraction(p,goal),1-gateFraction(p,goal))*width+1e-8<margin)continue;
  const r={path:out,partial:false,completedLegs:1,remaining:0,iso:[]};routes.push(r);if(routes.length>=16)break;
 }
 return {routes,report:{layers,trials,maxBands,extreme,crossings:crosses.length,firstETA:Number.isFinite(firstETA)?firstETA:null,stepMinutes:step,spanNM:span,gridNM:grid}};
}
export async function challengeStrategicFront(base,q,config={}){
 if(!jointEligible(base,q)||(eta(base)-base.path[0].time)<3*3600000)return base;
 const begun=performance.now(),marks=base.path.map((x,i)=>x.finished?i:-1).filter(i=>i>0),margins=gateMarginRequirements(base,q);
 if(marks.length!==q.targets.length)return base;
 const report={status:'retained',baselineEta:eta(base),selectedEta:eta(base),savedMs:0,legs:[]};let winner=base;
 const gateOK=x=>{const c=x.path.filter(p=>p.finished);return c.length===q.targets.length&&c.every((p,i)=>{const g=q.targets[i],f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b)+1e-8>=margins[i];});};
 async function offer(x){
  if(q.cancel?.()||eta(x)>=eta(winner)-1||!gateOK(x))return false;
  const audit=await verifyFinal(x,q);if(!audit.checked)return false;
  winner={...base,path:x.path,partial:false,completedLegs:x.completedLegs,remaining:0,iso:[],risk:routeRisk(x.path,q.wind,q.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,deltaMs:eta(x)-eta(base)}};
  return true;
 }
 // Rebase subsequent legs on the actual winning crossing, not on the
 // original crossing. This permits combining two independent improvements.
 for(let leg=0;leg<q.targets.length;leg++){
  if(q.cancel?.())return base;
  const ref=winner,ends=ref.path.map((x,i)=>x.finished?i:-1).filter(i=>i>0);
  const index=leg?ends[leg-1]:0,end=ends[leg],hours=(ref.path[end].time-ref.path[index].time)/3600000;
  if(hours<3)continue;
  const original=ref.path.slice(index,end+1),goal=q.targets[leg];
  const span=1.6*Math.min(hours>=48?75:35,Math.max(8,distance(original[0],original.at(-1))*.13));
  const {routes,report:scan}=await searchLegFront(original,goal,q,{margin:margins[leg],step:hours>=60?120:hours>=36?90:hours>=15?60:30,span,grid:hours>=15?Math.max(.8,span/43.75):.5,progress:config.progress});
  const row={leg:leg+1,...scan,candidates:[]};report.legs.push(row);config.progress?.({phase:'strategic-front',stage:'replay',tested:leg+1,total:q.targets.length});
  const candidates=[];
  for(const one of routes){
   if(q.cancel?.())return base;
   const cross=one.path.at(-1),prefix=[...ref.path.slice(0,index+1),...one.path.slice(1).map(x=>({...x,leg,total:x.total+(ref.path[index].total??0)}))];
   let full={path:prefix,partial:false,completedLegs:q.targets.length,remaining:0,iso:[]};
   if(leg<q.targets.length-1){
    const shift=cross.time-ref.path[end].time,sub={...q,start:pos(cross),departure:cross.time,targets:q.targets.slice(leg+1)};
    const tailSeed={path:[{...pos(cross),time:cross.time,total:0},...ref.path.slice(end+1).map(x=>({...x,leg:x.leg-leg-1,time:x.time+shift,total:x.total-ref.path[end].total}))],partial:false,completedLegs:sub.targets.length,remaining:0,iso:[]};
    let tail=null;try{tail=await replayArchived(tailSeed,sub,false)??await repairExecutablePlan(tailSeed,{...sub,etaFirst:true},{wide:true});}catch{}
    if(!tail){row.candidates.push({gateEta:cross.time,status:'tail-failed'});continue;}
    full.path.push(...tail.path.slice(1).map(x=>({...x,leg:x.leg+leg+1,total:x.total+prefix.at(-1).total})));
   }
   const audit=await verifyFinal(full,q);
   if(!audit.checked){row.candidates.push({gateEta:cross.time,eta:eta(full),status:'audit-failed',reason:audit.reason});continue;}
   full.commandAudit=audit;candidates.push(full);row.candidates.push({gateEta:cross.time,eta:eta(full),status:'verified'});
  }
  candidates.sort((a,b)=>eta(a)-eta(b));
  // Every verified complete candidate may win. Jointly refine the fastest
  // safe candidate, or the fastest audited one if none meets the clearance.
  for(const candidate of candidates)await offer(candidate);
  const seed=candidates.find(gateOK)??candidates[0];
  if(seed){
   let r=seed;try{r=await challengeJointManeuvers(seed,q,{...config,minimumGateMargins:margins,scenarios:[]});}catch(e){row.polishError=String(e?.message??e);}
   await offer(r);
   row.candidates.push({seedEta:eta(seed),polishedEta:eta(r),polish:r.jointManeuvers??null});
  }
 }
 if(q.cancel?.())return base;
 if(winner!==base){delete winner.stability;delete winner.precision;}
 report.status=winner===base?'retained':'adopted';report.selectedEta=eta(winner);report.savedMs=eta(base)-eta(winner);report.elapsedMs=Math.round(performance.now()-begun);
 return {...winner,strategicFront:report};
}

// Final, bounded steering-mode challenger. A simpler plan must be physically
// re-sailed, preserve gate margins and reach the finish no later. Never change
// explicit heading-only / TWA-only settings or the Whale-specific solver.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {distance,norm,lonNorm,gatePoint,gateFraction,sailingBearing,routeRisk} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function modeSwitches(path){
 const g=displayedGroups(path);
 return g.slice(1).filter((x,i)=>x.leg===g[i].leg&&x.mode!==g[i].mode).length;
}
export async function simplifyModeHolds(base,o,{progress=()=>{},maxTrials=450}={}){
 if(!base?.commandAudit?.checked||base.partial||o.steeringMode!=='auto'||o.boat?.name==='Xmas Whale'||o.tacticalOptimizer===false||o.cancel?.()||!o.targets?.length||o.targets.some(g=>g.type!=='gate')||o.avoid&&!o.land)return base;
 const begun=performance.now(),before=modeSwitches(base.path);
 if(!before)return base;
 const groups=displayedGroups(base.path),marks=base.path.filter(p=>p.finished);
 if(groups.length>100||marks.length!==o.targets.length)return base;
 const widths=o.targets.map(g=>distance(g.a,g.b)),margins=gateMarginRequirements(base,o),fractions=marks.map((p,i)=>gateFraction(p,o.targets[i]));
 if(widths.some(w=>w<=0))return base;
 const plan=groups.map(g=>({leg:g.leg,mode:g.mode,h:Math.round(base.path[g.first].hdg),signed:Math.round(base.path[g.first].signed??0),mins:(g.end.time-g.start.time)/M,final:!!g.end.finished,first:g.first,last:g.last,start:g.start,end:g.end}));
 const report={status:'retained',before,after:before,tested:0,valid:0,verified:0,baselineEta:eta(base),selectedEta:eta(base),savedMs:0};
 const {run:integral}=createIntegralCache(o.wind,o.boat,o.land,o.targets);
 const switches=p=>p.slice(1).filter((x,i)=>x.leg===p[i].leg&&x.mode!==p[i].mode).length;
 const command=(p,a)=>a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:norm(Math.round(o.wind(p.lat,p.lon,p.time).twd-a.signed))}:{mode:'HDG',h:norm(Math.round(a.h))};
 function replay(p0,trace=false){
  if(!trace){if(report.tested>=maxTrials)return null;report.tested++;}
  let p={...base.path[0]},path=trace?[p]:null,total=0,commands=0,leg=0;
  for(const a of p0){
   if(o.cancel?.()||a.leg!==leg||!o.wind(p.lat,p.lon,p.time))return null;
   let c=command(p,a),z,mins=a.mins,goal=o.targets[leg];
   if(a.final){
    const f=fractions[leg],w=widths[leg],m=margins[leg]/w,aim=gatePoint(goal,clamp(f,m,1-m));
    mins=Math.min((o.maxTime-p.time)/M,Math.max(a.mins+60,distance(p,aim)/3*60+45));
    const cs=[c],heads=new Set(),wind=o.wind(p.lat,p.lon,p.time);
    for(const v of [f,clamp(f,m,1-m),clamp(f-.02,m,1-m),clamp(f+.02,m,1-m)]){
     const h=sailingBearing(p,gatePoint(goal,v));
     for(const hh of [Math.floor(h),Math.ceil(h),Math.round(h-1),Math.round(h+1)])heads.add(norm(hh));
    }
    for(const h of heads){
     if(a.mode==='HDG')cs.push({mode:'HDG',h});
     else{const signed=Math.round(lonNorm(wind.twd-h));if(Math.abs(signed)<=179)cs.push(command(p,{mode:'TWA',signed}));}
    }
    let best=null,seen=new Set();
    for(const cc of cs){
     const key=cc.mode==='TWA'?'T'+cc.signed:'H'+cc.h;if(seen.has(key))continue;seen.add(key);
     const r=integral(p,cc,mins,goal,false);if(!r?.finish)continue;
     const ff=gateFraction(r,goal);if(Math.min(ff,1-ff)*w+1e-8<margins[leg])continue;
     // Keep the passage in its original tactical neighborhood.
     const score=r.time+(leg<o.targets.length-1?Math.abs(ff-f)*w*90000:0);
     if(!best||score<best.score)best={r,cc,score};
    }
    if(!best)return null;c=best.cc;z=trace?integral(p,c,mins,goal,true):best.r;
   }else{
    if(mins<=.001||p.time+mins*M>o.maxTime+1)return null;
    z=integral(p,c,mins,goal,trace);
   }
   if(!z?.last||!!z.finish!==a.final)return null;
   commands++;
   if(trace)for(const [i,x] of z.samples.entries()){
    const done=z.finish&&i===z.samples.length-1;
    path.push({...x,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:x.hdg,leg,total:total+x.nm,finished:done,gateCrossed:done,buoy:done&&!!goal.buoy,commands,lastTurn:p.time});
   }
   total+=z.nm;p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg,total};
   if(a.final)leg++;
  }
  if(leg!==o.targets.length||p.time>o.maxTime+1)return null;
  if(!trace)report.valid++;
  return {eta:p.time,path,plan:p0};
 }
 // Prefer eliminating short isolated mode islands, or making a small,
 // coherent same-tack window a single sustained order.
 function windows(p){
  const out=[];
  for(let i=0;i<p.length;i++){
   const a=p[i],prev=p[i-1],next=p[i+1];
   for(let j=i;j<Math.min(p.length,i+5);j++){
    if(p[j].leg!==a.leg)break;
    const run=p.slice(i,j+1),minutes=run.reduce((s,x)=>s+x.mins,0);
    if(minutes>360)break;
    for(const mode of ['HDG','TWA']){
     if(run.every(x=>x.mode===mode))continue;
     if(!((prev?.leg===a.leg&&prev.mode===mode)||(p[j+1]?.leg===a.leg&&p[j+1].mode===mode)||run.some(x=>x.mode===mode)))continue;
     const trial=p.map((x,k)=>k>=i&&k<=j?{...x,mode}:x),gain=switches(p)-switches(trial);
     if(gain<=0)continue;
     // Don't merge across a large tack/gybe: mode conversion can preserve
     // separate headings, while a single hold must be a coherent direction.
     const spread=Math.max(...run.map(x=>Math.abs(lonNorm(sailingBearing(a.start,a.end)-sailingBearing(x.start,x.end)))));
     out.push({i,j,mode,gain,minutes,merge:spread<=15});
    }
   }
  }
  return out.sort((a,b)=>b.gain-a.gain||a.minutes-b.minutes||a.i-b.i||a.j-b.j||a.mode.localeCompare(b.mode)).slice(0,22);
 }
 function converted(a,mode,delta=0){
  if(a.mode===mode)return {...a};
  const h=sailingBearing(a.start,a.end),mid=base.path[Math.floor((a.first+a.last)/2)],w=o.wind(mid.lat,mid.lon,mid.time);
  return {...a,mode,h:norm(Math.round(h+delta)),signed:clamp(Math.round(lonNorm((w?.twd??mid.twd)-h)+delta),-179,179)};
 }
 let incumbent=base,current=plan;
 for(let pass=0;pass<4&&report.tested<maxTrials;pass++){
  let best=null,passEnd=Math.min(maxTrials,report.tested+Math.max(80,Math.floor(maxTrials/3)));
  for(const v of windows(current)){
   const take=current.slice(v.i,v.j+1);
   for(const merge of v.merge&&take.length>1?[true,false]:[false]){
    for(const dh of [0,-1,1,-2,2]){
     for(const dt of [0,-2,2]){
      if(report.tested>=passEnd||o.cancel?.())break;
      let mid=take.map(a=>converted(a,v.mode,dh));
      if(merge){const a={...take[0],end:take.at(-1).end,last:take.at(-1).last,mins:v.minutes,final:take.at(-1).final,mode:take[0].mode};mid=[converted({...a,mode:a.mode===v.mode?(v.mode==='HDG'?'TWA':'HDG'):a.mode},v.mode,dh)];}
      if(!mid.at(-1).final)mid[mid.length-1]={...mid.at(-1),mins:mid.at(-1).mins+dt};
      const p=[...current.slice(0,v.i),...mid,...current.slice(v.j+1)];
      if(switches(p)>=switches(current)||p.length>current.length)continue;
      const r=replay(p);if(!r||r.eta>eta(incumbent))continue;
      if(!best||switches(p)<switches(best.plan)||switches(p)===switches(best.plan)&&r.eta<best.eta)best=r;
     }
    }
   }
   if(report.tested%32<8){progress({phase:'mode-holds',tested:report.tested,total:maxTrials});await new Promise(r=>setTimeout(r,0));}
   if(report.tested>=passEnd||o.cancel?.())break;
  }
  if(!best||o.cancel?.())break;
  const z=replay(best.plan,true);
  if(!z?.path||z.eta>eta(incumbent)||modeSwitches(z.path)>=modeSwitches(incumbent.path))break;
  const candidate={path:z.path,partial:false,completedLegs:o.targets.length,remaining:0};
  const audit=await verifyFinal(candidate,o);
  if(!audit.checked)break;
  report.verified++;current=best.plan;
  incumbent={...incumbent,...candidate,iso:[],risk:routeRisk(z.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-eta(base)}};
 }
 if(o.cancel?.())return base;
 report.status=incumbent===base?'retained':'adopted';report.after=modeSwitches(incumbent.path);report.selectedEta=eta(incumbent);report.savedMs=eta(base)-eta(incumbent);report.elapsedMs=Math.round(performance.now()-begun);
 return {...incumbent,modeHolds:report};
}

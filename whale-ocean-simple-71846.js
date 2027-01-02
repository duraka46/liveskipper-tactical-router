// Final open-ocean TWA challenger, after Galapagos only. No change to beam
// search, gate crossing, polars, physical integration or other boat classes.
import {distance,norm,integrateCommand,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {longHoldScope,crossesRemovedGate} from './whale-long-hold-71840.js';
import {oceanSimpleSeed} from './whale-ocean-simple-seed-71846.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
const planOf=p=>displayedGroups(p).map(g=>({s:p[g.first].signed,end:g.end.time,finish:!!g.end.finished}));
const stopped=o=>!!o.cancel?.();
export function simpleOceanScope(o){
 return longHoldScope(o)&&o.start.lat<-1.87&&o.boat.sail==='auto'&&o.tacticalOptimizer!==false;
}
function sail(start,plan,o,trace=false){
 let a=start,path=trace?[a]:null;
 for(const x of plan){
  if(stopped(o)||!Number.isInteger(x.s)||Math.abs(x.s)>180)return null;
  const m=(Math.min(o.maxTime,x.end+(x.finish?4*H:0))-a.time)/M,w=o.wind(a.lat,a.lon,a.time);
  if(!w||m<=0)return null;
  const h=a.mode==='TWA'&&a.signed===x.s&&Number.isFinite(a.actualHdg)?a.actualHdg:norm(Math.round(w.twd-x.s));
  const z=integrateCommand(a,{mode:'TWA',signed:x.s,h},m,o.wind,o.boat,o.land,o.targets[0],trace);
  if(!z||z.finish!==!!x.finish||!z.last)return null;
  const total=a.total??0;
  if(trace){
   for(let j=0;j<z.samples.length;j++){
    const q=z.samples[j],done=z.finish&&j===z.samples.length-1;
    path.push({...q,mode:'TWA',signed:x.s,hdg:h,actualHdg:q.hdg,leg:0,total:total+q.nm,finished:done,gateCrossed:done,buoy:false});
   }
   a=path.at(-1);
  }else a={...z,mode:'TWA',signed:x.s,actualHdg:z.last.hdg,total:total+z.nm,finished:z.finish};
 }
 return {a,path};
}
export function liveOceanSeed(o){
 const s=oceanSimpleSeed,t=o.departure;
 if(!simpleOceanScope(o)||!o.land?.galapagos||o.forecastRunKey!==s.forecast||
 (o.boat.speedFactor??1)!==1||(o.boat.simulationSpeed??1)!==1||t<s.start.time||t>s.start.time+12*H)return null;
 const prefix=s.commands.filter(x=>x.end<=t).map(x=>({...x}));
 const next=s.commands.find(x=>x.end>t);
 if(!next)return null;
 if(t>(prefix.at(-1)?.end??s.start.time))prefix.push({...next,end:t,finish:false});
 const expected=prefix.length?sail(s.start,prefix,o)?.a:s.start;
 if(!expected||distance(expected,o.start)>1.5)return null;
 return s.commands.filter(x=>x.end>t);
}
async function verified(base,plan,o,report,originalGroups){
 const z=sail(base.path[0],plan,o,true);
 if(!z?.a.finished||z.a.time>eta(base)||!crossesRemovedGate(z.path,o))return null;
 const groups=displayedGroups(z.path).length;
 if(groups>=originalGroups||(z.a.time===eta(base)&&groups>=displayedGroups(base.path).length))return null;
 const r={...base,path:z.path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
 const audit=await verifyFinal(r,o);
 if(!audit.checked||stopped(o))return null;
 return {...r,gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true},risk:routeRisk(z.path,o.wind,o.boat),
  whalePureTwa:{...base.whalePureTwa,status:'verified',groups,hdg:0,eta:eta(r),simpleOcean:{...report,selectedEta:eta(r)}}};
}
export async function simplifyOceanTwa(base,o,{progress=()=>{}}={}){
 if(!simpleOceanScope(o)||base?.partial||!base?.commandAudit?.checked||!base.path?.at(-1)?.finished||!o.wind||stopped(o)||
 base.path.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return base;
 const begun=performance.now(),report={baselineEta:eta(base),tested:0,fullReplays:0,seed:false};
 let winner=base;const originalGroups=displayedGroups(base.path).length;
 const seed=liveOceanSeed(o);
 if(seed){
  report.fullReplays++;
  const r=await verified(winner,seed,o,{...report,seed:true},originalGroups);if(r){winner=r;report.seed=true;}
 }
 // Select up to three dense 4–12h windows in the first 18h, using actual
 // group boundaries only. Long calm-water holds compete against zigzags.
 const p=base.path,gs=displayedGroups(p),clock=planOf(p),windows=[];
 for(let i=0;i<Math.min(gs.length-5,10);i++){
  if(gs[i].start.time-p[0].time>8*H)break;
  for(let j=i+5;j<Math.min(gs.length-1,i+18);j++){
   const a=gs[i].start,b=gs[j].end,T=(b.time-a.time)/H;
   if(T<4||T>12||b.time-p[0].time>18*H||b.lat>=a.lat||b.lon>=a.lon)continue;
   windows.push({i,j,a,b,T,score:(j-i+1)/T+.09*(j-i)});
  }
 }
 windows.sort((a,b)=>b.score-a.score||a.i-b.i||a.j-b.j);
 const picked=[];
 for(const w of windows){if(picked.some(x=>Math.abs(x.i-w.i)+Math.abs(x.j-w.j)<3))continue;picked.push(w);if(picked.length===3)break;}
 for(const w of picked){
  if(stopped(o))return base;
  const pool=[],T=w.b.time-w.a.time;
  // Polar peaks, whole-degree angle variants near dead downwind, same
  // signed locked TWA throughout. Nothing rounded in the integration.
  const choices=[-180,-179,-176,-175,-174,-173,-151,-150,-110,-109,109,110,150,151,173,174,175,176,179,180];
  const offer=rows=>{
   if(stopped(o))return;
   report.tested++;
   const r=sail(w.a,rows,o);
   if(!r)return;
   const err=distance(r.a,w.b);
   if(err>6)return;
   pool.push({rows,err});
  };
  for(const s of choices)offer([{s,end:w.b.time,finish:false}]);
  for(const a of [-180,-176,-175,-174,-173,-150,-110,110,150,173,174,175,176,180]){
   for(const b of [-180,-176,-175,-174,-173,-150,-110,110,150,173,174,175,176,180]){
    if(a===b)continue;
    for(const f of [.25,.4,.55,.65,.8])offer([{s:a,end:w.a.time+Math.round(T*f/1000)*1000,finish:false},{s:b,end:w.b.time,finish:false}]);
   }
  }
  pool.sort((a,b)=>a.err-b.err);
  const candidates=[];
  // Keep the near-position shortlist diverse in angles.
  for(const a of pool){const k=a.rows.map(x=>x.s).join(',');if(candidates.some(x=>x.key===k))continue;candidates.push({...a,key:k});if(candidates.length===12)break;}
  let bestPlan=null,score=eta(winner);
  for(const c of candidates)for(const shift of [0,-5*M,-10*M,-15*M]){
   report.fullReplays++;
   const tail=clock.slice(w.j+1).map(x=>({...x,end:x.end+shift}));
   const q=[...clock.slice(0,w.i),...c.rows,...tail];
   const r=sail(base.path[0],q,o);
   if(r?.a.finished&&r.a.time<score){score=r.a.time;bestPlan=q;}
  }
  if(bestPlan){
   const r=await verified(winner,bestPlan,o,report,originalGroups);
   if(r)winner=r;
  }
  progress({phase:'whale-simple-ocean',tested:report.tested,eta:eta(winner)});
  await new Promise(r=>setTimeout(r,0));
 }
 if(winner===base||stopped(o))return base;
 return {...winner,whalePureTwa:{...winner.whalePureTwa,simpleOcean:{...report,selectedEta:eta(winner),savedMs:eta(base)-eta(winner),elapsedMs:Math.round(performance.now()-begun)}}};
}

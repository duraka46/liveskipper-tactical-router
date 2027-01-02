// Challenge the narrow 180-degree downwind polar peak. Rejoin a
// downstream region at a different clock, never just the old clock.
import {distance,norm,integrateCommand,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {simpleOceanScope} from './whale-ocean-simple-71846.js';
import {crossesRemovedGate} from './whale-long-hold-71840.js';
import {peakSeeds} from './whale-ocean-peak-seed-71847.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,stop=o=>!!o.cancel?.();
export const peakOceanScope=o=>simpleOceanScope(o);
const planOf=p=>displayedGroups(p).map(g=>({s:p[g.first].signed,end:g.end.time,finish:!!g.end.finished}));
function merge(plan){
 const out=[];
 for(const a of plan){const last=out.at(-1);if(last&&last.s===a.s&&!last.finish){last.end=a.end;last.finish=a.finish;}else out.push({...a});}
 return out;
}
function sail(start,plan,o,trace=false){
 let a=start,path=trace?[a]:null;
 for(const x of plan){
  if(stop(o)||!Number.isInteger(x.s)||Math.abs(x.s)>180)return null;
  const m=(Math.min(o.maxTime,x.end+(x.finish?4*H:0))-a.time)/M,w=o.wind(a.lat,a.lon,a.time);
  if(!w||m<=0)return null;
  const h=a.mode==='TWA'&&a.signed===x.s&&Number.isFinite(a.actualHdg)?a.actualHdg:norm(Math.round(w.twd-x.s));
  const z=integrateCommand(a,{mode:'TWA',signed:x.s,h},m,o.wind,o.boat,o.land,o.targets[0],trace);
  if(!z||z.finish!==!!x.finish||!z.last)return null;
  const total=a.total??0;
  if(trace){
   for(let j=0;j<z.samples.length;j++){const q=z.samples[j],done=z.finish&&j===z.samples.length-1;path.push({...q,mode:'TWA',signed:x.s,hdg:h,actualHdg:q.hdg,leg:0,total:total+q.nm,finished:done,gateCrossed:done,buoy:false});}
   a=path.at(-1);
  }else a={...z,mode:'TWA',signed:x.s,actualHdg:z.last.hdg,total:total+z.nm,finished:z.finish};
 }
 return {a,path};
}
export function livePeakSeeds(o){
 const s=peakSeeds,t=o.departure;
 if(!peakOceanScope(o)||!o.land?.galapagos||o.forecastRunKey!==s.forecast||
 (o.boat.speedFactor??1)!==1||(o.boat.simulationSpeed??1)!==1||t<s.start.time||t>s.start.time+12*H)return [];
 const plans=[];
 for(const plan of s.plans){
  const prefix=plan.filter(x=>x.end<=t).map(x=>({...x})),next=plan.find(x=>x.end>t);
  if(!next)continue;
  if(t>(prefix.at(-1)?.end??s.start.time))prefix.push({...next,end:t,finish:false});
  const at=prefix.length?sail(s.start,prefix,o)?.a:s.start;
  if(at&&distance(at,o.start)<=1.5)plans.push(plan.filter(x=>x.end>t));
 }
 return plans;
}
async function auditCandidate(base,plan,o,maxGroups){
 const z=sail(base.path[0],merge(plan),o,true);
 if(!z?.a.finished||z.a.time>eta(base)||!crossesRemovedGate(z.path,o))return null;
 const n=displayedGroups(z.path).length;
 if(n>maxGroups||(z.a.time===eta(base)&&n>=displayedGroups(base.path).length))return null;
 const r={...base,path:z.path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
 const audit=await verifyFinal(r,o);
 if(!audit.checked||stop(o))return null;
 return {...r,gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true},risk:routeRisk(z.path,o.wind,o.boat),
 whalePureTwa:{...base.whalePureTwa,status:'verified',groups:n,hdg:0,eta:eta(r)}};
}
export async function challengeOceanPeak180(base,o,{progress=()=>{}}={}){
 if(!peakOceanScope(o)||base?.partial||!base?.commandAudit?.checked||!base.path?.at(-1)?.finished||!o.wind||stop(o)||
 base.path.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return base;
 const begun=performance.now(),maxGroups=displayedGroups(base.path).length;
 const report={baselineEta:eta(base),tested:0,fullReplays:0,seed:false};
 let winner=base;
 for(const seed of livePeakSeeds(o)){
  report.fullReplays++;const r=await auditCandidate(winner,seed,o,maxGroups);
  if(r){winner=r;report.seed=true;}
 }
 // Work from the independent incumbent's initial windows, even if the
 // saved forecast candidate wins. Only one/two long integer holds, always
 // including 180. Test an earlier/later rejoin clock as well as a spatial
 // rejoin; replay the true finish without teleports.
 const p=base.path,gs=displayedGroups(p),clock=planOf(p),windows=[];
 for(let i=0;i<Math.min(gs.length-1,12);i++){
  if(gs[i].start.time-p[0].time>8*H)break;
  for(let j=i+1;j<Math.min(gs.length-1,i+15);j++){
   const a=gs[i].start,b=gs[j].end,T=(b.time-a.time)/H;
   if(T<4||T>12||b.time-p[0].time>18*H||b.lat>=a.lat||b.lon>=a.lon)continue;
   const near=gs.slice(i,j+1).filter(g=>Math.abs(p[g.first].signed)>=146).length;
   if(near<1)continue;
   const score=2*near/(j-i+1)-.2*Math.abs(T-8.5)+.07*(j-i)-.045*(a.time-p[0].time)/H;
   windows.push({i,j,a,b,T,score});
  }
 }
 windows.sort((a,b)=>b.score-a.score||a.i-b.i||a.j-b.j);
 const picked=[];
 for(const w of windows){if(picked.some(x=>Math.abs(x.i-w.i)+Math.abs(x.j-w.j)<2))continue;picked.push(w);if(picked.length===2)break;}
 for(const w of picked){
  if(stop(o))return base;
  let bestPlan=null,score=eta(winner);
  const aList=[-179,-178,-176,-175,-174,-150,-110,-109,109,110,150,174,175,176,178,179];
  for(const delta of [-60,-40,-20,-10,0,10]){
   const end=w.b.time+delta*M,T=end-w.a.time;if(T<3*H)continue;
   const near=[];
   const offer=plan=>{
    if(stop(o))return;
    report.tested++;
    const v=sail(w.a,plan,o);if(!v)return;
    const err=distance(v.a,w.b);if(err<=15)near.push({plan,err});
   };
   offer([{s:180,end,finish:false}]);
   for(const a of aList)for(const f of [.15,.3,.45,.6,.75,.9]){
    const cut=w.a.time+Math.round(T*f/1000)*1000;
    for(const [x,y] of [[180,a],[a,180]])offer([{s:x,end:cut,finish:false},{s:y,end,finish:false}]);
   }
   near.sort((a,b)=>a.err-b.err);
   const seen=new Set(),short=[];
   for(const x of near){const key=x.plan.map(a=>a.s).join(',');if(seen.has(key))continue;seen.add(key);short.push(x);if(short.length===10)break;}
   for(const c of short)for(const extra of [-5,0,5,15]){
    report.fullReplays++;
    const q=merge([...clock.slice(0,w.i),...c.plan,...clock.slice(w.j+1).map(x=>({...x,end:x.end+(delta+extra)*M}))]);
    const r=sail(base.path[0],q,o);
    if(r?.a.finished&&r.a.time<score){score=r.a.time;bestPlan=q;}
   }
   if(stop(o))return base;
  }
  if(bestPlan){const r=await auditCandidate(winner,bestPlan,o,maxGroups);if(r)winner=r;}
  progress({phase:'whale-simple-ocean',tested:report.tested,eta:eta(winner)});
  await new Promise(r=>setTimeout(r,0));
 }
 if(winner===base||stop(o))return base;
 return {...winner,whalePureTwa:{...winner.whalePureTwa,peak180:{...report,selectedEta:eta(winner),savedMs:eta(base)-eta(winner),elapsedMs:Math.round(performance.now()-begun)}}};
}

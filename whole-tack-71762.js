// Whole-tack search: merge successive same-side HDG/TWA holds before
// screening a dense turn-time and return-heading grid against the real gate.
// Independent search, on the real wind, polars, direction and coast. The
// previous fully verified route always remains the incumbent.
import {integrateCommand,diff,norm,lonNorm,distance,sailingBearing,targetPosition,gatePoint,gateFraction,routeRisk,R} from './core-71750.js';
import {displayedGroups,repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {challengePositions} from './strategic-position-71755.js';
import {challengeTurnPairs} from './turn-pair-71756.js';
const M=60000,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const eligible=(b,o)=>b?.commandAudit?.checked&&!b.partial&&!o.cancel?.()&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false;
const hdg=h=>({mode:'HDG',h:norm(Math.round(h))});
const twa=(s,w)=>({mode:'TWA',signed:lonNorm(Math.round(s)),h:norm(Math.round(w.twd-s))});
const key=c=>c.mode==='TWA'?'T'+c.signed:'H'+c.h;
const unique=cs=>[...new Map(cs.map(c=>[key(c),c])).values()];
export function wholeTackWindows(base,o){
 const gs=displayedGroups(base.path),out=[];
 const point=g=>base.path[g.first], heading=p=>p.actualHdg??p.hdg, side=p=>Math.sign(lonNorm(p.twd-heading(p)));
 for(let i=0;i<gs.length-1;i++){
  const a=gs[i],p=point(a),g=o.targets[a.leg];
  if(g?.type!=='gate'||!Number.isFinite(p.twa)||p.twa>75||!side(p))continue;
  // The anchor is the beginning of a physical tack, not the beginning of
  // its last printed command. TWA/HDG changes on the same side are merged.
  if(i>0&&gs[i-1].leg===a.leg&&side(point(gs[i-1]))===side(p)&&point(gs[i-1]).twa<=80)continue;
  let j=i;
  while(j+1<gs.length&&gs[j+1].leg===a.leg&&side(point(gs[j+1]))===side(p)&&point(gs[j+1]).twa<=80&&!gs[j].end.finished)j++;
  const b=gs[j+1];if(!b||b.leg!==a.leg||gs[j].end.finished)continue;
  const q=point(b),h1=heading(p),h2=heading(q),d1=(gs[j].end.time-a.start.time)/M,d2=(b.end.time-b.start.time)/M,last=gs.filter(x=>x.leg===a.leg).at(-1);
  if(!side(q)||side(q)===side(p)||q.twa>85||diff(h1,h2)<55||d1<120||d2<60||!last.end.finished||(last.end.time-a.start.time)/M>22*60)continue;
  out.push({anchor:a.first-1,leg:a.leg,index:last.last,d1,d2,h1,h2,signed:lonNorm(p.twd-h1),groups:j-i+1,score:d1*Math.min(120,diff(h1,h2))});
 }
 // Prefer the highest-leverage physical tack, with a bounded extra budget.
 return out.sort((a,b)=>b.score-a.score).slice(0,1);
}
function advance(p,c,m,o,g,trace=false){
 return m>0&&integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);
}
function append(path,c,z,leg,g,done){
 const a=path.at(-1),same=path.length>1&&commandKey(a)===commandKey({mode:c.mode,hdg:c.h,signed:c.signed});
 for(const [i,p] of z.samples.entries()){
  const final=done&&i===z.samples.length-1;
  path.push({...p,mode:c.mode,hdg:c.h,actualHdg:p.hdg,signed:c.signed,leg,total:(a.total??0)+p.nm,finished:final,gateCrossed:final,buoy:final&&!!g.buoy,commands:(a.commands??0)+(same?0:1),lastTurn:same?a.lastTurn:a.time,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(i?z.samples[i-1]:a,targetPosition(i?z.samples[i-1]:a,g)))*R)});
 }
}
async function scan(base,o,w){
 const anchor=base.path[w.anchor],end=base.path[w.index],g=o.targets[w.leg],wind=o.wind(anchor.lat,anchor.lon,anchor.time);
 if(!wind)return {hits:[],probes:0};
 const span=(end.time-anchor.time)/M,limit=Math.min(o.maxTime,end.time+12*M),f=gateFraction(end,g);
 const first=unique([-2,-1,0,1,2].map(d=>hdg(w.h1+d)).concat(o.steeringMode==='auto'?[-2,-1,0,1].map(d=>twa(w.signed+d,wind)):[]));
 const nominal=Math.round(w.d1),times=Array.from({length:15},(_,i)=>nominal-70+i*10).filter(t=>t>=30&&t<span-60);
 const startReturn=Math.round(w.d2*.72/20)*20,returnTimes=[...new Set(Array.from({length:8},(_,i)=>startReturn+i*20).concat(Math.round(w.d2)))].filter(m=>m>=20);
 const heads=unique(Array.from({length:11},(_,i)=>hdg(w.h2-7+i)));
 const hits=[];let probes=0;
 function offer(p,orders){
  const mins=(limit-p.time)/M;if(mins<=0)return;
  // Include fine-grained end-of-gate alternatives on BOTH sides. The
  // integration engine enforces the real gate margin/direction and land.
  const fractions=[.0005,.005,.02,.05,.1,.2,.4,.6,.8,.9,.95,.98,.995,.9995,f];
  const hs=[...new Set(fractions.flatMap(v=>{const h=sailingBearing(p,gatePoint(g,Math.max(0,Math.min(1,v))));return [Math.floor(h),Math.ceil(h)];}))];
  for(const h of hs){
   const c=hdg(h);if(key(c)===key(orders.at(-1).c))continue;
   const z=advance(p,c,mins,o,g);probes++;
   if(z?.finish)hits.push({orders:[...orders,{c,m:mins}],z,score:z.time,f:gateFraction(z,g)});
  }
 }
 for(const c1 of first){
  if(o.cancel?.())return {hits:[],probes};
  for(const m1 of times){
   const a=advance(anchor,c1,m1,o,g);probes++;
   if(!a||a.finish)continue;
   offer(a,[{c:c1,m:m1}]);
   for(const c2 of heads)for(const m2 of returnTimes){
    if(m1+m2>=span-10)continue;
    const b=advance(a,c2,m2,o,g);probes++;
    if(b&&!b.finish)offer(b,[{c:c1,m:m1},{c:c2,m:m2}]);
   }
  }
  await new Promise(r=>setTimeout(r,0));
 }
 return {hits,probes};
}
function shortlist(rows,w,base,o,limit=48){
 const out=[],seen=new Set(),sorted=rows.sort((a,b)=>a.score-b.score);
 const add=r=>{if(!r||out.length>=limit)return;const k=r.orders.map(x=>key(x.c)+':'+Math.round(x.m)).join('|');if(!seen.has(k)){seen.add(k);out.push(r)}};
 // The next leg's geometry matters. Keep several candidates in each
 // exit bin, especially narrow ranges at both ends of a gate.
 for(const [lo,hi] of [[.98,1],[0,.02],[.95,.98],[.02,.05],[.9,.95],[.05,.1],[.8,.9],[.1,.2],[.65,.8],[.2,.35],[.35,.65]])for(const x of sorted.filter(r=>r.f>=lo&&r.f<=hi).slice(0,3))add(x);
 for(const k of new Set(sorted.map(x=>key(x.orders[0].c)))){
  add(sorted.find(x=>key(x.orders[0].c)===k&&x.f>.9));add(sorted.find(x=>key(x.orders[0].c)===k&&x.f<.1));
 }
 for(const offset of [-40,-20,0,20,40]){
  add(sorted.find(x=>Math.abs(x.orders[0].m-w.d1-offset)<12&&x.f>.94));add(sorted.find(x=>Math.abs(x.orders[0].m-w.d1-offset)<12&&x.f<.06));
 }
 return out;
}
async function build(base,o,w,hit,tailBase=base){
 const g=o.targets[w.leg],end=base.path[w.index],head=base.path.slice(0,w.anchor+1);
 for(const [i,{c,m}] of hit.orders.entries()){
  const z=advance(head.at(-1),c,m,o,g,true),done=i===hit.orders.length-1;
  if(!z?.samples?.length||z.finish!==done)return null;
  append(head,c,z,w.leg,g,done);
 }
 const cross=head.at(-1),next=w.leg+1;
 if(next<o.targets.length){
  const tailIndex=tailBase.path.findIndex(p=>p.leg===w.leg&&p.finished);if(tailIndex<0)return null;
  const tailEnd=tailBase.path[tailIndex],shift=cross.time-tailEnd.time;
  const opts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(next),maxTime:Math.min(o.maxTime,eta(base)+90000),etaFirst:true};
  const seed={path:[{...pos(cross),time:cross.time,total:0},...tailBase.path.slice(tailIndex+1).map(p=>({...p,leg:p.leg-next,time:p.time+shift,total:p.total-tailEnd.total}))],partial:false,completedLegs:opts.targets.length,remaining:0,iso:[]};
  const tail=await repairExecutablePlan(seed,opts);if(!tail||o.cancel?.())return null;
  head.push(...tail.path.slice(1).map(p=>({...p,leg:p.leg+next,total:p.total+cross.total})));
 }
 let last=null,count=0,turn=head[0].time;
 const path=head.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=head[i-1].time;}return {...p,commands:count,lastTurn:turn}});
 const candidate={...base,path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
 const audit=await verifyFinal(candidate,o);
 if(!audit.checked||eta(candidate)>eta(base)+90000)return null;
 return {...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(candidate)-eta(base)},gateAudit:audit.gateAudit,risk:routeRisk(path,o.wind,o.boat)};
}
export async function challengeWholeTacks(base,o,{progress=()=>{},tailAlternatives=[]}={}){
 if(!eligible(base,o))return base;
 const ws=wholeTackWindows(base,o);if(!ws.length)return base;
 const begun=Date.now(),report={baselineEta:eta(base),probes:0,tested:0,verified:0,windows:[]};let winner=base;
 const tailKey=(r,leg)=>displayedGroups(r.path).filter(g=>g.leg>leg).map(g=>g.key+':'+Math.round((g.end.time-g.start.time)/M)).join('|');
 for(const w of ws){
  const variants=[base],keys=new Set([tailKey(base,w.leg)]);
  if(w.leg+1<o.targets.length)for(const r of tailAlternatives){
   if(!r?.path?.length||r.partial||eta(r)>eta(base)+180000)continue;
   const k=tailKey(r,w.leg);if(!k||keys.has(k)||!(await verifyFinal(r,o)).checked)continue;
   variants.push(r);keys.add(k);break;
  }
  progress({phase:'whole-tack',tested:report.windows.length,total:ws.length});
  const {hits,probes}=await scan(base,o,w);report.probes+=probes;
  const row={leg:w.leg+1,mergedGroups:w.groups,turn:base.path[w.anchor].time+w.d1*M,hits:hits.length,tailVariants:variants.length,trials:[]};report.windows.push(row);
  const candidates=shortlist(hits,w,base,o),best=new Array(variants.length).fill(null);
  for(const hit of candidates){
   if(o.cancel?.())return base;
   const trial={orders:hit.orders.map(x=>[key(x.c),x.m]),gateEta:hit.z.time,variants:[]};row.trials.push(trial);
   for(const [i,tail] of variants.entries()){
    if(o.cancel?.())return base;report.tested++;
    try{
     const c=await build(base,o,w,hit,tail);
     if(!c){trial.variants.push({i,status:'outside-window-or-invalid'});continue;}
     trial.variants.push({i,gainMs:eta(base)-eta(c)});report.verified++;
     if(!best[i]||eta(c)<eta(best[i]))best[i]=c;
     if(eta(c)<eta(winner))winner=c;
    }catch{trial.variants.push({i,status:'failed'});}
   }
  }
  // An alternate gate approach can initially be seconds slower yet open
  // a faster continuation when its turns are polished jointly. No such
  // intermediate candidate may replace the verified incumbent.
  const passes=[];for(let j=0;j<best.length;j++){
   let c=best[j];if(!c)continue;
   for(let i=0;i<2;i++){
    const before=eta(c);
    for(const [stage,f] of [['position',r=>challengePositions(r,o,{progress,limit:60,balanced:true})],['pairs',r=>challengeTurnPairs(r,o,{progress,limit:24})]]){
     if(o.cancel?.())return base;
     try{const x=await f(c);if(x&&eta(x)<eta(c)&&(await verifyFinal(x,o)).checked){passes.push({variant:j,stage,savedMs:eta(c)-eta(x)});c=x;}}catch{}
    }
    if(before-eta(c)<5000)break;
   }
   if(eta(c)<eta(winner))winner=c;
  }
  report.polish=passes;
 }
 return {...winner,wholeTacks:{...report,status:winner===base?'retained':'adopted',savedMs:eta(base)-eta(winner),elapsedMs:Date.now()-begun}};
}

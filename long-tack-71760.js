// Challenge long upwind tacks jointly: course, turn time and gate exit.
// Independent search, on the real wind, polars, direction and coast. The
// previous fully verified route always remains the incumbent.
import {integrateCommand,diff,norm,lonNorm,distance,sailingBearing,targetPosition,gatePoint,gateFraction,routeRisk,R} from './core-71750.js';
import {displayedGroups,repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const M=60000,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const eligible=(b,o)=>b?.commandAudit?.checked&&!b.partial&&!o.cancel?.()&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false;
const hdg=h=>({mode:'HDG',h:norm(Math.round(h))});
const twa=(s,w)=>({mode:'TWA',signed:lonNorm(Math.round(s)),h:norm(Math.round(w.twd-s))});
const key=c=>c.mode==='TWA'?'T'+c.signed:'H'+c.h;
const unique=cs=>[...new Map(cs.map(c=>[key(c),c])).values()];
function windows(base,o){
 const gs=displayedGroups(base.path),out=[];
 for(let i=0;i<gs.length-1;i++){
  const a=gs[i],b=gs[i+1],goal=o.targets[a.leg];
  if(a.leg!==b.leg||a.end.finished||goal.type!=='gate')continue;
  const p=base.path[a.first],q=base.path[b.first],h1=p.actualHdg??p.hdg,h2=q.actualHdg??q.hdg;
  const d1=(a.end.time-a.start.time)/M,d2=(b.end.time-b.start.time)/M;
  const last=gs.filter(g=>g.leg===a.leg).at(-1);
  if(d1<90||d2<30||diff(h1,h2)<55||p.twa>70||q.twa>80||!last.end.finished||(last.end.time-a.start.time)/M>22*60)continue;
  out.push({anchor:a.first-1,leg:a.leg,index:last.last,d1,d2,h1,h2,score:d1*Math.min(120,diff(h1,h2))});
 }
 return out.sort((a,b)=>b.score-a.score).slice(0,2);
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
 const span=(end.time-anchor.time)/M,limit=Math.min(o.maxTime,end.time+20*M),f=gateFraction(end,g);
 const first=unique([-6,-4,-3,-2,-1,0,1,2,4,6].map(d=>hdg(w.h1+d)).concat(o.steeringMode==='auto'?[-2,-1,0,1,2].map(d=>twa(lonNorm(wind.twd-w.h1)+d,wind)):[]));
 const times=[...new Set([-90,-75,-60,-45,-30,-15,0,15,30,45,60].map(d=>Math.round((w.d1+d)/5)*5))].filter(t=>t>=30&&t<span-60);
 const hits=[];let probes=0;
 function offer(p,orders){
  const mins=(limit-p.time)/M;if(mins<=0)return;
  // Search actual crossing positions, especially the old gate exit and
  // both edges; crossing slightly later may give a better entire ETA.
  const heads=[...new Set([f-.06,f,f+.06,.02,.2,.5,.8,.95,.99].map(v=>Math.max(.015,Math.min(.985,v))).flatMap(v=>{const h=sailingBearing(p,gatePoint(g,v));return [Math.floor(h),Math.ceil(h)];}))];
  for(const h of heads){
   const c=hdg(h);if(key(c)===key(orders.at(-1).c))continue;const z=advance(p,c,mins,o,g);probes++;
   if(z?.finish)hits.push({orders:[...orders,{c,m:mins}],z,score:z.time});
  }
 }
 for(const c1 of first){
  if(o.cancel?.())return {hits:[],probes};
  for(const m1 of times){
   const a=advance(anchor,c1,m1,o,g);probes++;
   if(!a||a.finish)continue;
   offer(a,[{c:c1,m:m1}]);
   // Allow subsequent heading to differ from the incumbent; shorten or
   // extend the next hold instead of forcing the old rejoin coordinate.
   const cs=unique([-4,-2,0,2,4].map(d=>hdg(w.h2+d)));
   for(const c2 of cs)for(const m2 of [...new Set([w.d2*.5,w.d2,w.d2*1.5,(span-m1)*.55].map(m=>Math.round(m/5)*5))]){
    if(m2<20||m1+m2>=span-10)continue;
    const b=advance(a,c2,m2,o,g);probes++;
    if(b&&!b.finish)offer(b,[{c:c1,m:m1},{c:c2,m:m2}]);
   }
  }
  await new Promise(r=>setTimeout(r,0));
 }
 return {hits,probes};
}
function shortlist(rows,w,base,o,limit=24){
 const end=base.path[w.index],g=o.targets[w.leg],out=[],seen=new Set(),sorted=rows.sort((a,b)=>a.score-b.score);
 const add=r=>{if(!r||out.length>=limit)return;const k=r.orders.map(x=>key(x.c)+':'+Math.round(x.m)).join('|');if(!seen.has(k)){seen.add(k);out.push(r)}};
 // Different first commands, early and late turns, same exit and other
 // gate quarters. Rank on gate ETA only for screening, not final adoption.
 add(sorted[0]);add(sorted.filter(r=>r.orders[0].c.mode==='HDG')[0]);add(sorted.filter(r=>r.orders[0].c.mode==='TWA')[0]);
 for(const factor of [-60,-30,0,30,60])add(sorted.find(r=>Math.abs(r.orders[0].m-w.d1-factor)<=18));
 for(const [lo,hi] of [[0,.05],[.05,.15],[.15,.35],[.35,.65],[.65,.85],[.85,.95],[.95,.98],[.98,1]])add(sorted.find(r=>gateFraction(r.z,g)>=lo&&gateFraction(r.z,g)<=hi));
 for(const side of [0,1])for(const offset of [-60,-30,0])add(sorted.find(r=>Math.abs(r.orders[0].m-w.d1-offset)<=18&&Math.abs(gateFraction(r.z,g)-side)<.08));
 add(sorted.filter(r=>distance(r.z,end)<1)[0]);
 add(sorted.filter(r=>distance(r.z,end)<3)[0]);
 for(const r of sorted){if(out.length>=limit)break;if(!out.some(x=>key(x.orders[0].c)===key(r.orders[0].c)&&Math.abs(x.orders[0].m-r.orders[0].m)<10&&distance(x.z,r.z)<1))add(r);}
 return out;
}
async function build(base,o,w,hit){
 const g=o.targets[w.leg],end=base.path[w.index],head=base.path.slice(0,w.anchor+1);
 for(const [i,{c,m}] of hit.orders.entries()){
  const z=advance(head.at(-1),c,m,o,g,true),done=i===hit.orders.length-1;
  if(!z?.samples?.length||z.finish!==done)return null;
  append(head,c,z,w.leg,g,done);
 }
 const cross=head.at(-1),next=w.leg+1,shift=cross.time-end.time;
 if(next<o.targets.length){
  const opts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(next),maxTime:Math.min(o.maxTime,eta(base)),etaFirst:true};
  const seed={path:[{...pos(cross),time:cross.time,total:0},...base.path.slice(w.index+1).map(p=>({...p,leg:p.leg-next,time:p.time+shift,total:p.total-end.total}))],partial:false,completedLegs:opts.targets.length,remaining:0,iso:[]};
  const tail=await repairExecutablePlan(seed,opts);if(!tail||o.cancel?.())return null;
  head.push(...tail.path.slice(1).map(p=>({...p,leg:p.leg+next,total:p.total+cross.total})));
 }
 let last=null,count=0,turn=head[0].time;
 const path=head.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=head[i-1].time;}return {...p,commands:count,lastTurn:turn}});
 const candidate={...base,path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
 const audit=await verifyFinal(candidate,o);
 if(!audit.checked||eta(candidate)>=eta(base))return null;
 return {...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(candidate)-eta(base)},gateAudit:audit.gateAudit,risk:routeRisk(path,o.wind,o.boat)};
}
export async function challengeLongTacks(base,o,{progress=()=>{}}={}){
 if(!eligible(base,o))return base;
 const ws=windows(base,o);if(!ws.length)return base;
 const begun=Date.now(),report={baselineEta:eta(base),probes:0,tested:0,verified:0,windows:[]};let winner=base;
 for(const w of ws){
  const {hits,probes}=await scan(base,o,w);report.probes+=probes;
  const row={leg:w.leg+1,turn:base.path[w.anchor].time+w.d1*M,hits:hits.length,trials:[]};report.windows.push(row);
  for(const hit of shortlist(hits,w,base,o)){
   if(o.cancel?.())return base;
   const trial={orders:hit.orders.map(x=>[key(x.c),x.m]),gateEta:hit.z.time};row.trials.push(trial);report.tested++;
   progress({phase:'long-tack',tested:report.windows.length,total:ws.length});
   try{
    const c=await build(base,o,w,hit);if(!c){trial.status='not-faster-or-invalid';continue;}
    trial.gainMs=eta(base)-eta(c);report.verified++;
    if(eta(c)<eta(winner))winner=c;
   }catch{trial.status='failed';}
  }
 }
 return {...winner,longTacks:{...report,status:winner===base?'retained':'adopted',savedMs:eta(base)-eta(winner),elapsedMs:Date.now()-begun}};
}

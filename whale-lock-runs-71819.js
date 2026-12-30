// Merge actual near-polar HDG runs into tested, executable locked TWA
// commands. Re-optimize the finite directed finish, not just the drawing.
// Only accept an audited equal-or-earlier ETA and fewer displayed orders.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {northGate,northQuality} from './whale-north-gate-71813.js';
import {makeReplayCache} from './whale-replay-cache-71808.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),pack=(path,o)=>({path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime}),key=c=>c.mode+':'+c.s;
function compact(cs){const out=[];for(const c of cs){if(c.m<=1e-8)continue;if(out.length&&key(out.at(-1))===key(c))out.at(-1).m+=c.m;else out.push({...c});}return out;}
function append(path,c,z,g){
 const total=path.at(-1).total??0;
 for(let i=0;i<z.samples.length;i++){
  const x=z.samples[i],done=z.finish&&i===z.samples.length-1;
  path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,finished:done,gateCrossed:done,buoy:false,total:total+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),g)))*R)});
 }
}
const signed=p=>((p.twd-p.hdg+540)%360)-180;
const peaks=[-35,35,-110,110,-150,150,-180,180];
function lockPeak(path,v){
 if(v.mode!=='HDG')return null;
 const x=path[v.first],s=signed(x);
 if(!Number.isFinite(s))return null;
 const peak=peaks.reduce((a,b)=>diff(s,a)<=diff(s,b)?a:b);
 // Only interpret near-constant angle HDG groups as potential locked
 // commands. The real wind-integrated alternative must still win.
 for(let i=v.first;i<=v.last;i++)if(!Number.isFinite(path[i].twd)||diff(signed(path[i]),peak)>3.5)return null;
 return peak;
}
export async function polishWhaleLockRuns(base,o,{progress=()=>{}}={}){
 const begun=Date.now(),report={status:'skipped',tested:0,trials:[],finishTrials:[]},finish=(route,status)=>({route,report:{...report,status,elapsedMs:Date.now()-begun}});
 if(!northGate(o)||!o.whaleNextGate||o.steeringMode==='heading'||o.cancel?.()||!o.land?.segment||!o.wind||!base?.path?.length||base.partial||!end(base).finished||!northQuality(base,o.targets[0]).normal)return finish(base,'skipped');
 const groups=displayedGroups(base.path),origin=base.path[0],eta=end(base).time,g=o.targets[0],deadline=Math.min(o.maxTime,eta+H),plan=groups.map(v=>({s:v.mode==='TWA'?base.path[v.first].signed:base.path[v.first].hdg,mode:v.mode,m:(v.end.time-v.start.time)/M})),locks=groups.map(v=>lockPeak(base.path,v));
 report.beforeGroups=groups.length;report.baselineEta=eta;report.eligible=locks.filter(x=>x!=null).length;
 if(report.eligible<6||groups.length<12)return finish(base,'already-clean');
 if(!(await verifyFinal(base,o)).checked)return finish(base,'unverified-base');
 let winner=base,winnerGroups=groups.length;
 const cache=makeReplayCache(origin,40000);
 function run(p,a,m,trace=false,path=null){
  const w=o.wind(p.lat,p.lon,p.time);
  if(!w||m<=0||a.mode==='TWA'&&(!Number.isInteger(a.s)||Math.abs(a.s)>180))return null;
  const c=a.mode==='TWA'?{mode:'TWA',signed:a.s,h:p.mode==='TWA'&&p.signed===a.s?p.actualHdg:norm(Math.round(w.twd-a.s))}:{mode:'HDG',h:norm(a.s)};
  const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);if(!z?.last)return null;
  if(trace)append(path,c,z,g);
  return {...z,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:z.last.hdg,total:(p.total??0)+z.nm};
 }
 function replay(cs,trace=false){
  cs=compact(cs);let p=origin,path=trace?[origin]:null,node=null,i=0,total=0;
  if(!trace){let a=cache.resume(cs);({i,p,node,total}=a);}
  for(;i<cs.length;i++){
   const a=cs[i],last=i===cs.length-1,m=last?(deadline-p.time)/M:a.m;
   const z=run(p,a,m,trace,path);if(!z)return null;total+=z.nm;p=z;
   if(z.finish){if(!last||Math.min(distance(p,g.a),distance(p,g.b))<.35)return null;return {p,path,cs};}
   if(!trace&&!last)node=cache.remember(node,a,p,total);
  }
  return null;
 }
 async function accept(r,row){
  const n=displayedGroups(r.path).length,q=northQuality(r,g);
  if(!q.normal||q.marginNM<.35||end(r).time>end(winner).time||n>=groups.length||(end(r).time===end(winner).time&&n>=winnerGroups))return false;
  const a=await verifyFinal(r,o);
  Object.assign(row,{checked:a.checked,normal:q.normal,marginNM:q.marginNM,reason:a.reason,groups:n});
  if(!a.checked)return false;
  winner={...r,gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true}};winnerGroups=n;row.adopted=true;return true;
 }
 // Deliberately test full-route consolidation too: a late HDG conversion
 // in isolation can shift the path and miss the finite gate, while jointly
 // converting preceding near-peak legs can produce a faster crossing.
 const candidates=[];
 for(const a of [35,36])for(const b of [109,110]){
  candidates.push({row:{kind:'joint',upwind:a,reaching:b},plan:plan.map((v,i)=>{
   const peak=locks[i];if(peak==null)return v;
   const abs=Math.abs(peak),s=Math.sign(peak)*(abs===35?a:abs===110?b:abs);
   return {mode:'TWA',s,m:v.m};
  })});
 }
 // A global conversion can lose even when a single long hold wins.
 // Identify contiguous near-peak groups and test them independently,
 // retaining the other commands. Fractional splits use real integer TWA.
 const spans=[];
 for(let i=0;i<locks.length;){
  const peak=locks[i];let j=i+1;
  while(j<locks.length&&locks[j]===peak)j++;
  const total=plan.slice(i,j).reduce((sum,c)=>sum+c.m,0);
  if(peak!=null&&j-i>=3&&total>=90)spans.push({i,j,peak,total});
  i=j;
 }
 spans.sort((a,b)=>(b.j-b.i)-(a.j-a.i)||b.total-a.total||a.i-b.i);
 report.spans=spans.map(v=>({...v,start:groups[v.i].start.time,end:groups[v.j-1].end.time}));
 for(const {i,j,peak,total} of spans.slice(0,3)){
  const abs=Math.abs(peak),sign=Math.sign(peak);
  const angles=abs===35?[34,35,36,37]:abs===110?[108,109,110,111]:abs===180?[178,179,180]:[abs-1,abs,abs+1];
  function add(parts){
   const p=plan.slice();p.splice(i,j-i,...parts);
   candidates.push({row:{kind:parts.length===1?'single':'split',peak,first:i,last:j-1,parts},plan:p});
  }
  for(const s of angles)add([{mode:'TWA',s:s*sign,m:total}]);
  if(abs===35&&total>=120)for(const s of [35,36])for(const t of [35,36])if(s!==t)for(const f of [.25,.5,.75]){
   const m=Math.round(total*f*4)/4;
   add([{mode:'TWA',s:s*sign,m},{mode:'TWA',s:t*sign,m:total-m}]);
  }
 }
 for(const config of candidates){
  if(o.cancel?.())return finish(base,'cancelled');
  const seed=compact(config.plan);if(seed.length>=groups.length||seed.length<4)continue;
  const row={...config.row,tested:0};report.trials.push(row);let best=null;
  function offer(p){
   row.tested++;report.tested++;
   if(p.some(x=>x.m<0))return;
   const r=replay(p);if(!r||best&&r.p.time>=best.eta)return;
   const trace=replay(p,true);if(!trace||!northQuality(pack(trace.path,o),g).normal)return;
   best={eta:r.p.time,p:compact(p)};
  }
  offer(seed);const n=seed.length;
  for(let x=-40;x<=40;x+=10){
   if(o.cancel?.())return finish(base,'cancelled');
   for(let y=-40;y<=40;y+=10){const p=seed.map(v=>({...v}));p[n-3].m+=x;p[n-2].m+=y;offer(p);}
   await new Promise(r=>setTimeout(r,0));
  }
  if(best)for(const dt of [15,5,2,1,.25])for(let sweep=0;sweep<2;sweep++){
   if(o.cancel?.())return finish(base,'cancelled');
   for(let i=Math.max(0,best.p.length-8);i<best.p.length-1;i++){
    const p0=best.p;
    for(const dm of [-dt,dt]){const p=p0.map(x=>({...x}));p[i].m+=dm;if(p[i].m>.1)offer(p);}
    for(const ds of [-1,1]){const p=p0.map(x=>({...x}));p[i].s+=ds;offer(p);}
   }
   await new Promise(r=>setTimeout(r,0));
  }
  if(best){const v=replay(best.p,true);if(v){row.eta=v.p.time;await accept(pack(v.path,o),row);}}
  progress({phase:'whale-lock-runs',tested:report.tested});
 }
 if(winner===base)return finish(base,'retained');
 report.convertedEta=end(winner).time;report.convertedGroups=winnerGroups;
 // Re-open the short alternation after a long locked hold. Search four,
 // five and six real commands, not a smoothed line. Use the same immutable
 // converted route for all cuts, preserving the best audited candidate.
 const converted=winner,gs=displayedGroups(converted.path),t=end(converted).time;
 let startCut=-1;
 for(let i=0;i<gs.length-8;i++){
  const q=gs[i],p=converted.path[q.first];
  if(q.mode==='TWA'&&Math.abs(Math.abs(p.signed)-35)<=3&&q.end.time-q.start.time>=2*H&&t-q.end.time<=6*H&&t-q.end.time>=2*H)startCut=i+1;
 }
 if(startCut>=0){
  for(const cut of [startCut,startCut+1,startCut+2].filter(i=>gs.length-i>=8)){
   if(o.cancel?.())return finish(base,'cancelled');
   const prefix=converted.path.slice(0,gs[cut].first),start=prefix.at(-1),mins=(t-start.time)/M,local=new Map(),memo=new Map();
   const row={window:mins/60,originalGroups:gs.length-cut,tested:0};report.finishTrials.push(row);
   function score(pl,trace=false){
    let p=start,path=trace?prefix.slice():null,k='';
    for(let i=0;i<pl.length;i++){
     const a=pl[i],last=i===pl.length-1,m=last?(deadline-p.time)/M:a.m;
     if(m<=0)return null;k+='|'+a.s+','+m;
     let v=!trace&&!last&&memo.has(k)?memo.get(k):undefined;
     if(v===undefined){v=run(p,{mode:'TWA',s:a.s},m,trace,path);if(!trace&&!last&&memo.size<25000)memo.set(k,v);}
     if(!v)return null;p=v;
     if(v.finish){if(!last||Math.min(distance(p,g.a),distance(p,g.b))<.35)return null;return {eta:p.time,path,plan:pl};}
    }
    return null;
   }
   function offer(pl){
    row.tested++;report.tested++;const x=score(pl),b=local.get(pl.length);
    if(!x||b&&x.eta>=b.eta)return;
    const v=score(pl,true);if(v&&northQuality(pack(v.path,o),g).normal)local.set(pl.length,x);
   }
   function* seeds(n,s,p,used){
    if(p.length===n-1){yield p.concat({s});return;}
    for(let m=15;m<=135&&used+m<mins+30-(n-1-p.length)*12;m+=30)yield* seeds(n,-s,p.concat({s,m}),used+m);
   }
   for(let n=4;n<=6;n++)for(const s of [-35,35,-34,34,-36,36])if(start.signed!==s){
    for(const p of seeds(n,s,[],0)){
     if(o.cancel?.())return finish(base,'cancelled');offer(p);
     if(row.tested%256===0){progress({phase:'whale-lock-finish',window:Math.round(mins/60),tested:report.tested});await new Promise(r=>setTimeout(r,0));}
    }
   }
   for(const n of local.keys()){
    for(const dt of [15,10,5,2,1,.25])for(let sweep=0;sweep<2;sweep++){
     if(o.cancel?.())return finish(base,'cancelled');const p=local.get(n).plan;
     for(let i=0;i<n;i++){
      for(const ds of [-2,-1,1,2]){const q=p.map(v=>({...v}));q[i].s+=ds;offer(q);}
      if(i<n-1)for(const dm of [-dt,dt]){const q=p.map(v=>({...v}));q[i].m+=dm;if(q[i].m>0)offer(q);}
     }
     await new Promise(r=>setTimeout(r,0));
    }
    const v=score(local.get(n).plan,true);if(v&&v.eta<=end(winner).time){const candidate=pack(v.path,o);if(displayedGroups(candidate.path).length>=gs.length)continue;const a={eta:v.eta,commands:n};if(await accept(candidate,a))row.selected=a;}
   }
  }
 }
 if(o.cancel?.())return finish(base,'cancelled');
 report.selectedEta=end(winner).time;report.savedMs=eta-end(winner).time;report.afterGroups=winnerGroups;report.marginNM=northQuality(winner,g).marginNM;
 return finish(winner,'adopted');
}

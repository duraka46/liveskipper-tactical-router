// Independent finish refinement for the directed Galapagos whale gate.
// Preserve the full audited incumbent unless a smaller real command
// schedule reaches the same gate earlier on the same forecast.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {northGate,northQuality} from './whale-north-gate-71813.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),pack=(path,o)=>({path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime});
function append(path,c,z,g){
 const total=path.at(-1).total??0;
 for(let i=0;i<z.samples.length;i++){
  const x=z.samples[i],done=z.finish&&i===z.samples.length-1;
  path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,finished:done,gateCrossed:done,buoy:false,total:total+x.nm,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),g)))*R)});
 }
}
function command(p,s,w){return {mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s?p.actualHdg:norm(Math.round(w.twd-s))};}
function* seeds(minutes,angles){
 for(const s of angles)yield [{s}];
 for(const s of angles)for(const t of angles)if(s!==t)for(let m=15;m<minutes+20;m+=15)yield [{s,m},{s:t}];
 for(const s of [-35,35,-36,36])for(const t of [-35,35,-36,36])if(s*t<0)
  for(let m=30;m<minutes-20;m+=30)for(let n=30;n<minutes-m+20;n+=30)yield [{s,m},{s:t,m:n},{s}];
 for(const s of [-35,35,-34,34,-36,36]){
  const t=-s;
  for(let m=30;m<minutes-50;m+=45)for(let n=30;n<minutes-m-20;n+=45)for(let k=30;k<minutes-m-n+20;k+=45)yield [{s,m},{s:t,m:n},{s,m:k},{s:t}];
 }
}
export async function polishNorthGateManeuvers(base,o,{progress=()=>{}}={}){
 const report={status:'skipped',tested:0,windows:[]};
 const started=Date.now(),g=o.targets?.[0];
 const finish=(route,status)=>({route,report:{...report,status,elapsedMs:Date.now()-started}});
 if(!northGate(o)||!o.whaleNextGate||o.steeringMode==='heading'||o.cancel?.()||!o.land?.segment||!o.wind||!base?.path?.length||base.partial||!end(base).finished||!northQuality(base,g).normal)return finish(base,'skipped');
 const groups=displayedGroups(base.path),eta=end(base).time,deadline=Math.min(o.maxTime,eta+90*M);
 report.beforeGroups=groups.length;report.beforeEta=eta;
 // No additional work for clean approaches. Never simplify by accepting
 // an ETA loss, even a small one.
 const cuts=[3,6,9].map(h=>({h,cut:groups.findIndex(q=>q.start.time>=eta-h*H)})).filter(({cut})=>cut>=0&&groups.length-cut>=8);
 if(!cuts.length)return finish(base,'already-clean');
 if(!(await verifyFinal(base,o)).checked)return finish(base,'unverified-base');
 let winner=base,winnerGroups=groups.length;
 const prefixes=[base.path[0]],wanted=new Set(cuts.map(x=>x.cut)),replayed=new Map();
 for(let i=0;i<=Math.max(...wanted);i++){
  if(o.cancel?.())return finish(base,'cancelled');
  if(wanted.has(i))replayed.set(i,prefixes.slice());
  if(i===Math.max(...wanted))break;
  const v=groups[i],p=prefixes.at(-1),x=base.path[v.first],w=o.wind(p.lat,p.lon,p.time);
  if(!w)return finish(base,'prefix-weather');
  const c=v.mode==='TWA'?command(p,x.signed,w):{mode:'HDG',h:x.hdg};
  const z=integrateCommand(p,c,(v.end.time-p.time)/M,o.wind,o.boat,o.land,g,true);
  if(!z?.samples?.length||z.finish)return finish(base,'prefix-replay');
  append(prefixes,c,z,g);
 }
 const angles=[-35,35,-34,34,-36,36,-109,109,-110,110],seenCuts=new Set();
 for(const {h,cut} of cuts){
  if(seenCuts.has(cut))continue;seenCuts.add(cut);
  const prefix=replayed.get(cut),start=prefix.at(-1),minutes=(eta-start.time)/M,best=new Map(),cache=new Map();
  if(minutes<15)continue;
  const row={window:h,originalSuffixGroups:groups.length-cut,tested:0,verified:0};report.windows.push(row);
  function run(p,s,m,trace){
   const w=o.wind(p.lat,p.lon,p.time);if(!w||m<=0||Math.abs(s)>180||!Number.isInteger(s))return null;
   const c=command(p,s,w),z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);
   if(!z?.last)return null;
   return {z,c,p:{...z,mode:c.mode,signed:s,hdg:c.h,actualHdg:z.last.hdg}};
  }
  function score(plan,trace=false){
   let p=start,path=trace?prefix.slice():null,key='';
   for(let i=0;i<plan.length;i++){
    const c=plan[i],last=i===plan.length-1,m=last?(deadline-p.time)/M:Math.min(c.m,(deadline-p.time)/M);
    if(!(m>0))return null;
    key+='|'+c.s+','+m;
    let v;
    if(!trace&&!last&&cache.has(key))v=cache.get(key);
    else {v=run(p,c.s,m,trace);if(!trace&&!last&&cache.size<16000)cache.set(key,v);}
    if(!v)return null;
    if(trace)append(path,v.c,v.z,g);
    p=v.p;if(v.z.finish){
     if(!last)return null;
     const margin=Math.min(distance(p,g.a),distance(p,g.b));
     return margin>=.35?{eta:p.time,plan,path,margin}:null;
    }
   }
   return null;
  }
  function offer(plan){
   row.tested++;report.tested++;
   const x=score(plan),previous=best.get(plan.length);
   if(!x||previous&&x.eta>=previous.eta)return;
   const check=score(plan,true);
   if(check&&northQuality(pack(check.path,o),g).normal)best.set(plan.length,x);
  }
  async function pause(){
   progress({phase:'whale-gate-twa-polish',window:h,tested:report.tested});
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  for(const plan of seeds(minutes,angles)){
   if(o.cancel?.())return finish(base,'cancelled');
   offer(plan);if(row.tested%128===0)await pause();
  }
  for(const count of [...best.keys()]){
   for(const step of [10,5,2,1,.25])for(let sweep=0;sweep<2;sweep++){
    if(o.cancel?.())return finish(base,'cancelled');
    const plan=best.get(count).plan;
    for(let i=0;i<count;i++){
     for(const ds of [-2,-1,1,2]){const c=plan.map(x=>({...x}));c[i].s+=ds;offer(c);}
     if(i<count-1)for(const dm of [-step,step]){const c=plan.map(x=>({...x}));c[i].m+=dm;if(c[i].m>0)offer(c);}
    }
    await pause();
   }
   const b=best.get(count),v=score(b.plan,true);
   if(!v||v.eta>=end(winner).time-1)continue;
   const candidate=pack(v.path,o),q=northQuality(candidate,g),n=displayedGroups(candidate.path).length;
   if(!q.normal||n>=groups.length)continue;
   const a=await verifyFinal(candidate,o);
   if(!a.checked)continue;
   row.verified++;
   // All candidates may compete on ETA; a slower route is never adopted.
   winner={...candidate,gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true}};
   winnerGroups=n;row.selected={eta:v.eta,groups:n,marginNM:q.marginNM,plan:b.plan};
  }
 }
 if(o.cancel?.())return finish(base,'cancelled');
 report.afterEta=end(winner).time;report.afterGroups=winnerGroups;report.savedMs=eta-end(winner).time;report.marginNM=northQuality(winner,g).marginNM;
 return finish(winner,winner===base?'retained':'adopted');
}

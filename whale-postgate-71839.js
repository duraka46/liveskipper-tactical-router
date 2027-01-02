// Simplify open-water reversals after the directed southern Galapagos gate.
// Preserve the gate, an actual downstream position AND clock, and re-sail
// the entire suffix. Never replace a complete verified route with a slower one.
import {distance,lonNorm,R,norm,integrateCommand,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {rejoinActive} from './whale-live-rejoin-71838.js';
const M=60000,H=60*M;
const xy=(a,b)=>[60*lonNorm(b.lon-a.lon)*Math.cos((a.lat+b.lat)*R/2),60*(b.lat-a.lat)];
const eta=r=>r.path.at(-1).time;
const check=o=>{if(o.cancel?.())throw Error('Izračun zaustavljen.');};
function sail(start,a,m,o,trace=false){
 let q=start,path=trace?[q]:null;
 const goal=o.targets[1];let north=0;
 for(let j=0;j<a.length;j++){
  const w=o.wind(q.lat,q.lon,q.time),s=a[j];
  if(!w||!Number.isInteger(s)||!(m[j]>0))return null;
  const h=q.mode==='TWA'&&q.signed===s?q.actualHdg:norm(Math.round(w.twd-s));
  const z=integrateCommand(q,{mode:'TWA',signed:s,h},m[j],o.wind,o.boat,o.land,goal,trace);
  if(!z||z.finish)return null;
  const total=q.total??0;
  if(trace){for(const x of z.samples){north+=Math.max(0,x.lat-path.at(-1).lat)*60;path.push({...x,mode:'TWA',signed:s,hdg:h,actualHdg:x.hdg,leg:1,total:total+x.nm,finished:false,gateCrossed:false,buoy:false});}q=path.at(-1);}
  else q={...z,mode:'TWA',signed:s,actualHdg:z.last.hdg,total:total+z.nm};
 }
 return {q,path,north};
}
function fit(start,end,a,m,o){
 const T=(end.time-start.time)/M;
 for(let i=0;i<20;i++){
  check(o);m[2]=T-m[0]-m[1];if(m.some(x=>x<1))return null;
  const z=sail(start,a,m,o);if(!z)return null;const e=xy(z.q,end),err=Math.hypot(...e);
  if(err<.00003)return {a,m,z,err};
  const jac=[];for(let j=0;j<2;j++){const v=m.slice(),dt=Math.min(.25,m[2]*.1);v[j]+=dt;v[2]-=dt;const b=sail(start,a,v,o);if(!b)return null;jac.push(xy(z.q,b.q).map(x=>x/dt));}
  const [A,B]=jac[0],[C,D]=jac[1],det=A*D-B*C;if(Math.abs(det)<1e-10)return null;
  const u=(e[0]*D-e[1]*C)/det,v=(A*e[1]-B*e[0])/det;let yes=false;
  for(const f of [1,.5,.25,.125,.0625]){
   const n=[m[0]+u*f,m[1]+v*f,m[2]-(u+v)*f];if(n.some(x=>x<1))continue;const b=sail(start,a,n,o);
   if(b&&distance(b.q,end)<err){m=n;yes=true;break;}
  }
  if(!yes)return null;
 }
 return null;
}
async function replay(r,o,from,to,sol){
 const p=r.path,start=p[from],end=p[to],next=o.targets[1];
 const z=sail(start,sol.a,sol.m,o,true);
 if(!z||z.north>.15||z.q.total>=end.total-.02||distance(z.q,end)>.00003)return null;
 let path=p.slice(0,from+1).concat(z.path.slice(1)),q=path.at(-1);
 for(const g of displayedGroups(p).filter(g=>g.first>to)){
  check(o);if(g.leg!==1)return null;
  const s=p[g.first].signed,fin=!!g.end.finished,w=o.wind(q.lat,q.lon,q.time);
  if(!w)return null;
  const h=q.mode==='TWA'&&q.signed===s?q.actualHdg:norm(Math.round(w.twd-s));
  const du=(g.end.time-q.time)/M+(fin?Math.min(3*60,(o.maxTime-g.end.time)/M):0);
  if(!(du>0))return null;
  const b=integrateCommand(q,{mode:'TWA',signed:s,h},du,o.wind,o.boat,o.land,next,true);
  if(!b||b.finish!==fin)return null;
  const total=q.total;
  for(let j=0;j<b.samples.length;j++){const x=b.samples[j],done=fin&&j===b.samples.length-1;path.push({...x,mode:'TWA',signed:s,hdg:h,actualHdg:x.hdg,leg:1,total:total+x.nm,finished:done,gateCrossed:done,buoy:false});}
  q=path.at(-1);
 }
 const candidate={...r,path,iso:[],risk:undefined};
 if(eta(candidate)>eta(r)||displayedGroups(path).length>=displayedGroups(p).length)return null;
 const au=await verifyFinal(candidate,o);
 if(!au.checked)return null;
 return {...candidate,commandAudit:{...au,adopted:true,scheduleVerified:true},gateAudit:au.gateAudit,risk:routeRisk(path,o.wind,o.boat)};
}
function windows(p,g,gate){
 const out=[];
 for(let b=2;b<g.length-1;b++){
  const group=g[b];
  if(group.start.time>gate.time+24*H||group.end.lat-group.start.lat<.015)continue;
  for(let i=1;i<b-2;i++){
   const start=g[i].end;
   if(start.time<gate.time+30*M||group.end.time-start.time>12*H)continue;
   for(let j=b;j<Math.min(g.length-1,b+7);j++){
    const end=g[j].end,T=(end.time-start.time)/H;
    if(j-i<5||T<3||T>16||end.time>gate.time+26*H)continue;
    if(end.lat>start.lat-.05||distance(start,end)>180)continue;
    // Prefer compact windows which erase a reverse leg with minimal changes.
    out.push({i,j,b,T,from:g[i].last,to:g[j].last,score:Math.abs(T- (j===b?5:10.5))+.16*(j-b)});
   }
  }
 }
 return out.sort((a,b)=>a.b-b.b||a.score-b.score||a.i-b.i||a.j-b.j);
}
function* candidates(T,seed){
 // Useful asymmetric holds and their nearby integer peak neighbours.
 const templates=[{a:[-36,-109,-175],f:[.050630747520576475,.2138073404037592,.7355619120756642]},{a:[-179,-35,-109],f:[.7236922529345946,.028375370563445038,.24793237650196034]},{a:[-109,-178,-151],f:[.228,.255,.517]},{a:[-36,-180,-150],f:[.0662,.8926,.0412]}];
 for(const x of templates)for(const d of [0,-1,1])yield {a:x.a.map((s,i)=>i===1&&s+d>=-180?s+d:s),m:x.f.map(f=>T*f)};
 const angles=[-110,-109,-111,-179,-180,-178,-175,-174,-150,-149,-151,-35,-36,35,110,111];
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<42;i++){
  const a=Array.from({length:3},()=>angles[Math.floor(rnd()*angles.length)]),f=[rnd(),rnd(),rnd()],tot=f.reduce((a,b)=>a+b);
  yield {a,m:f.map(x=>T*x/tot)};
 }
}
export async function simplifyWhalePostGate(input,o,{progress=()=>{}}={}){
 if(!rejoinActive(o)||input?.partial||!input?.path?.length||!o.wind)return input;
 if(input.path.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return input;
 let r=input,tested=0,accepted=0;
 for(let round=0;round<2;round++){
  const p=r.path,gate=p.find(x=>x.finished&&x.leg===0);if(!gate)break;
  const gs=displayedGroups(p).filter(g=>g.leg===1);
  let winner=null;
  for(const win of windows(p,gs,gate).slice(0,8)){
   const start=p[win.from],end=p[win.to],T=(end.time-start.time)/M;
   for(const c of candidates(T,123456+win.i*131+win.j)){
    check(o);const a=c.a;if(a[0]===start.signed||a[2]===p[win.to+1]?.signed||a[0]===a[1]||a[1]===a[2])continue;
    tested++;
    if(tested%24===0){progress({phase:'whale-postgate-simplify',tested});await new Promise(r=>setTimeout(r,0));}
    const sol=fit(start,end,a,c.m,o);
    if(!sol||sol.z.q.total>=end.total-.02)continue;
    const candidate=await replay(r,o,win.from,win.to,sol);if(!candidate)continue;
    winner=candidate;break;
   }
   if(winner)break;
  }
  if(!winner)break;r=winner;accepted++;
 }
 if(!accepted)return input;
 const report={tested,accepted,beforeGroups:displayedGroups(input.path).length,afterGroups:displayedGroups(r.path).length,savedNM:input.path.at(-1).total-r.path.at(-1).total,savedMs:eta(input)-eta(r)};
 return {...r,whalePureTwa:{...r.whalePureTwa,postGateSimplify:report,eta:eta(r),groups:report.afterGroups,status:'verified'}};
}

// Preserve complete, audited TWA routes when a live fix moves a little off
// their predicted path. Retiming three opening holds can recover the same
// downstream position AND clock. Never copy a stored ETA or snap geometry.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition,positionAt,lonNorm,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {northQuality} from './whale-north-gate-71813.js';
import {sideNM} from './gate-direction-71740.js';
import {releaseCourseSeed} from './whale-course-seed-71838.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),check=o=>{if(o.cancel?.())throw Error('Izračun zaustavljen.');};
const same=(g,a,b)=>g?.type==='gate'&&((distance(g.a,a)<.00002&&distance(g.b,b)<.00002)||(distance(g.b,a)<.00002&&distance(g.a,b)<.00002));
export function rejoinActive(o){return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.avoid&&o.land?.galapagos&&o.targets?.length===2&&o.targets[0].approachSide===1&&same(o.targets[0],{lat:-1.85,lon:-90.45},{lat:-1.65,lon:-90.15})&&same(o.targets[1],{lat:-63.9,lon:-63.6},{lat:-63.7,lon:-63.15});}
const xy=(a,b)=>[60*lonNorm(b.lon-a.lon)*Math.cos((a.lat+b.lat)*R/2),60*(b.lat-a.lat)];
function sail(plan,start,goal,leg,o,trace=false){
 let a=start,path=trace?[a]:null,total=a.total??0;
 for(const {s,m} of plan){
  const w=o.wind(a.lat,a.lon,a.time);
  if(!w||!Number.isInteger(s)||Math.abs(s)>180||!(m>0)||a.time+m*M>o.maxTime+1)return null;
  const c={mode:'TWA',signed:s,h:a.mode==='TWA'&&a.signed===s?a.actualHdg:norm(Math.round(w.twd-s))};
  const z=integrateCommand(a,c,m,o.wind,o.boat,o.land,goal,trace);
  if(!z?.last)return null;
  if(trace)for(const [i,p] of z.samples.entries()){
   const done=z.finish&&i===z.samples.length-1;
   path.push({...p,leg,mode:'TWA',signed:s,hdg:c.h,actualHdg:p.hdg,total:total+p.nm,finished:done,gateCrossed:done,buoy:false,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),goal)))*R)});
  }
  total+=z.nm;a={...z,mode:'TWA',signed:s,actualHdg:z.last.hdg,hdg:c.h,total};
  if(z.finish)return {a,path,finish:true};
 }
 return {a,path,finish:false};
}
function fit(pl,start,target,i,j,k,o){
 let v=pl.map(x=>({...x}));const go=q=>{const z=sail(q,start,o.targets[0],0,o);return z&&!z.finish?z.a:null;};
 for(let iter=0;iter<18;iter++){
  check(o);const a=go(v);if(!a)return null;const e=xy(a,target),err=Math.hypot(...e);if(err<.00012)return v;
  const jac=[];for(const ix of [i,j]){const q=v.map(x=>({...x})),dt=Math.min(.35,q[k].m*.1);if(dt<.01)return null;q[ix].m+=dt;q[k].m-=dt;const b=go(q);if(!b)return null;jac.push(xy(a,b).map(x=>x/dt));}
  const [A,B]=jac[0],[C,D]=jac[1],det=A*D-B*C;if(Math.abs(det)<1e-10)return null;
  const u=(e[0]*D-e[1]*C)/det,w=(A*e[1]-B*e[0])/det,scale=Math.max(1,Math.abs(u)/20,Math.abs(w)/20);let ok=false;
  for(const f of [1,.5,.25,.125,.0625]){const q=v.map(x=>({...x}));q[i].m+=f*u/scale;q[j].m+=f*w/scale;q[k].m-=f*(u+w)/scale;if(q.some(x=>x.m<.25))continue;const z=go(q);if(z&&distance(z,target)<err){v=q;ok=true;break;}}
  if(!ok)return null;
 }return null;
}
function groupsFor(r,o){
 const p=r?.path;if(!p?.length||p.length>20000||r.partial||p[0].time>o.departure||end(r).time<=o.departure||p.filter(x=>x.finished).length!==2||p.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return null;
 if(!positionAt(p,o.departure)||distance(positionAt(p,o.departure),o.start)>1)return null;
 const groups=displayedGroups(p).filter(g=>g.end.time>o.departure).map(g=>({s:p[g.first].signed,leg:g.leg,finished:!!g.end.finished,end:g.end.time,node:g.end}));
 if(groups[0]?.leg!==0||groups.length>180||groups.filter(g=>g.finished).length!==2)return null;
 // Require the saved crossings to be on the actual two target lines.
 for(const g of groups.filter(g=>g.finished)){const t=o.targets[g.leg];if(!t||Math.abs(sideNM(t,g.node))>.001||distance(t.a,g.node)>distance(t.a,t.b)+.001||distance(t.b,g.node)>distance(t.a,t.b)+.001)return null;}
 return groups;
}
async function replay(groups,pl,o,origin,bestEta){
 const rest=groups.map(g=>({...g}));let t=origin.time;
 for(let i=0;i<pl.length;i++){t+=pl[i].m*M;rest[i].end=t;rest[i].s=pl[i].s;}
 const cmds=[];
 for(const a of rest){const q=cmds.at(-1);if(q&&q.leg===a.leg&&!q.finished&&q.s===a.s){q.end=a.end;q.finished=a.finished;}else cmds.push(a);}
 let a=origin,path=[origin];
 for(const g of cmds){check(o);const target=o.targets[g.leg],m=(g.end-a.time)/M;if(m<=0)return null;
  const allowance=g.finished?Math.min(3*H,o.maxTime-g.end):0;
  // Let the final command truly intercept the directed gate, not stop at
  // an old coordinate; all intermediate commands keep their absolute clock.
  const z=sail([{s:g.s,m:(g.end+allowance-a.time)/M}],a,target,g.leg,o,true);
  if(!z||z.finish!==g.finished)return null;path.push(...z.path.slice(1));a=path.at(-1);
  if(a.time>=bestEta)return null;
  if(g.finished&&Math.min(distance(a,target.a),distance(a,target.b))<(g.leg===0?.35:.2)-1e-7)return null;
 }
 if(!a.finished||a.leg!==1)return null;
 const i=path.findIndex(x=>x.finished&&x.leg===0);
 if(!northQuality({path:path.slice(0,i+1),partial:false},o.targets[0]).normal)return null;
 const r={path,iso:[],partial:false,completedLegs:2,remaining:0,horizon:o.maxTime};
 const audit=await verifyFinal(r,o);if(!audit.checked)return null;
 return {...r,gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true},risk:routeRisk(path,o.wind,o.boat)};
}
export async function recoverWhaleCourse(base,o,{history=[],seeds=[],progress=()=>{},includeRelease=true}={}){
 if(!rejoinActive(o)||o.cancel?.())return base;
 const origin={...o.start,time:o.departure,total:0},baselineEta=base?.partial?Infinity:end(base).time;
 let winner=base;
 const report={baselineEta:Number.isFinite(baselineEta)?baselineEta:null,tested:0,solved:0,replayed:0,selectedEta:null},seen=new Set();
 const sources=[...(includeRelease?[releaseCourseSeed(o)]:[]),...seeds,...history.filter(r=>r.boat===o.boat.name)].filter(Boolean);
 const rows=sources.map(r=>groupsFor(r,o)).filter(Boolean).sort((a,b)=>a.at(-1).end-b.at(-1).end);
 for(const groups of rows.slice(0,5)){
  check(o);const key=groups.map(g=>g.s+':'+g.end).join('|');if(seen.has(key))continue;seen.add(key);
  // A candidate whose old schedule is substantially slower is unlikely
  // to beat the incumbent via a tiny opening correction.
  if(groups.at(-1).end>baselineEta+3*H)continue;
  const offer=async pl=>{report.replayed++;const r=await replay(groups,pl,o,origin,winner.partial?Infinity:end(winner).time);if(r)winner=r;};
  await offer([]);
  const plan=groups.map((g,i)=>({s:g.s,m:(g.end-(i?groups[i-1].end:origin.time))/M}));
  for(let n=3;n<=Math.min(7,groups.filter(g=>g.leg===0).length-1);n++){
   const target=groups[n-1].node;if(target.time>origin.time+8*H)continue;
   let solved=0;
   scan: for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){
    check(o);report.tested++;const q=fit(plan.slice(0,n),origin,target,i,j,k,o);if(!q)continue;
    report.solved++;solved++;await offer(q);if(solved>=4)break scan;
   }
   progress({phase:'whale-live-rejoin',tested:report.tested,eta:end(winner).time});await new Promise(r=>setTimeout(r,0));
   // The original clock and geometry have been recovered. Do not spend
   // another full search attempting to reproduce the same week-long plan.
   if(winner!==base&&Math.abs(end(winner).time-groups.at(-1).end)<1000)break;
  }
 }
 if(winner===base)return base;
 report.selectedEta=end(winner).time;
 return {...base,...winner,whalePureTwa:{...base.whalePureTwa,liveRejoin:report,eta:end(winner).time,groups:displayedGroups(winner.path).length,status:'verified'}};
}

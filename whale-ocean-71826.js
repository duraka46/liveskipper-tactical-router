// Fixed-work ocean search and explicit final-gate hook removal for Xmas Whale.
// All schedules are evaluated by the same real integration kernel.
import {distance,targetPosition,integrateCommand,norm,diff,R,sailingBearing,lonNorm,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {galapagosSide,northQuality} from './whale-north-gate-71813.js';
const H=3600000,M=60000,end=r=>r.path.at(-1),angle=s=>lonNorm(Math.round(s));
export const oceanLeg=(origin,g)=>g?.type==='gate'&&distance(origin,targetPosition(origin,g))>=1200;
export const oceanProfile=(rotate=-12)=>({id:'locked-wide-ocean-'+rotate,step:30,bin:.16,keep:4,cap:300,vmg:true,vmgWeight:.04,rotated:true,rotate,extra:true,minMargin:.2,width:14});
export function whaleHorizon(departure,limit,hours,boat){
 if(!(hours>0))return limit;
 return Math.min(limit,departure+(boat?.name==='Xmas Whale'&&boat.referenceOnly===true&&hours===168?204:hours)*H);
}
const copy=p=>p.map(x=>({...x}));
// Direct gate approach: drop only a short final opposite-tack hook; test
// actual arrival with the preceding polar angle and integer neighbours.
// Keep earlier maneuvers movable so the direct hold can cross the segment.
export async function tryDirectGate({plan,offer,cancel=()=>false,yieldWork=()=>new Promise(r=>setTimeout(r,0)),progress=()=>{}}){
 const last=plan.at(-1),prev=plan.at(-2),report={tested:0,accepted:0};
 if(plan.length<4||last.m>30||Math.sign(last.s)===Math.sign(prev.s)||Math.abs(prev.s)>45||Math.abs(last.s)>45)return report;
 const base=copy(plan.slice(0,-1)),seen=new Set();
 async function test(p){
  if(cancel())throw Error('Izračun zaustavljen.');
  if(p.some(x=>x.m<=0))return;
  for(const da of [-1,0,1]){
   const q=copy(p);q.at(-1).s=angle(prev.s+da);
   const k=q.map(x=>x.s+':'+x.m).join('|');if(seen.has(k))continue;seen.add(k);
   report.tested++;if(await offer(q))report.accepted++;
   if(report.tested%64===0){progress(report);await yieldWork();}
  }
 }
 for(const a of [-20,-10,0,10,20])for(const b of [-20,-10,0,10,20])for(const c of [-16,-8,0,8,16]){
  const p=copy(base);p[0].m+=a;p[1].m+=b;p.at(-2).m+=c;await test(p);
 }
 for(let i=1;i<base.length-1;i++)for(const dt of [-30,-20,-10,-5,5,10,20,30])for(const ds of [-12,-6,0,6,12]){
  const p=copy(base);p[i].m+=dt;p.at(-2).m+=ds;await test(p);
  if(report.tested>=1050)return report;
 }
 return report;
}
const isPure=r=>r?.path?.length>1&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed));
function planOf(path){return displayedGroups(path).map(g=>({s:path[g.first].signed,m:(g.end.time-g.start.time)/M}));}
// Reconstruct SEARCH commands from an unchanged audited prefix. The search
// can have a different midpoint cadence: no raw sample is accepted.
async function join(prefix,tail,o,leg){
 const g=o.targets[leg],path=prefix.slice(),plan=planOf(tail.path);let p=path.at(-1);
 for(let i=0;i<plan.length;i++){
  const a=plan[i],w=o.wind(p.lat,p.lon,p.time);if(!w)return null;
  const c={mode:'TWA',signed:a.s,h:p.mode==='TWA'&&p.signed===a.s?p.actualHdg:norm(Math.round(w.twd-a.s))};
  const m=i===plan.length-1?(o.maxTime-p.time)/M:a.m;
  if(!(m>0))return null;
  const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,true);
  if(!z?.samples?.length)return null;
  const total=p.total??0;
  for(const [j,x] of z.samples.entries()){
   const done=z.finish&&j===z.samples.length-1,previous=path.at(-1);
   path.push({...x,mode:'TWA',signed:a.s,hdg:c.h,actualHdg:x.hdg,leg,total:total+x.nm,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(previous,targetPosition(previous,g)))*R)});
  }
  p=path.at(-1);
  if(z.finish){
   if(Math.min(distance(p,g.a),distance(p,g.b))<.2-1e-7)return null;
   const r={path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0,horizon:o.maxTime};
   const audit=await verifyFinal(r,o);if(!audit.checked)return null;
   return {...r,commandAudit:{...audit,scheduleVerified:true,adopted:true},gateAudit:audit.gateAudit,risk:routeRisk(path,o.wind,o.boat)};
  }
 }
 return null;
}
export async function exactArchivedRoute(sources,o){
 for(const r of sources){
  if(!isPure(r)||distance(r.path[0],o.start)>.00001||Math.abs(r.path[0].time-o.departure)>1||end(r).time>o.maxTime+1)continue;
  const a=await verifyFinal(r,o);if(!a.checked)continue;
  let valid=true;
  for(let leg=0;leg<o.targets.length;leg++){
   const k=r.path.findIndex(p=>p.leg===leg&&p.finished),g=o.targets[leg];if(k<0)continue;
   if(galapagosSide(g)){
    const first=r.path.findIndex((p,i)=>i>0&&p.leg===leg);
    const q=northQuality({path:r.path.slice(first-1,k+1),partial:false},g);
    if(!q.normal||q.marginNM<.35-1e-7)valid=false;
   }
  }
  if(valid)return {...r,commandAudit:{...a,scheduleVerified:true},gateAudit:a.gateAudit};
 }
 return null;
}
// Independent complete-course challenger from the *exact* previously
// audited final-leg departure. A faster first gate need not give a faster
// finish, so retain the earlier gate route as a candidate.
export async function challengeArchivedOcean(seed,o,search,progress=()=>{}){
 if(!seed||o.targets.length<1)return null;
 const leg=o.targets.length-1,g=o.targets[leg];if(g.type!=='gate')return null;
 const i=leg===0?0:seed.path.findIndex((p,k)=>k>0&&p.leg===leg);
 if(i<0||!oceanLeg(seed.path[i],g))return null;
 const origin=seed.path[i],prefix=seed.path.slice(0,i+1);
 if(o.cancel?.())throw Error('Izračun zaustavljen.');
 const deadline=seed.partial?o.maxTime:Math.min(o.maxTime,end(seed).time);
 const z=await search(origin,g,{...o,maxTime:deadline},leg,oceanProfile(-12),progress);
 let best=z?.reached&&isPure(z)?await join(prefix,z,{...o,maxTime:deadline},leg):null;
 // A partial plan close to the finish is a useful exact prefix too. Reopen
 // at a real command boundary, not a resampled/interpolated position.
 if(seed.partial&&distance(end(seed),targetPosition(end(seed),g))<=400&&end(seed).time+M<o.maxTime){
  const groups=displayedGroups(seed.path).filter(x=>x.leg===leg&&x.end.time<=end(seed).time-4*H);
  const k=groups.at(-1)?.last;
  // displayedGroups provides first/last node indexes (fall back to time).
  const idx=Number.isInteger(k)?k:seed.path.findIndex(p=>p.time===groups.at(-1)?.end.time);
  if(idx>i&&distance(seed.path[idx],targetPosition(seed.path[idx],g))<=650){
   const initial=seed.path[idx],cap=best?Math.min(o.maxTime,end(best).time):o.maxTime;
   const q=await search(initial,g,{...o,maxTime:cap},leg,{...oceanProfile(-12),step:12,bin:.08,cap:160},progress);
   const r=q?.reached&&isPure(q)?await join(seed.path.slice(0,idx+1),q,{...o,maxTime:cap},leg):null;
   if(r&&(!best||end(r).time<end(best).time))best=r;
  }
 }
 return best;
}

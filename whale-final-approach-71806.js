// Final approach challenge for the audited one-gate Xmas Whale route.
// Re-sail the actual finite gate, not a waypoint near its buoy. The
// incumbent is preserved unless a strictly faster schedule passes replay.
import {whaleGateMode} from './whale-next-gate-71794.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {distance,gateFraction,gatePoint,sailingBearing,targetPosition,integrateCommand,norm,diff,R,routeRisk} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time;
const windows=[10,20,30,45,60,90,120],fractions=[.01,.025,.05,.1,.2,.3,.5,.7,.85,.9,.95,.975,.99],angles=[-180,-175,175,-150,150,-110,110,-35,35];
function commands(p,g,o,w){
 const map=new Map(),add=(c)=>map.set(c.mode+':'+(c.mode==='TWA'?c.signed:c.h),c);
 if(o.steeringMode!=='twa'){
  for(const h of [p.hdg,p.actualHdg])if(Number.isFinite(h))add({mode:'HDG',h:norm(Math.round(h))});
  for(const f of fractions){
   const b=sailingBearing(p,gatePoint(g,f));
   for(let delta=-3;delta<=3;delta++)add({mode:'HDG',h:norm(Math.round(b)+delta)});
  }
 }
 if(o.steeringMode!=='heading')for(const s of angles)add({mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s&&Number.isFinite(p.actualHdg)?p.actualHdg:norm(Math.round(w.twd-s))});
 return [...map.values()];
}
export async function challengeWhaleFinalApproach(seed,o,config={}){
 if(!whaleGateMode(o)||o.cancel?.()||!o.wind||o.avoid&&!o.land||!seed?.path?.length||seed.partial||!seed.path.at(-1).finished)return seed;
 if(!(await verifyFinal(seed,o)).checked)return seed;
 const started=Date.now(),g=o.targets[0],end=eta(seed),width=distance(g.a,g.b),minMargin=Math.min(.3,width*.1),hits=[];
 if(!(width>0))return seed;
 const deadline=Math.min(o.maxTime,end+30*M),seen=new Set();let tested=0;
 for(const minutes of windows){
  if(o.cancel?.())return seed;
  const k=seed.path.findIndex(x=>x.time>=end-minutes*M);
  if(k<1||k>=seed.path.length-1||seen.has(k))continue;
  seen.add(k);
  const p=seed.path[k],w=o.wind(p.lat,p.lon,p.time);
  if(!w)continue;
  for(const c of commands(p,g,o,w)){
   if(o.cancel?.())return seed;
   tested++;
   const z=integrateCommand(p,c,(deadline-p.time)/M,o.wind,o.boat,o.land,g,false);
   if(!z?.finish||z.time>=end-1)continue;
   const margin=Math.min(distance(z,g.a),distance(z,g.b));
   if(margin<minMargin||gateFraction(z,g)<-1e-8||gateFraction(z,g)>1+1e-8)continue;
   hits.push({k,c,margin,time:z.time});
  }
 }
 hits.sort((a,b)=>a.time-b.time||b.margin-a.margin||a.k-b.k);
 for(const hit of hits.slice(0,20)){
  if(o.cancel?.())return seed;
  const {k,c}=hit,p=seed.path[k],path=seed.path.slice(0,k+1),z=integrateCommand(p,c,(deadline-p.time)/M,o.wind,o.boat,o.land,g,true);
  if(!z?.finish||!z.samples?.length||z.time>=end-1)continue;
  let total=p.total??0;
  for(const [i,x] of z.samples.entries()){
   total+=x.nm;
   const done=i===z.samples.length-1,prev=path.at(-1);
   path.push({...x,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,total,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,g)))*R)});
  }
  const r={...seed,path,iso:[],partial:false,completedLegs:1,remaining:0,stopReason:undefined};
  const a=await verifyFinal(r,o);
  if(o.cancel?.())return seed;
  if(!a.checked)continue;
  return {...r,gateAudit:a.gateAudit,commandAudit:{...a,adopted:true,scheduleVerified:true},risk:routeRisk(path,o.wind,o.boat),whaleFinalApproach:{status:'adopted',baselineEta:end,savedMs:end-z.time,marginNM:hit.margin,command:c,switchTime:p.time,switchPosition:{lat:p.lat,lon:p.lon},tested,elapsedMs:Date.now()-started}};
 }
 return {...seed,whaleFinalApproach:{status:'retained',baselineEta:end,savedMs:0,tested,elapsedMs:Date.now()-started}};
}

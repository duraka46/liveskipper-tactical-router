// Same-tack coherent steering challenger. Rejoin a real upstream position
// using one steering mode, with two independently solved hold durations.
// This avoids the endpoint drift that defeats isolated angle substitutions.
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {createIntegralCache} from './joint-integral-cache-71777.js';
import {gateMarginRequirements} from './joint-rounds-71777.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {distance,norm,lonNorm,gateFraction,routeRisk,diff,sailingBearing,targetPosition,R} from './core-71750.js';
const M=60000,eta=r=>r.path.at(-1).time;
const key=a=>a.mode==='TWA'?`T${a.signed}`:`H${a.h}`;
const switches=p=>p.slice(1).filter((x,i)=>x.leg===p[i].leg&&x.mode!==p[i].mode).length;
export const coherentSwitches=r=>switches(displayedGroups(r.path));
function compact(p){const a=[];for(const x of p){const prev=a.at(-1);if(prev&&prev.leg===x.leg&&!prev.final&&key(prev)===key(x)){prev.mins+=x.mins;prev.final=x.final;}else a.push({...x});}return a;}
const mean=xs=>xs[0]+xs.reduce((s,x)=>s+lonNorm(x-xs[0]),0)/xs.length;
async function scenarioGuard(base,o,scenarios){
 if(!['adaptive','endurance'].includes(o.routeStrategy))return async()=>true;
 if(scenarios.length<2)return o.routeStrategy==='adaptive'?null:async()=>true;
 const ref=makeRouteReference(base,o.targets),old=[];if(!ref)return null;
 for(const s of scenarios.slice(0,-1)){const q={...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)},r=await replayPreviousRoute(ref,q);if(!r?.ok)return null;old.push({q,eta:r.eta});}
 return async candidate=>{const ref=makeRouteReference(candidate,o.targets);if(!ref)return false;for(const x of old){const r=await replayPreviousRoute(ref,x.q);if(!r?.ok||r.eta>x.eta+1)return false;}return true;};
}
function groupsOf(r){return displayedGroups(r.path).map(g=>({...g,h:Math.round(r.path[g.first].hdg),signed:g.mode==='TWA'?Math.round(r.path[g.first].signed):undefined,mins:(g.end.time-g.start.time)/M,final:!!g.end.finished}));}
function command(p,a,w){return a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:norm(Math.round(w.twd-a.signed))}:{mode:'HDG',h:a.h};}
function values(path,g,mode){return path.slice(g.first,g.last+1).map(z=>mode==='HDG'?(z.actualHdg??z.hdg):lonNorm(z.twd-(z.actualHdg??z.hdg)));}
function order(mode,h,mins,leg){return {mode,h:mode==='HDG'?norm(h):0,signed:mode==='TWA'?h:undefined,mins,leg,final:false};}
export function coherentWindows(r){
 const g=groupsOf(r),out=[],before=switches(g),twas=g.map(x=>values(r.path,x,'TWA'));
 for(let i=0;i<g.length-1;i++){
  if(g[i].final)continue;
  let mins=g[i].mins,sign=Math.sign(twas[i][0]);
  if(!sign||twas[i].some(x=>Math.sign(x)!==sign))continue;
  for(let j=i+1;j<Math.min(g.length,i+7);j++){
   if(g[j].leg!==g[i].leg||g[j].final||twas[j].some(x=>Math.sign(x)!==sign))break;
   mins+=g[j].mins;if(mins>480)break;
   const run=g.slice(i,j+1);if(run.every(x=>x.mode===run[0].mode)||mins<10)continue;
   for(const mode of ['TWA','HDG']){
    const gain=before-switches([...g.slice(0,i),{...g[i],mode},...g.slice(j+1)]);if(gain<=0)continue;
    const angles=run.flatMap(x=>values(r.path,x,mode)),avg=mean(angles),spread=Math.max(...angles.map(x=>lonNorm(x-avg)))-Math.min(...angles.map(x=>lonNorm(x-avg)));
    if(spread>20)continue;
    const a=Math.round(avg),ends=[Math.round(mean(values(r.path,run[0],mode))),Math.round(mean(values(r.path,run.at(-1),mode)))];
    const heads=[...new Set([a,a-1,a+1,a-2,a+2,a-3,a+3,a-4,a+4,...ends])];
    const pairs=[];
    for(const h1 of heads)for(const h2 of heads){if(Math.abs(h1-h2)<2||Math.abs(h1-h2)>10||mode==='TWA'&&(Math.sign(h1)!==sign||Math.sign(h2)!==sign||Math.abs(h1)>179||Math.abs(h2)>179))continue;
     // Sample brackets of local mean and representative end angles first.
     const score=Math.abs((h1+h2)/2-avg)+.08*(Math.abs(h1-ends[0])+Math.abs(h2-ends[1]));pairs.push({h1,h2,score});}
    pairs.sort((a,b)=>a.score-b.score||a.h1-b.h1||a.h2-b.h2);
    if(pairs.length)out.push({i,j,mode,gain,mins,pairs,spread});
   }
  }
 }
 return {groups:g,windows:out.sort((a,b)=>b.gain-a.gain||b.j-b.i-(a.j-a.i)||a.i-b.i||a.mode.localeCompare(b.mode))};
}
export async function simplifyCoherentHolds(base,o,{scenarios=[],progress=()=>{},maxCoherentTrials=4200,maxCoherentReplays=480}={}){
 if(!base?.commandAudit?.checked||base.partial||o.boat?.name==='Xmas Whale'||o.steeringMode!=='auto'||o.tacticalOptimizer===false||o.cancel?.()||!o.targets?.length||o.targets.some(g=>g.type!=='gate')||o.avoid&&!o.land)return base;
 if(coherentSwitches(base)<1||displayedGroups(base.path).length>100||base.path.filter(p=>p.finished).length!==o.targets.length)return base;
 const guard=await scenarioGuard(base,o,scenarios);if(!guard)return base;
 const begun=performance.now(),widths=o.targets.map(g=>distance(g.a,g.b));if(widths.some(w=>w<=0))return base;
 const margins=gateMarginRequirements(base,o),{run:integral}=createIntegralCache(o.wind,o.boat,o.avoid?o.land:null,o.targets);
 const report={status:'retained',before:coherentSwitches(base),after:coherentSwitches(base),beforeGroups:displayedGroups(base.path).length,afterGroups:displayedGroups(base.path).length,tested:0,localValid:0,replays:0,verified:0,baselineEta:eta(base),selectedEta:eta(base),savedMs:0,passes:[]};
 function move(p,a,trace=false){
  const w=o.wind(p.lat,p.lon,p.time),goal=o.targets[a.leg];if(!w||!goal)return null;
  const c=command(p,a,w),cap=(o.maxTime-p.time)/M;if(cap<=0||!a.final&&a.mins>cap+1e-8||a.mins<=.001)return null;
  const z=integral(p,c,Math.min(cap,a.mins+(a.final?120:0)),goal,trace);
  return z?.last&&!!z.finish===a.final?{...z,mode:c.mode,h:c.h,signed:c.signed,actualHdg:z.last.hdg,cmd:c}:null;
 }
 const xy=(p,e)=>[lonNorm(p.lon-e.lon)*60*Math.cos(e.lat*R),(p.lat-e.lat)*60];
 function solve(start,end,leg,mode,h1,h2,total){
  const evalAt=(a,b)=>{if(a<1||b<1||a+b>total+15)return null;const p=move(start,order(mode,h1,a,leg));return p&&move(p,order(mode,h2,b,leg));};
  let a=total/2,b=total/2;
  for(let k=0;k<6;k++){
   const z=evalAt(a,b);if(!z)return null;const v=xy(z,end),err=Math.hypot(...v);
   if(err<.0005){if(Math.abs(a+b-total)<8)return {a,b,err};return null;}
   const u=evalAt(a+.5,b),w=evalAt(a,b+.5);if(!u||!w)return null;
   const vu=xy(u,end),vw=xy(w,end),A=(vu[0]-v[0])*2,B=(vw[0]-v[0])*2,C=(vu[1]-v[1])*2,D=(vw[1]-v[1])*2,det=A*D-B*C;
   if(Math.abs(det)<.00015)return null;const da=(-v[0]*D+B*v[1])/det,db=(C*v[0]-A*v[1])/det;
   if(Math.abs(da)+Math.abs(db)>total*1.5)return null;a+=da;b+=db;
  }
  return null;
 }
 function replay(p0,trace=false){
  let p={...base.path[0]},path=trace?[p]:null,leg=0,total=0,commands=0;
  for(const a of p0){
   if(o.cancel?.()||a.leg!==leg)return null;const z=move(p,a,trace);if(!z)return null;
   if(a.final){const f=gateFraction(z,o.targets[leg]);if(Math.min(f,1-f)*widths[leg]+1e-8<margins[leg])return null;}
   commands++;
   if(trace)for(const [i,n] of z.samples.entries()){
    const done=z.finish&&i===z.samples.length-1,last=path.at(-1);
    path.push({...n,mode:z.mode,hdg:z.h,signed:z.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!o.targets[leg].buoy,commands,lastTurn:p.time,vmg:n.bsp*Math.cos(diff(n.hdg,sailingBearing(last,targetPosition(last,o.targets[leg])))*R)});
   }
   total+=z.nm;p=z;if(z.finish)leg++;
  }
  return leg===o.targets.length?{eta:p.time,path}:null;
 }
 let incumbent=base;
 // Reserve deterministic budgets for subsequent passes, so an accepted first
 // simplification does not prevent independent later improvements.
 for(let pass=0;pass<3&&report.tested<maxCoherentTrials&&report.replays<maxCoherentReplays;pass++){
  const {groups:g,windows}=coherentWindows(incumbent);if(!windows.length)break;
  const maxLocal=Math.min(maxCoherentTrials,report.tested+Math.ceil(maxCoherentTrials/3)),maxReplay=Math.min(maxCoherentReplays,report.replays+Math.ceil(maxCoherentReplays/3));
  const candidates=[],before=switches(g),baseGroups=g.length;
  const selected=windows.slice(0,100);
  for(let k=0;k<Math.max(...selected.map(x=>x.pairs.length));k++){
   for(const w of selected){if(report.tested>=maxLocal||o.cancel?.())break;const pair=w.pairs[k];if(!pair)continue;report.tested++;
    const a=g[w.i],e=g[w.j].end,q=solve(a.start,e,a.leg,w.mode,pair.h1,pair.h2,w.mins);if(!q)continue;
    const delta=(q.a+q.b-w.mins)*60;if(delta>10)continue;report.localValid++;
    // Round new durations to whole seconds. Full physical replay, not local
    // endpoint approximation, decides whether the result is adopted.
    const p=compact([...g.slice(0,w.i),order(w.mode,pair.h1,Math.round(q.a*60)/60,a.leg),order(w.mode,pair.h2,Math.round(q.b*60)/60,a.leg),...g.slice(w.j+1)]);
    const gain=before-switches(p);if(gain<=0||p.length>baseGroups)continue;
    candidates.push({p,gain,delta,i:w.i,j:w.j});
   }
   if(k%2===0){progress({phase:'coherent-holds',tested:report.tested,total:maxCoherentTrials});await new Promise(r=>setTimeout(r,0));}
   if(report.tested>=maxLocal||o.cancel?.())break;
  }
  if(o.cancel?.())return base;
  candidates.sort((a,b)=>b.gain-a.gain||a.delta-b.delta||a.i-b.i||a.j-b.j);
  const ranked=[];
  for(const c of candidates){if(report.replays>=maxReplay||o.cancel?.())break;report.replays++;const r=replay(c.p);if(r&&r.eta<=eta(incumbent))ranked.push({...c,eta:r.eta});}
  ranked.sort((a,b)=>b.gain-a.gain||a.eta-b.eta||a.p.length-b.p.length);
  let accepted=false;
  for(const x of ranked.slice(0,24)){
   const z=replay(x.p,true);if(!z?.path||z.eta>eta(incumbent))continue;
   const candidate={...incumbent,path:z.path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
   if(coherentSwitches(candidate)>=coherentSwitches(incumbent)||displayedGroups(z.path).length>baseGroups)continue;
   const audit=await verifyFinal(candidate,o);if(!audit.checked||!await guard(candidate))continue;
   if(o.cancel?.())return base;
   report.verified++;report.passes.push({gain:coherentSwitches(incumbent)-coherentSwitches(candidate),savedMs:eta(incumbent)-z.eta});
   incumbent={...candidate,risk:routeRisk(z.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:z.eta-eta(base)}};accepted=true;break;
  }
  if(!accepted)break;
 }
 if(o.cancel?.())return base;
 report.status=incumbent===base?'retained':'adopted';report.after=coherentSwitches(incumbent);report.afterGroups=displayedGroups(incumbent.path).length;report.selectedEta=eta(incumbent);report.savedMs=eta(base)-eta(incumbent);report.elapsedMs=Math.round(performance.now()-begun);
 return {...incumbent,coherentHolds:report};
}

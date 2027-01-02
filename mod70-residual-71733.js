// Final residual search: inspect the executable schedule, not the pre-repair
// isochrone. Recompute candidates after every accepted change. No fixed
// heading, speed multiplier, artificial maneuver loss or abandoned main run.
import {displayedGroups,auditPrintedSchedule} from './commands-71715.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {diff,norm,lonNorm,distance,integrateCommand,bestVMG,speed,R,routeRisk} from './core-71714.js';
import {betterManeuver} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,actual=p=>p.actualHdg??p.hdg,mins=g=>(g.end.time-g.start.time)/M;
export const residualPolicy=Object.freeze({windows:3,candidates:6,minWind:30,maxTurnMinutes:45,minHoldMinutes:45});
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length&&!o.cancel?.();
function rejoin(p,gs,i,index){
 const g=gs[i],a=p[index],mark=p.findIndex((q,k)=>k>index&&q.leg===g.leg&&q.finished);
 if(mark<0||p[mark].time-a.time<75*M)return null;
 let end=mark,virtual=false;
 if(p[mark].time-a.time>24*H){
  // Select an actual future schedule boundary; if a very long order
  // spans the window, use a real path sample instead of skipping it.
  const next=gs.slice(i+1).find(q=>q.leg===g.leg&&!q.end.finished&&q.end.time-a.time>=6*H&&q.end.time-a.time<=12*H);
  end=next?.last??p.findIndex((q,k)=>k>index&&q.leg===g.leg&&!q.finished&&q.time-a.time>=8*H);
  if(end<0||end>=mark)return null;virtual=true;
 }
 return {index,leg:g.leg,end,virtual,anchorTime:a.time};
}
function angleAt(p,g,index,o,cache){
 const a=p[index],w=o.wind(a.lat,a.lon,a.time);
 if(!w||!Number.isFinite(w.tws)||!Number.isFinite(w.twd))return null;
 const h=g.mode==='TWA'?norm(w.twd-p[g.first].signed):actual(p[g.first]),twa=diff(h,w.twd),up=twa<80,down=twa>110;
 if(!up&&!down)return null;
 // Exact WASM VMG, cached per identical wind magnitude; no wind rounding.
 let v=cache.get(w.tws);if(!v){v=bestVMG(w.tws,o.boat);cache.set(w.tws,v);}
 const best=up?v.up:v.down,vmg=(up?1:-1)*speed(w.tws,twa,o.boat)*Math.cos(twa*R);
 if(!(best.v>0))return null;
 return {h,w,twa,best,up,ratio:vmg/best.v,side:Math.sign(lonNorm(h-w.twd))||1};
}
export function residualWindows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),res=[],cache=new Map();
 for(let i=0;i<gs.length;i++){
  const g=gs[i],before=gs[i-1],next=gs[i+1],duration=mins(g);
  if(before&&next&&g.leg===before.leg&&g.leg===next.leg&&!g.end.finished&&duration>0&&duration<=residualPolicy.maxTurnMinutes){
   const b=actual(before.end),h=actual(p[g.first]),n=actual(p[next.first]);
   if(diff(b,n)<=30&&diff(b,h)>=45&&diff(actual(g.end),n)>=45){
    const w=rejoin(p,gs,i,g.first-1);
    if(w)res.push({kind:'isolated-reversal',w,headings:[...new Set([norm(Math.round(n)),norm(Math.round(b))])],hold:60,score:(duration<=8?200:65)+diff(b,h)/10,duration});
   }
  }
  if(duration<residualPolicy.minHoldMinutes)continue;
  // Sample the START and intermediate points of long commands. Gate-ending
  // holds are deliberately included; they can be just as pinched as any
  // other hold. Use time-uniform samples rather than one test per node.
  let last=-Infinity,chosen=null;
  for(let k=g.first-1;k<g.last;k++){
   const a=p[k];if(a.time-last<45*M||g.end.time-a.time<45*M)continue;last=a.time;
   const x=angleAt(p,g,k,o,cache);if(!x)continue;
   const deficit=x.up?x.best.a-x.twa:x.twa-x.best.a;
   if(x.up?(x.w.tws<residualPolicy.minWind||deficit<4||x.ratio>=.98):(x.w.tws<12||deficit<8||x.ratio>=.90))continue;
   // Check persistence using the actual samples of the same issued
   // order, not an instantaneous low speed caused by one wind boundary.
   const k2=p.findIndex((q,j)=>j>k&&j<=g.last&&q.time-a.time>=25*M);
   if(k2<0)continue;const y=angleAt(p,g,k2,o,cache);
   if(!y||y.up!==x.up||y.ratio>=(x.up?.997:.97))continue;
   const w=rejoin(p,gs,i,k);if(!w)continue;
   const hdg=v=>norm(Math.round(x.w.twd+x.side*v)),headings=[hdg(x.best.a),hdg(x.best.a+(x.up?-4:4))].filter(h=>diff(h,x.h)>=2);
   if(!headings.length)continue;
   const score=(1-x.ratio+1-y.ratio)*100*(x.up&&x.w.tws>=38?2:1)*(a.time-p[0].time<=36*H?1.3:1);
   const v={kind:x.up?'upwind-deficit':'downwind-deficit',w,headings:[...new Set(headings)],hold:60,score,angle:x.twa,optimal:x.best.a,ratio:x.ratio,tws:x.w.tws};
   if(!chosen||v.score>chosen.score)chosen=v;
  }
  if(chosen)res.push(chosen);
 }
 return res.sort((a,b)=>b.score-a.score);
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
export async function challengeResidualTactics(base,o,{scenarios=[],progress=()=>{},solveWindows=null}={}){
 if(!eligible(base,o))return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,tested:0,verified:0,scans:0,windows:[],trials:[]},old=[];
 if(o.routeStrategy==='adaptive'){
  if(scenarios.length<2)return base;
  for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 }
 let winner=base,attempted=[],priorKind=null;
 // Three bounded tactical windows, up to two searches per window. Alternate
 // residual VMG and isolated reversals, so an early storm cannot starve the
 // later course cleanup. Always rescan the currently accepted geometry.
 for(let pass=0;pass<residualPolicy.windows;pass++){
  if(o.cancel?.())return base;
  const ref=winner,windows=residualWindows(ref,o).filter(x=>!attempted.some(a=>a.kind===x.kind&&a.leg===x.w.leg&&Math.abs(a.time-x.w.anchorTime)<45*M&&distance(a.pos,ref.path[x.w.index])<12));
  report.scans++;
  if(!windows.length)break;
  const reversal=x=>x.kind==='isolated-reversal';
  const x=(priorKind===null?windows.find(q=>q.kind==='upwind-deficit'):windows.find(q=>reversal(q)!==priorKind))??windows[0];
  priorKind=reversal(x);attempted.push({kind:x.kind,leg:x.w.leg,time:x.w.anchorTime,pos:ref.path[x.w.index]});
  report.windows.push({kind:x.kind,time:x.w.anchorTime,leg:x.w.leg,headings:x.headings,ratio:x.ratio,tws:x.tws});
  const tasks=[];
  for(const h of x.headings.slice(0,2)){
   const minutes=Math.min(x.hold,(ref.path[x.w.end].time-x.w.anchorTime)/M-10);
   const z=integrateCommand(ref.path[x.w.index],{mode:'HDG',h},minutes,o.wind,o.boat,o.land,o.targets[x.w.leg],true);
   if(z?.samples?.length&&!z.finish)tasks.push({w:x.w,forced:{h,minutes,z}});
  }
  let pending=null;if(solveWindows&&tasks.length>1)try{pending=solveWindows(ref,tasks,o,()=>{});}catch{}
  for(const [i,t] of tasks.entries()){
   if(o.cancel?.())return base;
   const row={window:pass,kind:x.kind,heading:t.forced.h,time:x.w.anchorTime,hold:t.forced.minutes};report.trials.push(row);report.tested++;
   progress({phase:'mod70-residual',tested:report.tested,total:residualPolicy.candidates});
   let q;try{q=pending?await pending[i]:undefined;if(q===undefined)q=await resolveWindow(ref,o,t.w,t.forced);}catch{row.status='failed';continue;}
   if(!q?.path?.length){row.status='infeasible';continue;}
   row.gainMs=eta(ref)-eta(q);const m=betterManeuver(q,winner,base);row.minimumGainMs=m.minimumGainMs;row.maneuverExtra=m.extra;
   if(!m.accept){row.status=m.ok?'not-faster':'steering-guard';continue;}
   const a=await auditPrintedSchedule(q,o);
   if(!a.checked||(o.avoid&&!a.landChecked)||a.marks!==o.targets.length||a.maxDriftNM>.01){row.status='audit-failed';continue;}
   let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
   if(!ok){row.status='adaptive-guard';continue;}
   report.verified++;row.status='verified';winner={...ref,...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }
 }
 if(!report.tested||o.cancel?.())return base;
 if(winner!==base){report.scenarios=[];for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});}
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,residualTactics:report};
}

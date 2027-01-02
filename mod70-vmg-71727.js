// An additive search of playable, integer HDG/TWA orders for MOD70.
// Never alter polars, geometry, gate semantics or the original incumbent.
import {bestVMG,speed,diff,norm,lonNorm,R,sailingBearing,targetPosition,integrateCommand,routeRisk} from './core-71714.js';
import {displayedGroups,commandKey,repairExecutablePlan,auditPrintedSchedule} from './commands-71715.js';
import {betterManeuver,maneuverAssessment} from './maneuver-policy-71722.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const eligible=(r,o)=>o.boat?.name==='MOD70'&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&r?.commandAudit?.checked&&!r.partial&&o.targets?.length>0&&!o.cancel?.();
const actual=p=>p.actualHdg??p.hdg;
function info(path,g,o){
 const w=o.wind(g.start.lat,g.start.lon,g.start.time);
 if(!w||w.tws<8)return null;
 const h=g.mode==='TWA'?norm(Math.round(w.twd-path[g.first].signed)):path[g.first].hdg;
 const a=diff(w.twd,h),v=speed(w.tws,a,o.boat),opt=bestVMG(w.tws,o.boat).up;
 if(a>=70||a>opt.a-6||!(opt.v>0))return null;
 const ratio=v*Math.cos(a*R)/opt.v;
 // Some pointing is useful, but a sustained weak VMG merits an independent challenge.
 if(ratio>=.94)return null;
 return {g,h,a,v,ratio,w,optimal:opt.a,side:Math.sign(lonNorm(w.twd-h))||1,minutes:(g.end.time-g.start.time)/M};
}
export function mod70Windows(base,o){
 if(!eligible(base,o))return [];
 const p=base.path,gs=displayedGroups(p),res=[];
 for(let i=0;i<gs.length-1;i++){
  const g=gs[i];
  if(g.start.time-p[0].time>12*H)break;
  if(g.end.finished||g.end.time-g.start.time<20*M)continue;
  const x=info(p,g,o);
  if(x)res.push({...x,index:i});
 }
 // Always try the actual start first; then the most under-performing turn.
 return res.sort((a,b)=>(a.index===0?-1:b.index===0?1:a.ratio-b.ratio)||a.index-b.index).slice(0,3);
}
function optionsAt(x,o){
 const {w,g,h,a,side,optimal,minutes}=x, rows=[], seen=new Set(),goal=o.targets[g.leg];
 const add=(mode,angle,hold)=>{
  hold=Math.min(hold,minutes);if(hold<10||hold<minutes&&minutes-hold<10)return;
  const signed=mode==='TWA'?side*Math.round(angle):undefined;
  const heading=mode==='TWA'?norm(Math.round(w.twd-signed)):norm(Math.round(angle));
  if(diff(heading,h)<3)return;
  const cmd={mode,h:heading,signed},key=commandKey({mode,hdg:heading,signed})+'@'+hold;
  if(seen.has(key))return;seen.add(key);
  const z=integrateCommand(g.start,cmd,hold,o.wind,o.boat,o.land,goal,true);
  if(!z?.samples?.length||z.finish)return;
  rows.push({cmd,hold,z,mean:z.nm/(hold/60)});
 };
 if(x.index===0){
  // Integer headings near the real upwind optimum, with a wider opening than
  // the existing ±10-degree departure search. Full-duration choices preserve topology.
  for(const delta of [-5,-3,-1,1,3])add('HDG',w.twd-side*(optimal+delta),minutes);
  for(const delta of [8,12,16])add('HDG',h-side*delta,minutes);
  add('TWA',optimal,minutes);
 }else{
  // Initially sail an efficient angle on the intended tack, then return to
  // the original order as wind rotates; never impose a universal minimum TWA.
  for(const hold of [10,15,20,25,30])for(const offset of [-20,-18,-16,-14,-12,-8,0])add('TWA',Math.max(a+5,optimal+offset),hold);
  for(const offset of [-6,-10,-14,-18])add('HDG',w.twd-side*(optimal+offset),Math.min(30,minutes));
  for(const delta of [3,5,8,12])add('HDG',h-side*delta,minutes);
 }
 return rows;
}
function append(path,z,c,leg,goal){
 const total=path.at(-1).total??0;
 for(const s of z.samples)path.push({...s,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:s.hdg,leg,total:total+s.nm,finished:false,gateCrossed:false,buoy:false,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(s,targetPosition(s,goal)))*R)});
}
function earlyProfile(r,t,minutes=30){
 let nm=0,slow=0;
 for(let i=1;i<r.path.length;i++){const a=r.path[i-1],b=r.path[i],ms=Math.max(0,Math.min(b.time,t+minutes*M)-Math.max(a.time,t));if(!ms)continue;const dt=b.time-a.time;nm+=Math.max(0,(b.total-a.total))*ms/dt;if(b.bsp<5)slow+=ms/M;}
 return {mean:nm/(minutes/60),slow};
}
function recount(path){
 let last=null,commands=0,lastTurn=path[0].time;
 return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){commands++;lastTurn=path[i-1].time;last=k;}return {...p,commands,lastTurn};});
}
async function candidate(base,o,x,row){
 const {g,minutes}=x,goal=o.targets[g.leg],p=base.path,head=p.slice(0,g.first),{cmd,z,hold}=row;
 append(head,z,cmd,g.leg,goal);
 if(hold<minutes-1e-8){
  const a=head.at(-1),old=p[g.first],w=o.wind(a.lat,a.lon,a.time);
  if(!w)return null;
  const c=g.mode==='TWA'?{mode:'TWA',signed:old.signed,h:norm(Math.round(w.twd-old.signed))}:{mode:'HDG',h:old.hdg};
  const q=integrateCommand(a,c,minutes-hold,o.wind,o.boat,o.land,goal,true);
  if(!q?.samples?.length||q.finish)return null;
  append(head,q,c,g.leg,goal);
 }
 const cross=head.at(-1),shift=cross.time-g.end.time,tailOpts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(g.leg)};
 const tailPath=[{...pos(cross),time:cross.time,total:0},...p.slice(g.last+1).map(a=>({...a,leg:a.leg-g.leg,time:a.time+shift,total:a.total-g.end.total}))];
 // Only the suffix is retimed. Every gate and land segment is then replayed independently.
 const tail=await repairExecutablePlan({path:tailPath,partial:false,completedLegs:tailOpts.targets.length,iso:[]},tailOpts);
 if(!tail||o.cancel?.())return null;
 const path=recount(head.concat(tail.path.slice(1).map(a=>({...a,leg:a.leg+g.leg,total:a.total+cross.total}))));
 const {commandAudit,risk,iso,rawRoute,optimizationCandidates,searchAlternatives,...rest}=base;
 return {...rest,path,iso:[],partial:false,completedLegs:o.targets.length,remaining:0};
}
async function replay(r,o,s){
 try{const ref=makeRouteReference(r,o.targets);if(!ref)return null;const p=await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});return p.ok&&p.gateTimes?.length===o.targets.length?p:null;}catch{return null;}
}
// Explicitly compare candidates on the latest forecast and preserve adaptive's
// original multi-forecast safeguards. No changes for non-MOD70 boats.
export async function challengeMOD70(base,o,{scenarios=[],progress=()=>{}}={}){
 if(!eligible(base,o))return base;
 const begun=Date.now(),report={status:'retained',baselineEta:eta(base),savedMs:0,attempts:[],tested:0,verified:0};
 const robust=o.routeStrategy==='adaptive',old=[];
 if(robust&&scenarios.length<2)return base;
 if(robust)for(const s of scenarios.slice(0,-1)){const r=await replay(base,o,s);if(!r)return base;old.push({s,r});}
 let winner=base;
 const done=new Set();
 for(let pass=0;pass<3;pass++){
  if(o.cancel?.())return base;
  const x=mod70Windows(winner,o).find(w=>![...done].some(t=>Math.abs(t-w.g.start.time)<15*M));
  if(!x)break;
  done.add(x.g.start.time);
  const rows=optionsAt(x,o),ref=winner;
  for(const row of rows){
   if(o.cancel?.())return base;
   const trial={time:x.g.start.time,mode:row.cmd.mode,heading:row.cmd.h,twa:row.cmd.signed,minutes:row.hold,mean:row.mean};
   report.attempts.push(trial);report.tested++;
   progress({phase:'mod70-vmg',tested:report.tested,total:Math.max(report.tested,rows.length*(pass+1))});
   let q;try{q=await candidate(ref,o,x,row);}catch{trial.status='failed';continue;}
   if(!q){trial.status='infeasible';continue;}
   trial.gainMs=eta(base)-eta(q);
   const m=betterManeuver(q,winner,base);
   const from=earlyProfile(winner,x.g.start.time),to=earlyProfile(q,x.g.start.time);
   trial.localBefore=from;trial.localAfter=to;
   // For an already severe upwind stall, a single useful trim may win
   // even when its ETA gain is smaller than the normal maneuver margin.
   // Never accept a later arrival than the original fully audited route.
   const trim=maneuverAssessment(q,ref);
   const relief=x.index!==0&&x.ratio<.65&&trim.ok&&trim.extra<=1&&trim.repeated===0&&trim.peakIncrease===0&&
      eta(q)<=eta(base)&&eta(q)<=eta(winner)+15000&&to.mean>=from.mean+1.5&&to.slow<=from.slow&&m.ok;
   if(!m.accept&&!relief){trial.status='not-faster';continue;}
   const a=await auditPrintedSchedule(q,o);
   if(!a.checked||a.marks!==o.targets.length||a.maxDriftNM>.01){trial.status='audit-failed';continue;}
   let ok=true;for(const {s,r} of old){const t=await replay(q,o,s);if(!t||t.eta>r.eta){ok=false;break;}}
   if(!ok){trial.status='adaptive-guard';continue;}
   report.verified++;trial.status=relief&&!m.accept?'verified-vmg-relief':'verified';
   winner={...q,risk:routeRisk(q.path,o.wind,o.boat),commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM,deltaMs:eta(q)-eta(base)}};
  }
 }
 if(!report.tested||o.cancel?.()||eta(winner)>eta(base))return base;
 if(winner!==base){
  report.scenarios=[];
  for(const s of scenarios.slice(0,-1)){const t=await replay(winner,o,s);report.scenarios.push({id:s.id,eta:t?.eta??null});}
  if(scenarios.length)report.scenarios.push({id:scenarios.at(-1).id,eta:eta(winner)});
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,mod70VMG:report};
}

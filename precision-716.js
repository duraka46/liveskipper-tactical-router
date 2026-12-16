import {integrateCommand,distance,sailingBearing,sameCommand,diff,norm,lonNorm,gateCrossing,targetPosition,bestVMG,R} from './core-716.js';
import {chooseStableRoute,rapidChanges,shortHolds} from './stability-716.js';

// Count true steering changes, not wind-induced heading drift under a held TWA.
// Large opposite turns inside one hour are the characteristic staircase pattern.
export function steeringMetrics(path){
 let commands=0,alternating=0,rapid=0,sharp=0,hard=0,energy=0,tacks=0,gybes=0,last=null,lastLarge=null,holdStart=path[0]?.time;
 for(let i=1;i<path.length;i++){
  const q=path[i],p=path[i-1];
  if(!last||!sameCommand(last,q)){
   commands++;
   if(last){
    const from=p.actualHdg??p.hdg,to=q.actualHdg??q.hdg,turn=lonNorm(to-from),a=Math.abs(turn);
    if(a>10)energy+=(a-10)**2;
    if(a>=25)sharp++;
    if(a>=60)hard++;
    if(a>=20){
     if(p.time-holdStart<30*60000)rapid++;
     if(lastLarge&&p.time-lastLarge.time<=60*60000&&Math.sign(turn)!==Math.sign(lastLarge.turn))alternating++;
     lastLarge={time:p.time,turn};
     const s0=lonNorm((p.twd??q.twd)-from),s1=lonNorm(q.twd-to);
     if(Math.sign(s0)!==Math.sign(s1)&&Math.abs(s0)>10&&Math.abs(s1)>10){if(Math.abs(s0)+Math.abs(s1)<180)tacks++;else gybes++;}
    }
   }
   holdStart=p.time;last=q;
  }
 }
 return {commands,alternating,rapid,sharp,hard,energy,tacks,gybes};
}
function acceptable(a,b){
 return a.commands<=b.commands&&a.alternating<=b.alternating&&a.rapid<=b.rapid&&a.tacks+a.gybes<=b.tacks+b.gybes&&a.hard<=b.hard&&a.sharp<=b.sharp&&a.energy<=b.energy+.001&&
   (a.alternating<b.alternating||a.rapid<b.rapid||a.commands<b.commands||a.hard<b.hard||a.sharp<b.sharp||a.energy+4<b.energy);
}
function rank(a,b){return a.alternating-b.alternating||a.rapid-b.rapid||a.commands-b.commands||a.hard-b.hard||a.sharp-b.sharp||a.energy-b.energy}
// Keep the 7.10 selection as a fallback. Only prefer a physically calculated
// alternative if it is at least as fast / advances at least as far and is
// demonstrably smoother in all measured categories.
export function choosePrecisionBaseline(results){
 const baseline=chooseStableRoute(results),initial=steeringMetrics(baseline.path),end=baseline.path.at(-1);
 let best=baseline,bestMetric=initial;
 for(const r of results){
  if(r.path===baseline.path||r.partial!==baseline.partial)continue;
  const at=r.path.at(-1);
  if(!r.partial){if(at.time>end.time+.001)continue}
  else if(baseline.stopReason!=='horizon'||r.stopReason!=='horizon'||r.completedLegs!==baseline.completedLegs||at.time<end.time-.001||r.remaining>baseline.remaining+1e-7)continue;
  const m=steeringMetrics(r.path);
  if(!acceptable(m,initial)||rank(m,bestMetric)>=0)continue;
  best=r;bestMetric=m;
 }
 if(best===baseline)return baseline;
 if(!best.partial){
  const fastest=end.time-(baseline.stability?.extraMs??0);
  return {...best,stability:{...baseline.stability,commands:bestMetric.commands,extraMs:Math.max(0,best.path.at(-1).time-fastest),shortHolds:shortHolds(best.path),rapidChanges:rapidChanges(best.path)},precisionSelection:{before:initial,after:bestMetric}};
 }
 const nearest=baseline.remaining-(baseline.stabilityProgress?.extraNM??0);
 return {...best,stabilityProgress:{...baseline.stabilityProgress,commands:bestMetric.commands,extraNM:Math.max(0,best.remaining-nearest)},precisionSelection:{before:initial,after:bestMetric}};
}
const TIME_EPS=.5,POINT_EPS=1e-7;
function groups(path){
 const g=[];for(let i=0;i<path.length-1;){let j=i+1;while(j<path.length-1&&!path[j].finished&&!path[j].gateCrossed&&path[j+1].leg===path[j].leg&&sameCommand(path[i+1],path[j+1]))j++;g.push({i,j,leg:path[i+1].leg});i=j}return g
}
// Simulate the candidate with the same clock, forecast, selected polar and
// integration method as the original router. Numerical probes omit the mask;
// a candidate MUST be re-sailed with all coast and active gate tests before use.
function probe(p,aim,cmd,ratio,opts,goal,verify=false){
 const duration=(aim.time-p.time)/60000;if(duration<12||ratio<=.001||ratio>=.999)return null;
 const land=verify?opts.land:null;
 const first=integrateCommand(p,cmd,duration*ratio,opts.wind,opts.boat,land,null,verify);
 if(!first?.first||distance(first,aim)<1e-8)return null;
 const rest=(aim.time-first.time)/60000;if(rest<=0)return null;
 const secondCmd={mode:'HDG',h:sailingBearing(first,aim)};
 const second=integrateCommand(first,secondCmd,rest+Math.min(.2,Math.max(0,((opts.maxTime??Infinity)-aim.time)/60000)),opts.wind,opts.boat,land,{lat:aim.lat,lon:aim.lon},verify);
 if(!second?.first)return null;
 if(!second.finish)return {error:Math.max(1,distance(second,aim)/Math.max(.05,second.bsp)*3600000),parts:null};
 const error=second.time-aim.time;
 if(!verify)return {error};
 if(Math.abs(error)>TIME_EPS||distance(second,aim)>POINT_EPS||!first.samples?.length||!second.samples?.length)return null;
 const parts=[{cmd,z:first},{cmd:secondCmd,z:second}];
 if(goal?.type==='gate'){
  let a=p;for(const {z} of parts)for(const b of z.samples){if(gateCrossing(a,b,goal))return null;a=b}
 }
 return {error,parts};
}
function fit(p,aim,cmd,ratio,opts,goal){
 const cache=new Map(),evalAt=x=>{x=Math.max(.005,Math.min(.995,x));if(!cache.has(x))cache.set(x,probe(p,aim,cmd,x,opts,goal));return cache.get(x)};
 const roots=[];
 const sample=[.12,.32,.52,.72,.90,ratio,ratio-.10,ratio+.10].map(x=>Math.max(.005,Math.min(.995,x)));
 let evals=[];for(const x of [...new Set(sample)]){const z=evalAt(x);if(z){evals.push({x,e:z.error});if(Math.abs(z.error)<=TIME_EPS)roots.push(x)}}
 evals.sort((a,b)=>a.x-b.x);
 for(let i=1;i<evals.length;i++){
  let a=evals[i-1],b=evals[i];if(a.e*b.e>=0)continue;
  for(let n=0;n<27;n++){
   const x=(a.x+b.x)/2,z=evalAt(x);if(!z)break;
   if(Math.abs(z.error)<=TIME_EPS){roots.push(x);break}
   if(a.e*z.error<=0)b={x,e:z.error};else a={x,e:z.error};
  }
 }
 return roots.slice(0,3).map(x=>probe(p,aim,cmd,x,opts,goal,true)?.parts).filter(Boolean);
}
function firstCandidates(path,i,j,opts){
 const p=path[i],w=opts.wind(p.lat,p.lon,p.time);if(!w)return [];
 let x=0,y=0,t=0,hist=new Map(),sHist=new Map(),firstEnd=i+1;
 while(firstEnd<j&&sameCommand(path[firstEnd],path[firstEnd+1]))firstEnd++;
 let ratio=(path[firstEnd].time-p.time)/(path[j].time-p.time),signedAvg=0;
 for(let k=i+1;k<=j;k++){
  const q=path[k],h=q.actualHdg??q.hdg,dt=q.time-path[k-1].time,s=Math.round(lonNorm(q.twd-h));
  x+=Math.sin(h*R)*dt;y+=Math.cos(h*R)*dt;t+=dt;signedAvg+=s*dt;
  hist.set(Math.round(h)%360,(hist.get(Math.round(h)%360)||0)+dt);
  sHist.set(s,(sHist.get(s)||0)+dt);
 }
 const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
 const twa=new Set(),hdg=new Set();
 const seed=[Math.round(signedAvg/t),...top(sHist,3),Math.round(lonNorm(path[i+1].twd-(path[i+1].actualHdg??path[i+1].hdg))),Math.round(lonNorm(path[j].twd-(path[j].actualHdg??path[j].hdg)))];
 for(const a of seed.slice(0,5))for(const d of [0,-1,1,-2,2,-3,3]){const k=Math.round(lonNorm(a+d));if(Math.abs(k)>opts.boat.dead+1&&Math.abs(k)<=180)twa.add(k)}
 // Include nearby VMG angle on the original tack; not a mandatory angle.
 const opt=bestVMG(w.tws,opts.boat),side=Math.sign(seed[0]);
 if(side)for(const a of [opt.up.a,opt.down.a])if(Math.abs(Math.abs(seed[0])-a)<=25)for(const d of [0,-1,1])twa.add(Math.round(a*side+d));
 for(const a of [Math.round(norm(Math.atan2(x,y)/R)),...top(hist,2)])for(const d of [0,-1,1,-2,2,-3,3])hdg.add(norm(a+d));
 // A global polar models best available sail at the local TWA. Steering mode
 // is independent of the selected sail; no new sail polar is invented.
 return [...[...twa].slice(0,19).map(signed=>({cmd:{mode:'TWA',signed,h:p.mode==='TWA'&&p.signed===signed?(p.actualHdg??p.hdg):norm(Math.round(w.twd-signed))},ratio})),...[...hdg].slice(0,9).map(h=>({cmd:{mode:'HDG',h},ratio}))];
}
function assemble(p,aim,parts,leg,goal){
 let out=[],total=p.total??0;
 for(const {cmd,z} of parts){
  for(const s of z.samples){const prev=out.at(-1)||p;out.push({...s,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:s.hdg,leg,total:total+s.nm,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R),gateCrossed:false,buoy:false,finished:false})}
  total+=z.nm;
 }
 // Only normalize the numerical root residual (<0.5 ms, <1e-7 NM).
 const end=out.at(-1);end.time=aim.time;end.lat=aim.lat;end.lon=aim.lon;
 return out;
}
function contextSlice(path,i,j){
 let a=i,b=j;
 while(a>0&&path[i].time-path[a-1].time<=60*60000)a--;
 while(b<path.length-1&&path[b+1].time-path[j].time<=60*60000)b++;
 return {a,b};
}
function refreshPath(path){
 let lastTurn=path[0].time,commands=0,rapidTurns=0,last=null;
 return path.map((p,i)=>{
  if(!i)return {...p};
  if(!sameCommand(last,p)){
   if(last&&path[i-1].time-lastTurn<30*60000&&diff(path[i-1].actualHdg??path[i-1].hdg,p.actualHdg??p.hdg)>20)rapidTurns++;
   commands++;lastTurn=path[i-1].time;last=p;
  }
  return {...p,commands,rapidTurns,lastTurn}
 });
}
export async function refineSteering(result,opts){
 const original=result.path;
 if(!Array.isArray(original)||original.length<4||!opts.targets?.length)return result;
 let path=original,windows=0,accepted=0,probes=0;
 const initial=steeringMetrics(original);
 // Re-run the group analysis after every accepted change. Use time as cursor
 // so inserting samples cannot accidentally reprocess or skip a crossing.
 let cursor=original[0].time;
 while(windows<42&&probes<950){
  if(opts.cancel?.())throw Error('Izračun zaustavljen.');
  const gs=groups(path);let candidate=null;
  for(let k=0;k<gs.length-1;k++){
   const g=gs[k],n=gs[k+1];if(path[g.i].time<cursor-1||g.leg!==n.leg||path[g.j].finished||path[g.j].gateCrossed)continue;
   const turn=diff(path[g.j].actualHdg??path[g.j].hdg,path[n.i+1].actualHdg??path[n.i+1].hdg);
   if(turn<12)continue;
   let far=k;
   while(far+1<gs.length&&far<k+3&&gs[far+1].leg===g.leg&&!path[gs[far+1].j].finished&&!path[gs[far+1].j].gateCrossed&&path[gs[far+1].j].time-path[g.i].time<=3*3600000&&distance(path[g.i],path[gs[far+1].j])<=40)far++;
   if(far<=k)continue;
   candidate={g,gs,k,far};break;
  }
  if(!candidate)break;
  const {g,k,far}=candidate;const i=g.i,p=path[i],goal=opts.targets[g.leg];
  if(!goal){cursor=path[g.j].time;continue}
  windows++;
  let best=null;
  for(const end of [...new Set([far,k+1])]){
   if(probes>=950)break;
   const j=gs[end].j,aim=path[j];
   if(aim.time-p.time<15*60000||distance(p,aim)<.1||aim.finished||aim.gateCrossed)continue;
   const {a,b}=contextSlice(path,i,j),oldMetric=steeringMetrics(path.slice(a,b+1));
   for(const {cmd,ratio} of firstCandidates(path,i,j,opts)){
    if(++probes>950)break;
    if(probes%8===0){await new Promise(r=>setTimeout(r,0));if(opts.cancel?.())throw Error('Izračun zaustavljen.')}
    for(const parts of fit(p,aim,cmd,ratio,opts,goal)){
     const sailed=parts.reduce((s,x)=>s+x.z.nm,0);
     if(sailed>aim.total-p.total+Math.max(.02,(aim.total-p.total)*.02))continue;
     const replacement=assemble(p,aim,parts,g.leg,goal);
     const local=steeringMetrics(path.slice(a,i+1).concat(replacement,path.slice(j+1,b+1)));
     if(!acceptable(local,oldMetric))continue;
     const delta=replacement.at(-1).total-aim.total;
     const trial=path.slice(0,i+1).concat(replacement,path.slice(j+1).map(q=>({...q,total:q.total+delta})));
     const metric=steeringMetrics(trial),previous=steeringMetrics(path);
     if(!acceptable(metric,previous))continue;
     if(!best||rank(metric,best.metric)<0)best={trial,metric,time:aim.time};
    }
   }
  }
  if(best){path=best.trial;accepted++;cursor=best.time;}else cursor=path[g.j].time;
  if(opts.onProgress)opts.onProgress({phase:'precision',windows,accepted});
 }
 if(!accepted||!acceptable(steeringMetrics(path),initial))return result;
 path=refreshPath(path);
 const metrics=steeringMetrics(path),stability=result.stability?{...result.stability,commands:metrics.commands,shortHolds:shortHolds(path),rapidChanges:rapidChanges(path)}:undefined;
 const stabilityProgress=result.stabilityProgress?{...result.stabilityProgress,commands:metrics.commands}:undefined;
 // No changed ETA, completion flag or remaining distance; every accepted
 // window reconnects to its original physical position at its original time.
 return {...result,path,risk:undefined,stability,stabilityProgress,precision:{windows:accepted,before:initial,after:metrics,probes}};
}

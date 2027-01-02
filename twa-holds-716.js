import {integrateCommand,distance,diff,lonNorm,norm,gateCrossing,targetPosition,sailingBearing,sameCommand,R} from './core-716.js';
import {steeringMetrics} from './precision-716.js';
import {rapidChanges,shortHolds} from './stability-716.js';

// In locked-TWA mode, preserve the steering mode even during smoothing.
// Fit two or three held integer TWA commands to the original local endpoint
// and time. If the numerical and physical tests fail, keep the original.
const EPS=1e-6;
function groups(path){const out=[];for(let i=0;i<path.length-1;){let j=i+1;while(j<path.length-1&&!path[j].finished&&!path[j].gateCrossed&&path[j+1].leg===path[j].leg&&sameCommand(path[i+1],path[j+1]))j++;out.push({i,j,leg:path[i+1].leg,mode:path[i+1].mode,signed:path[i+1].signed});i=j}return out}
function okay(a,b){return a.commands<b.commands&&a.alternating<=b.alternating&&a.rapid<=b.rapid&&a.sharp<=b.sharp&&a.hard<=b.hard&&a.energy<=b.energy+.001&&a.tacks+a.gybes<=b.tacks+b.gybes}
function cmp(a,b){return a.alternating-b.alternating||a.rapid-b.rapid||a.commands-b.commands||a.hard-b.hard||a.energy-b.energy}
function run(p,aim,angles,f,opts,goal,verify=false){
 const duration=(aim.time-p.time)/60000;
 const ratios=[...f,1-f.reduce((s,x)=>s+x,0)];
 if(ratios.some(x=>x*duration<1.5))return null;
 let from=p,parts=[],nm=0;
 for(let i=0;i<angles.length;i++){
  const signed=angles[i],w=opts.wind(from.lat,from.lon,from.time);if(!w)return null;
  const h=from.mode==='TWA'&&from.signed===signed?(from.actualHdg??norm(Math.round(w.twd-signed))):norm(Math.round(w.twd-signed));
  const cmd={mode:'TWA',signed,h},minutes=i===angles.length-1?(aim.time-from.time)/60000:duration*ratios[i];
  const z=integrateCommand(from,cmd,minutes,opts.wind,opts.boat,verify?opts.land:null,null,verify);
  if(!z?.first||verify&&!z.samples?.length)return null;
  if(verify&&goal.type==='gate'){
   let a=from;for(const b of z.samples){if(gateCrossing(a,b,goal))return null;a=b}
  }
  parts.push({cmd,z});nm+=z.nm;from={...z,mode:'TWA',signed,actualHdg:z.last.hdg}
 }
 const x=lonNorm(from.lon-aim.lon)*60*Math.cos(aim.lat*R),y=(from.lat-aim.lat)*60;
 if(verify&&(distance(from,aim)>EPS||Math.abs(from.time-aim.time)>.5||nm>aim.total-p.total+Math.max(.02,(aim.total-p.total)*.02)))return null;
 return {x,y,n:Math.hypot(x,y),parts};
}
function fit(p,aim,angles,initial,opts,goal){
 const duration=(aim.time-p.time)/60000,lo=1.5/duration,valid=f=>f.every(x=>x>=lo)&&f.reduce((a,b)=>a+b,0)<=1-lo;
 let f=initial.slice(0,-1);if(!valid(f))f=angles.slice(1).map(()=>1/angles.length);
 let z=run(p,aim,angles,f,opts,goal);
 if(!z)return null;
 for(let k=0;k<19;k++){
  if(z.n<=EPS*.8)return run(p,aim,angles,f,opts,goal,true)?.parts??null;
  const columns=[];
  for(let n=0;n<f.length;n++){let q=f.slice(),step=.001;q[n]+=step;if(!valid(q)){q[n]-=2*step;step=-step}const a=valid(q)?run(p,aim,angles,q,opts,goal):null;if(!a)break;columns.push([(a.x-z.x)/step,(a.y-z.y)/step])}
  if(columns.length!==f.length)return null;
  let dx;
  if(f.length===1){const [a,b]=columns[0],den=a*a+b*b;if(den<1e-13)return null;dx=[-(a*z.x+b*z.y)/den]}
  else{const [a,b]=columns[0],[c,d]=columns[1],det=a*d-b*c;if(Math.abs(det)<1e-12)return null;dx=[(-z.x*d+z.y*c)/det,(-a*z.y+b*z.x)/det]}
  let improved=false;
  for(const scale of [1,.5,.25,.1,.035]){const next=f.map((x,i)=>x+dx[i]*scale);if(!valid(next))continue;const q=run(p,aim,angles,next,opts,goal);if(q&&q.n<z.n-1e-10){f=next;z=q;improved=true;break}}
  if(!improved)break;
 }
 return z.n<=EPS*.8?run(p,aim,angles,f,opts,goal,true)?.parts??null:null;
}
function sequences(gs,k,j,path){
 let hist=new Map(),duration=path[gs[j].j].time-path[gs[k].i].time;
 for(let q=k;q<=j;q++){const g=gs[q],dt=path[g.j].time-path[g.i].time;hist.set(g.signed,(hist.get(g.signed)||0)+dt/duration)}
 const top=[...hist].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,4),out=[];
 const add=a=>{
  if(a.length>=j-k+1||a.some((x,i)=>i&&x===a[i-1])||out.some(q=>q.a.join(',')===a.join(',')))return;
  const r=a.map(x=>(hist.get(x)??.2)/a.filter(y=>y===x).length),sum=r.reduce((x,y)=>x+y,0);out.push({a,r:r.map(x=>x/sum)})
 };
 for(const a of top)for(const b of top)if(a!==b)add([a,b]);
 if(top.length>=2){const [a,b]=top;add([a,b,a]);add([b,a,b]);
 for(const c of top.slice(2)){add([a,b,c]);add([c,b,a]);add([a,c,b]);}
 // A nearby integer angle provides a second independent displacement
 // direction, useful when a simple two-hold fit cannot match both axes.
 for(const x of [-1,1,-2,2]){const c=lonNorm(a+x);if(Math.abs(c)>10){add([a,c,b]);add([b,c,a])}}
 }
 return out.slice(0,22)
}
function build(p,aim,parts,leg,goal){let out=[],total=p.total;for(const {cmd,z} of parts){for(const v of z.samples){const a=out.at(-1)||p;out.push({...v,mode:'TWA',signed:cmd.signed,hdg:cmd.h,actualHdg:v.hdg,total:total+v.nm,leg,vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(a,targetPosition(a,goal)))*R),finished:false,gateCrossed:false,buoy:false})}total+=z.nm}Object.assign(out.at(-1),{lat:aim.lat,lon:aim.lon,time:aim.time});return out}
export async function refineTwaHolds(result,opts){
 let path=result.path,initial=steeringMetrics(path),cursor=path[0].time,windows=0,probes=0,accepted=0;
 while(windows<42&&probes<520){
  if(opts.cancel?.())throw Error('Izračun zaustavljen.');
  const gs=groups(path);let candidate=null;
  for(let k=0;k<gs.length-2;k++){
   const a=gs[k];if(path[a.i].time<cursor-1||a.mode!=='TWA'||path[a.j].finished||path[a.j].gateCrossed)continue;
   let j=k;while(j+1<gs.length&&j<k+7&&gs[j+1].mode==='TWA'&&gs[j+1].leg===a.leg&&!path[gs[j+1].j].finished&&!path[gs[j+1].j].gateCrossed&&path[gs[j+1].j].time-path[a.i].time<=4*3600000&&distance(path[a.i],path[gs[j+1].j])<=60)j++;
   if(j>=k+2){candidate={k,j,a};break}
  }
  if(!candidate)break;
  const {k,j,a}=candidate,p=path[a.i],goal=opts.targets[a.leg];
  if(!goal){cursor=path[a.j].time;continue}windows++;
  const previous=steeringMetrics(path);let best=null;
  for(const end of [...new Set([j,Math.max(k+2,j-2),k+2])]){
   if(probes>=520)break;const ix=gs[end].j,aim=path[ix],next=path[ix+1];
   if(aim.time-p.time<12*60000||!Number.isFinite(aim.total))continue;
   for(const {a:angles,r} of sequences(gs,k,end,path)){
    if(++probes>520)break;
    if(probes%7===0){await new Promise(r=>setTimeout(r,0));if(opts.cancel?.())throw Error('Izračun zaustavljen.')}
    if(angles.some(x=>Math.abs(x)<=opts.boat.dead))continue;
    // Do not change the stored initial heading of a following held TWA.
    if(next?.mode==='TWA'&&next.signed===angles.at(-1))continue;
    const parts=fit(p,aim,angles,r,opts,goal);if(!parts)continue;
    const replacement=build(p,aim,parts,a.leg,goal),delta=replacement.at(-1).total-aim.total;
    const trial=path.slice(0,a.i+1).concat(replacement,path.slice(ix+1).map(q=>({...q,total:q.total+delta}))),metric=steeringMetrics(trial);
    if(!okay(metric,previous))continue;
    if(!best||cmp(metric,best.metric)<0)best={trial,metric,time:aim.time};
   }
  }
  if(best){path=best.trial;cursor=best.time;accepted++}else cursor=path[a.j].time;
  opts.onProgress?.({phase:'precision',windows,accepted});
 }
 if(!accepted||!okay(steeringMetrics(path),initial))return result;
 // Refresh steering bookkeeping while preserving each physically simulated sample.
 let commands=0,rapidTurns=0,lastTurn=path[0].time,last=null;
 path=path.map((q,i)=>{if(!i)return {...q};if(!sameCommand(last,q)){if(last&&path[i-1].time-lastTurn<30*60000&&diff(path[i-1].actualHdg??path[i-1].hdg,q.actualHdg??q.hdg)>20)rapidTurns++;commands++;lastTurn=path[i-1].time;last=q}return {...q,commands,rapidTurns,lastTurn}});
 const metric=steeringMetrics(path);
 return {...result,path,risk:undefined,stability:result.stability?{...result.stability,commands:metric.commands,shortHolds:shortHolds(path),rapidChanges:rapidChanges(path)}:undefined,stabilityProgress:result.stabilityProgress?{...result.stabilityProgress,commands:metric.commands}:undefined,precision:{windows:accepted,before:initial,after:metric,probes,mode:'twa'}};
}

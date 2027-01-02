import {integrateCommand,distance,sailingBearing,sameCommand,diff,norm,R,lonNorm,gateCrossing,targetPosition,bestVMG} from './core-716.js';
// A local bridge replaces only a complete window with an exact time/position
// match. All subsequent positions/times remain physically valid; a failed
// window cannot discard earlier successful replacements.
const TIME_EPS=.5; // milliseconds, numerical precision only
const POINT_EPS=1e-7;
function families(path,i,j,wind,boat){
 const items=[];let total=path[j].time-path[i].time;
 for(let k=i+1;k<=j;k++){let q=path[k],h=q.actualHdg??q.hdg,dt=q.time-path[k-1].time;
  let c=items.find(a=>diff(a.h,h)<12);if(!c){c={h,t:0,x:0,y:0,s:0};items.push(c)}c.t+=dt;c.x+=Math.sin(h*R)*dt;c.y+=Math.cos(h*R)*dt;c.h=norm(Math.atan2(c.x,c.y)/R);c.s+=(q.mode==='TWA'?q.signed:lonNorm(q.twd-h))*dt;
 }
 const list=items.sort((a,b)=>b.t-a.t).slice(0,3),out=[],add=(c,r)=>{if(out.every(x=>x.c.mode!==c.mode||(c.mode==='TWA'?x.c.signed!==c.signed:diff(x.c.h,c.h)>.4)))out.push({c,r})};
 const p=path[i],w=wind(p.lat,p.lon,p.time);
 for(const a of list){
  // The actual best angles and their neighboring courses, not an arbitrary ban
  // on course changes. TWA holds track the local changing wind.
  if(w&&boat.sail&&boat.sail!=='auto'){let signed=Math.round(a.s/a.t);if(Number.isFinite(signed))add({mode:'TWA',signed,h:norm(w.twd-signed)},a.t/total)}
  add({mode:'HDG',h:a.h},a.t/total);
 }
 if(w&&boat.sail&&boat.sail!=='auto'){
  const opt=bestVMG(w.tws,boat);for(let a of [opt.up.a,opt.down.a])for(let sign of [-1,1]){let signed=Math.round(a*sign);add({mode:'TWA',signed,h:norm(w.twd-signed)},.5);}
 }
 for(const a of list.slice(0,2))for(let off of [-3,3,-7,7])add({mode:'HDG',h:norm(a.h+off)},a.t/total);
 const direct=sailingBearing(p,path[j]);for(let off of [-20,20,-45,45])add({mode:'HDG',h:norm(direct+off)},.5);
 return out;
}
function bridge(p,aim,cmd,ratio,opts,goal,verify=false){
 const {wind,boat,land}=opts,total=(aim.time-p.time)/60000;if(total<4||ratio<=.001||ratio>=.999)return null;
 const first=integrateCommand(p,cmd,total*ratio,wind,boat,verify?land:null,null,verify);
 if(!first?.first)return null;
 const remaining=(aim.time-first.time)/60000;
 if(remaining<=0||distance(first,aim)<1e-8)return null;
 const secondCmd={mode:'HDG',h:sailingBearing(first,aim)};
 // Include a few seconds to expose a signed arrival-time residual near the
 // root. Never accept a bridge finishing outside its original time window.
 const second=integrateCommand(first,secondCmd,remaining+Math.min(.05,Math.max(0,((opts.maxTime??Infinity)-aim.time)/60000)),wind,boat,verify?land:null,{lat:aim.lat,lon:aim.lon},verify);
 if(!second?.first)return null;
 if(!second.finish)return {error:Math.max(3001,distance(second,aim)/Math.max(.05,second.bsp)*3600000),parts:null};
 const error=second.time-aim.time;
 const parts=[{cmd,z:first},{cmd:secondCmd,z:second}];
 if(verify){
  if(Math.abs(error)>TIME_EPS||distance(second,aim)>POINT_EPS||!first.samples?.length||!second.samples?.length)return null;
  if(goal?.type==='gate'){
   let prev=p;for(const {z} of parts)for(const q of z.samples){if(gateCrossing(prev,q,goal))return null;prev=q;}
  }
 }
 return {error,parts};
}
function fit(p,aim,cmd,ratio,opts,goal){
 const cache=new Map(),evalAt=x=>{x=Math.max(.005,Math.min(.995,x));if(!cache.has(x))cache.set(x,bridge(p,aim,cmd,x,opts,goal));return cache.get(x)};
 const samples=[ratio,ratio-.035,ratio+.035,ratio-.12,ratio+.12,.09,.26,.45,.65,.82,.96].map(x=>Math.max(.005,Math.min(.995,x)));
 let evaluated=[];for(const x of [...new Set(samples)]){let z=evalAt(x);if(!z)continue;if(Math.abs(z.error)<=TIME_EPS){const q=bridge(p,aim,cmd,x,opts,goal,true);if(q)return q.parts;}evaluated.push({x,e:z.error});}
 evaluated.sort((a,b)=>a.x-b.x);
 for(let i=1;i<evaluated.length;i++){let a=evaluated[i-1],b=evaluated[i];if(a.e*b.e>0)continue;
  for(let n=0;n<28;n++){
   // Avoid a slow secant step when the far side is a clipped non-arrival.
   let x=(a.x+b.x)/2,z=evalAt(x);if(!z)break;
   if(Math.abs(z.error)<=TIME_EPS){let q=bridge(p,aim,cmd,x,opts,goal,true);if(q)return q.parts;break;}
   if(a.e*z.error<=0)b={x,e:z.error};else a={x,e:z.error};
  }
 }
 return null;
}
function groups(path){const out=[];let i=0;while(i<path.length-1){let j=i+1;while(j<path.length-1&&!path[j].finished&&path[j+1].leg===path[j].leg&&sameCommand(path[i+1],path[j+1]))j++;out.push({i,j,leg:path[i+1].leg});i=j;}return out}
function verifyReplacement(p,aim,parts,goal){let prev=p;for(const {z} of parts)for(const q of z.samples){if(goal?.type==='gate'&&gateCrossing(prev,q,goal))return false;prev=q;}return Math.abs(prev.time-aim.time)<=TIME_EPS&&distance(prev,aim)<=POINT_EPS;}
export async function localHoldRoute(result,opts){
 const path=result.path;if(path.length<4)return result;const bs=groups(path),output=[{...path[0]}];let k=0,merged=0,work=0,delta=0;
 function append(parts,aim,leg){for(const {cmd,z} of parts){let start=output.at(-1);for(const v of z.samples)output.push({...v,...cmd,hdg:cmd.h,actualHdg:v.hdg,total:start.total+v.nm,leg,gateCrossed:false,buoy:false,finished:false,vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(output.at(-1),targetPosition(output.at(-1),opts.targets[leg])))*R)});}
 // Both endpoints are the same physical anchor within the root solver's
 // sub-millisecond time tolerance. Normalize only that numerical residual.
 const p=output.at(-1);p.time=aim.time;delta=p.total-aim.total;
 }
 while(k<bs.length){if(opts.cancel?.())throw Error('Izračun zaustavljen.');if(++work%3===0)await new Promise(r=>setTimeout(r,0));const {i,j,leg}=bs[k],p=path[i],goal=opts.targets[leg];let far=k;
 // Never replace a window containing a marked gate crossing. Preserve its
 // exact first physical intersection and original crossing time.
 while(far+1<bs.length&&bs[far+1].leg===leg&&!path[bs[far+1].j].finished&&path[bs[far+1].j].time-p.time<=6*3600000&&distance(p,path[bs[far+1].j])<=80)far++;
 let chosen=null;if(far>=k+2&&!path[j].finished){const tries=[far,Math.floor((k+far)/2),Math.min(far,k+11),Math.min(far,k+5),k+2];for(const l of [...new Set(tries)]){if(l<k+2)continue;const aim=path[bs[l].j];
    if(aim.time-p.time<15*60000||distance(p,aim)<.1||aim.finished)continue;
    for(const {c,r} of families(path,i,bs[l].j,opts.wind,opts.boat)){const parts=fit(p,aim,c,r,opts,goal);if(parts&&parts.reduce((s,x)=>s+x.z.nm,0)<=Math.max(0,aim.total-p.total)*1.03+.02&&verifyReplacement(p,aim,parts,goal)){chosen={parts,l,aim};break;}}
    if(chosen)break;
 }}
 if(chosen){append(chosen.parts,chosen.aim,leg);merged+=chosen.l-k-1;k=chosen.l+1;continue;}
 for(const q of path.slice(i+1,j+1))output.push({...q,total:q.total+delta});k++;
 }
 if(!merged)return result;
 let commands=0,rapidTurns=0,lastTurn=output[0].time;for(let i=1;i<output.length;i++){const prev=output[i-1],q=output[i];if(!sameCommand(prev,q)){commands++;if(prev.mode&&prev.time-lastTurn<30*60000&&diff(prev.actualHdg??prev.hdg,q.actualHdg??q.hdg)>20)rapidTurns++;lastTurn=prev.time;}q.commands=commands;q.rapidTurns=rapidTurns;q.lastTurn=lastTurn;}
 return {...result,path:output,localHold:true,mergedCommands:merged,originalCommands:path.at(-1).commands??null};
}

import {fitTwaPair,horizonTwaPair} from './twa-pair-715.js';
import {integrateCommand,distance,sailingBearing,sameCommand,diff,norm,R,lonNorm,gateCrossing,bestVMG,targetPosition} from './core-715.js';

// Each replacement ends at an original physical anchor, including the ORIGINAL
// gate crossing point. Resail all later anchors under the updated time-varying
// wind; never translate a downstream leg or visually smooth its track.
const EPS=.00001;
const asPoint=p=>({lat:p.lat,lon:p.lon});
function blocks(path){
 const out=[];let i=0;
 while(i<path.length-1){let j=i+1;while(j<path.length-1&&!path[j].finished&&path[j+1].leg===path[j].leg&&sameCommand(path[i+1],path[j+1]))j++;out.push({i,j,leg:path[i+1].leg});i=j}
 return out;
}
function verifyGate(from,parts,goal,finish,aim,tolerance=EPS){
 if(goal?.type!=='gate')return true;
 let prev=from,seen=false;for(let k=0;k<parts.length;k++){let ss=parts[k].z.samples;for(let m=0;m<ss.length;m++){
  const s=ss[m],c=gateCrossing(prev,s,goal);if(c){if(!finish||seen||k!==parts.length-1||m!==ss.length-1||distance(c,aim)>tolerance)return false;seen=true;}prev=s;
 }}return !finish||seen;
}
function sailTo(p,aim,deadline,wind,boat,land){
 if(deadline<=p.time||distance(p,aim)<1e-8)return null;
 const cmd={mode:'HDG',h:sailingBearing(p,aim)},z=integrateCommand(p,cmd,(deadline-p.time)/60000,wind,boat,land,asPoint(aim),true);
 return z?.finish&&z.samples.length&&distance(z,aim)<EPS?{cmd,z}:null;
}
// Dominant headings are clustered without rounding to a coarse 3-degree grid.
// This matters on downwind legs where a one-degree error can make a genuinely
// equivalent two-course solution appear slower than the original sawtooth.
function dominant(path,i,j){
 const items=[];for(let k=i+1;k<=j;k++){let h=norm(path[k].actualHdg??path[k].hdg),dt=path[k].time-path[k-1].time;let x=items.find(a=>diff(a.h,h)<9);if(!x){x={h,t:0,x:0,y:0};items.push(x)}x.t+=dt;x.x+=Math.sin(h*R)*dt;x.y+=Math.cos(h*R)*dt;x.h=norm(Math.atan2(x.x,x.y)/R)}
 return items.sort((a,b)=>b.t-a.t).slice(0,4).map(x=>x.h);
}
function twoCourse(p,aim,h1,h2,deadline,wind,boat,land){
 const c=Math.max(.02,Math.cos((p.lat+aim.lat)*R/2)),x=lonNorm(aim.lon-p.lon)*c,y=aim.lat-p.lat;
 const ux=Math.sin(h1*R),uy=Math.cos(h1*R),vx=Math.sin(h2*R),vy=Math.cos(h2*R),det=ux*vy-uy*vx;
 if(Math.abs(det)<.04)return null;
 const d=(x*vy-y*vx)/det,e=(ux*y-uy*x)/det;if(d<=.00001||e<=.00001||d+e>Math.hypot(x,y)*3.2)return null;
 const turn={lat:p.lat+d*uy,lon:lonNorm(p.lon+d*ux/c)},a=sailTo(p,turn,deadline,wind,boat,land);if(!a)return null;
 const b=sailTo(a.z,aim,deadline,wind,boat,land);return b?[a,b]:null;
}
function candidate(p,path,i,j,goal,deadline,opts){
 const {wind,boat,land}=opts,aim=path[j],finish=!!aim.finished;
 const valid=parts=>parts&&verifyGate(p,parts,goal,finish,aim),choices=[];
 for(const pair of fitTwaPair(p,path,i,j,goal,deadline,wind,boat,land)){
  const gate=finish&&goal.type==='gate',last=pair.at(-1).z;
  if(verifyGate(p,pair,goal,finish,aim,gate?.04:EPS)&&(!gate?distance(last,aim)<EPS:true))choices.push(pair);
 }
 const direct=sailTo(p,aim,deadline,wind,boat,land);if(direct&&valid([direct]))choices.push([direct]);
 // Reorder dominant tacks/gybes, retaining both orders. Also test nearby
 // optimal VMG headings at the start and end of the actual block.
 if(distance(p,aim)<100&&Math.abs(p.lat)<75){
  const hs=dominant(path,i,j),add=h=>{h=norm(h);if(hs.every(a=>diff(a,h)>.6))hs.push(h)};
  for(const q of [p,aim]){const w=wind(q.lat,q.lon,Math.min(q.time,deadline));if(!w)continue;const vm=bestVMG(w.tws,boat);for(const t of [vm.up.a,vm.down.a]){add(w.twd+t);add(w.twd-t)}}
  // Use the two most-used course families and test local angle variations.
  const pairs=[];
  for(let a=0;a<hs.length;a++)for(let b=0;b<hs.length;b++)if(a!==b&&diff(hs[a],hs[b])>=8&&diff(hs[a],hs[b])<173)pairs.push([hs[a],hs[b]]);
  if(hs.length>=2)for(const d of [-3,-1,1,3]){pairs.push([hs[0]+d,hs[1]],[hs[0],hs[1]+d],[hs[1]+d,hs[0]],[hs[1],hs[0]+d])}
  for(const [h1,h2] of pairs){const pair=twoCourse(p,aim,h1,h2,deadline,wind,boat,land);if(valid(pair))choices.push(pair)}
 }
 // Consider the existing locked signed TWA as a long hold when manual sail.
 if(boat.sail&&boat.sail!=='auto'){
  const holds=new Map();for(let k=i+1;k<=j;k++){let q=path[k];if(q.mode==='TWA'&&Number.isFinite(q.signed))holds.set(q.signed,(holds.get(q.signed)||0)+q.time-path[k-1].time)}
  for(const [signed] of [...holds].sort((a,b)=>b[1]-a[1]).slice(0,2)){
   const w=wind(p.lat,p.lon,p.time);if(!w)continue;const cmd={mode:'TWA',signed,h:norm(Math.round(w.twd-signed))};
   for(const f of [.6,.8,.93]){const dt=(aim.time-path[i].time)*f/60000;if(dt<2||p.time+dt*60000>=deadline)continue;
    const z=integrateCommand(p,cmd,dt,wind,boat,land,null,true);if(!z?.samples.length)continue;
    const b=sailTo(z,aim,deadline,wind,boat,land);if(b&&valid([{cmd,z},b]))choices.push([{cmd,z},b]);
   }
  }
 }
 if(!choices.length)return null;
 return choices.sort((a,b)=>a.length-b.length||a.at(-1).z.time-b.at(-1).z.time)[0];
}
export async function anchoredRoute(result,opts,allowance,count,progressAllowance=()=>0){
 const path=result.path;if(path.length<3)return result;
 const {targets,wind,boat,land=null,maxTime,cancel=()=>false}=opts,bs=blocks(path),output=[{...path[0]}],endTime=path.at(-1).time,limit=allowance(endTime-path[0].time);
 let k=0,changed=false,work=0,merged=0,flexibleTail=false;
 function append(parts,leg,aim){for(let q=0;q<parts.length;q++){let {cmd,z}=parts[q],start=output.at(-1);for(let n=0;n<z.samples.length;n++){
  const v=z.samples[n],last=q===parts.length-1&&n===z.samples.length-1,done=last&&!!aim.finished,c={mode:cmd.mode,signed:cmd.signed,hdg:cmd.h},prev=output.at(-1),same=sameCommand(prev,c),target=targets[leg],bearing=sailingBearing(prev,target.type==='gate'?aim:target);
  output.push({...v,...c,actualHdg:v.hdg,total:start.total+v.nm,commands:(prev.commands??0)+(same?0:1),lastTurn:same?prev.lastTurn:prev.time,vmg:v.bsp*Math.cos(diff(v.hdg,bearing)*R),leg,gateCrossed:done&&!!aim.gateCrossed,buoy:done&&!!aim.buoy,finished:done});
 }}}
 while(k<bs.length){
  if(cancel())throw Error('Izračun zaustavljen.');if(++work%8===0)await new Promise(r=>setTimeout(r,0));
  const {i,j,leg}=bs[k],p=output.at(-1),goal=targets[leg];if(!goal)return result;
  // Candidate window ends on a command boundary. Give gate approaches special
  // treatment even when the remaining forecast stops before the finish.
  let far=k;while(far+1<bs.length&&bs[far+1].leg===leg&&path[bs[far+1].j].time-path[i].time<=6*3600000&&distance(p,path[bs[far+1].j])<=80)far++;
  let chosen=null;
  if(far-k>=2){const attempts=[far,Math.min(far,k+11),Math.min(far,k+7),Math.min(far,k+3),k+2];
   for(const l of [...new Set(attempts)]){if(l-k<2)continue;const e=bs[l].j,aim=path[e],before=count(path.slice(i,e+1));if(before<3)continue;
    const deadline=Math.min(maxTime,aim.time+limit);let parts=candidate(p,path,i,e,goal,deadline,{wind,boat,land});
    // Only the last unfinished forecast leg may use a different end position.
    // Re-sail the same time and compare actual progress, not visual proximity.
    if(result.partial&&e===path.length-1&&!aim.finished){const tail=horizonTwaPair(p,path,i,e,goal,wind,boat,land),oldRemaining=distance(aim,targetPosition(aim,goal));if(tail&&tail.left<=oldRemaining+progressAllowance(result)+.000001&&(!parts||tail.parts.length<parts.length||tail.left<oldRemaining-1e-6)){parts=tail.parts;flexibleTail=true;}}
    if(parts&&parts.length<before){chosen={parts,l,aim};break}
   }
  }
  if(chosen){append(chosen.parts,leg,chosen.aim);merged+=chosen.l-k+1-chosen.parts.length;changed=true;k=chosen.l+1;continue}
  // Before any modification retain exact baseline data. Afterward, re-sail
  // each original command block to its anchor, rather than replaying a fixed
  // duration that can drift away from the next gate in changing winds.
  if(!changed){output.push(...path.slice(i+1,j+1));k++;continue}
  const aim=path[j],deadline=Math.min(maxTime,aim.time+limit),old=path[i+1];let parts=null;
  if(old.mode==='TWA'){
   const cmd={mode:'TWA',signed:old.signed,h:p.mode==='TWA'&&p.signed===old.signed?p.actualHdg:old.actualHdg??old.hdg},dt=(aim.time-path[i].time)/60000;
   if(p.time+dt*60000<=deadline){const z=integrateCommand(p,cmd,dt,wind,boat,land,aim.finished&&goal.type==='gate'?goal:null,true);if(z?.samples.length&&distance(z,aim)<EPS&&verifyGate(p,[{cmd,z}],goal,!!aim.finished,aim))parts=[{cmd,z}]}
  }
  if(!parts){const d=sailTo(p,aim,deadline,wind,boat,land);if(d&&verifyGate(p,[d],goal,!!aim.finished,aim))parts=[d];}
  if(!parts){
   // If a changed upstream gate causes an anchor replay to fail, try the
   // remaining unfinished horizon leg as two real TWA holds from here.
   if(result.partial&&bs.at(-1).leg===leg){const tail=horizonTwaPair(p,path,i,path.length-1,goal,wind,boat,land);if(tail&&tail.left<=result.remaining+progressAllowance(result)+.000001){append(tail.parts,leg,path.at(-1));flexibleTail=true;changed=true;k=bs.length;continue;}}
   return result;
  }
  append(parts,leg,aim);k++;
 }
 if(!changed||count(output)>=count(path)||output.at(-1).time>endTime+limit+.001||output.at(-1).time>maxTime||(!flexibleTail&&distance(output.at(-1),path.at(-1))>EPS)||output.filter(x=>x.finished).length!==path.filter(x=>x.finished).length)return result;
 const remaining=result.partial?distance(output.at(-1),targetPosition(output.at(-1),targets[result.completedLegs])):0;
 if(result.partial&&remaining>result.remaining+progressAllowance(result)+.000001)return result;
 return {...result,path:output,remaining,originalCommands:count(path),stabilized:true,gateApproach:true,mergedCommands:merged,originalETA:endTime};
}

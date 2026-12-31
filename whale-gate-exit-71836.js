// Local, clock-preserving cleanup of the Galapagos Whale's southern gate exit.
// Only real integer Locked TWA commands are offered; the gate, prefix, and
// downstream command timestamps are retained and positions are physically
// replayed. A slower ETA or excessive downstream drift cannot win.
import {distance,sailingBearing,targetPosition,speed,norm,diff,R,lonNorm,integrateCommand,gateCrossing,sailingMove} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {sideNM} from './gate-direction-71740.js';
import {galapagosSide} from './whale-north-gate-71813.js';
const M=60000,H=60*M;
const southGate=g=>!!galapagosSide(g)&&g.approachSide===galapagosSide(g);
const xy=(a,b)=>[60*lonNorm(b.lon-a.lon)*Math.cos((a.lat+b.lat)*R/2),60*(b.lat-a.lat)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
function solve(a,b,e){const det=a[0]*b[1]-a[1]*b[0];return Math.abs(det)<1e-10?null:[(e[0]*b[1]-e[1]*b[0])/det,(a[0]*e[1]-a[1]*e[0])/det];}
function cmd(p,s,w){return {mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s&&Number.isFinite(p.actualHdg)?p.actualHdg:norm(Math.round(w.twd-s))};}
function sail(start,angles,ms,o,gate,next,leg,trace=false){
 let p=start,path=trace?[p]:null;
 for(let i=0;i<angles.length;i++){
  const w=o.wind(p.lat,p.lon,p.time);if(!w||ms[i]<2)return null;
  const c=cmd(p,angles[i],w),z=integrateCommand(p,c,ms[i],o.wind,o.boat,o.land,next.type==='gate'?next:null,trace);
  if(!z?.last||z.finish)return null;
  const total=p.total??0;
  if(trace)for(const x of z.samples){const prev=path.at(-1);if(gateCrossing(prev,x,{...gate,approachSide:undefined}))return null;path.push({...x,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg,total:total+x.nm,finished:false,gateCrossed:false,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,next)))*R)});}
  p={...z,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:z.last.hdg,total:total+z.nm};
 }
 return {p,path};
}
function seeds(start,end,o,gate,forbiddenFirst,forbiddenLast){
 const aim=xy(start,end),T=(end.time-start.time)/H,avg=aim.map(x=>x/T),mag=Math.hypot(...aim),dir=aim.map(x=>x/mag),A=[];
 const winds=[0,.5,1].map(f=>o.wind(start.lat+(end.lat-start.lat)*f,start.lon+lonNorm(end.lon-start.lon)*f,start.time+(end.time-start.time)*f));
 if(winds.some(x=>!x))return [];
 const angles=[...new Set([...Array.from({length:35},(_,i)=>-170+i*10),-180,-179,-151,-150,-149,-111,-110,-109,-35,35,109,110,111,149,150,151,179])];
 for(const s of angles){let v=[0,0],len=0;for(const w of winds){let h=norm(Math.round(w.twd-s)),b=speed(w.tws,diff(h,w.twd),o.boat)*(o.boat.simulationSpeed??1);v[0]+=b*Math.sin(h*R)/3;v[1]+=b*Math.cos(h*R)/3;len+=b/3;}
  if(dot(v,dir)>.1&&len>.3)A.push({s,v,len});}
 const result=[];
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++)for(let k=j+1;k<A.length;k++){
  const a=A[i],b=A[j],c=A[k],z=solve(sub(a.v,c.v),sub(b.v,c.v),sub(avg,c.v));if(!z)continue;
  const f=[...z,1-z[0]-z[1]];if(f.some(x=>x<-.10||x>1.10))continue;
  const fs=f.map(x=>Math.max(.025,x)),sum=fs.reduce((x,y)=>x+y,0),m=fs.map(x=>x/sum*T*60);
  const score=T*(a.len*fs[0]+b.len*fs[1]+c.len*fs[2])/sum+mag*f.reduce((n,x)=>n+Math.max(0,-x),0);
  result.push({a:[a.s,b.s,c.s],m,score});
 }
 result.sort((a,b)=>a.score-b.score);
 const out=[];
 for(const q of result.slice(0,100))for(const ix of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  const a=ix.map(i=>q.a[i]);if(a[0]===forbiddenFirst||a[2]===forbiddenLast)continue;
  const h=norm(Math.round(winds[0].twd-a[0]));if(gateCrossing(start,sailingMove(start,h,2),{...gate,approachSide:undefined}))continue;out.push({a,m:ix.map(i=>q.m[i])});
 }
 return out.sort((a,b)=>{const w=winds[0],h=s=>norm(Math.round(w.twd-s));return Math.cos(diff(h(b.a[0]),sailingBearing(start,end))*R)-Math.cos(diff(h(a.a[0]),sailingBearing(start,end))*R);});
}
function fit(start,end,seed,o,gate,next,leg){
 const T=(end.time-start.time)/M,a=seed.a,m=seed.m.slice(),go=ms=>sail(start,a,ms,o,gate,next,leg);
 for(let i=0;i<12;i++){
  m[2]=T-m[0]-m[1];if(m.some(x=>x<2))return null;
  const z=go(m);if(!z)return null;const e=xy(z.p,end);
  if(Math.hypot(...e)<.00015){return sail(start,a,m,o,gate,next,leg,true);}
  const cols=[];for(let j=0;j<2;j++){const v=m.slice(),dt=.35;v[j]+=dt;v[2]-=dt;const q=go(v);if(!q)return null;cols.push(xy(z.p,q.p).map(x=>x/dt));}
  const delta=solve(...cols,e);if(!delta)return null;
  let accepted=false;
  for(const s of [1,.5,.25,.125]){const v=[m[0]+s*delta[0],m[1]+s*delta[1],0];v[2]=T-v[0]-v[1];if(v.some(x=>x<2))continue;const q=go(v);if(q&&distance(q.p,end)<distance(z.p,end)){m[0]=v[0];m[1]=v[1];accepted=true;break;}}
  if(!accepted)return null;
 }
 return null;
}
function replaySuffix(path,groups,o,next,leg,base){
 let p=path.at(-1);
 for(const g of groups){
  if(o.cancel?.())throw Error('Izračun zaustavljen.');
  if(g.leg!==leg||g.mode!=='TWA')return null;
  const w=o.wind(p.lat,p.lon,p.time);if(!w)return null;
  const c=cmd(p,base[g.first].signed,w),final=!!g.end.finished;
  const m=(g.end.time-p.time)/M;
  if(m<=0)return null;
  const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,next,true);
  if(!z?.samples?.length||z.finish!==final||z.time>g.end.time+.01||distance(z,g.end)>2)return null;
  const total=p.total??0;
  for(const [j,x] of z.samples.entries()){const done=z.finish&&j===z.samples.length-1,prev=path.at(-1);path.push({...x,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg,total:total+x.nm,finished:done,gateCrossed:done,buoy:false,vmg:x.bsp*Math.cos(diff(x.hdg,sailingBearing(prev,targetPosition(prev,next)))*R)});}
  p=path.at(-1);
  if(final)return path;
 }
 return null;
}
export async function refineWhaleGateExit(incumbent,o,{progress=()=>{},verify=verifyFinal}={}){
 const report={status:'unchanged',tested:0,accepted:0};
 if(o.boat?.name!=='Xmas Whale'||o.boat.referenceOnly!==true||!incumbent?.path?.length||incumbent.partial||!o.land||!o.wind)return {route:incumbent,report};
 const p=incumbent.path,groups=displayedGroups(p);
 if(p.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return {route:incumbent,report};
 const i=p.findIndex(x=>x.finished&&southGate(o.targets[x.leg])&&x.leg===o.targets.length-2);
 if(i<0)return {route:incumbent,report};
 const gate=o.targets[p[i].leg],leg=p[i].leg+1,next=o.targets[leg];
 if(next.type!=='gate')return {route:incumbent,report};
 // Do not touch the exact crossing or its initial verified clearance.
 const fromGroup=groups.find(g=>g.first===i+1&&g.leg===leg);
 if(!fromGroup||fromGroup.end.time-p[i].time>10*M||sideNM(gate,fromGroup.end)*gate.approachSide>-.02)return {route:incumbent,report};
 const at=fromGroup.last,start=p[at];
 const anchors=groups.filter(g=>g.leg===leg&&g.last>at&&g.end.time>=start.time+2*H&&g.end.time<=start.time+5*H&&!g.end.finished&&distance(start,g.end)<45&&p[g.last+1]?.leg===leg).reverse();
 for(const anchor of anchors.slice(0,2)){
  const end=anchor.end,old=groups.filter(g=>g.first>at&&g.last<=anchor.last);
  if(old.length<=4)continue;
  const oldLength=end.total-start.total,dir=xy(start,end),dir2=dot(dir,dir);
  if(!(oldLength>0&&dir2>1))continue;
  for(const s of seeds(start,end,o,gate,start.signed,p[anchor.last+1].signed)){
   if(o.cancel?.())throw Error('Izračun zaustavljen.');
   report.tested++;
   if(report.tested%16===0){progress({phase:'whale-gate-exit',tested:report.tested});await new Promise(r=>setTimeout(r,0));}
   const z=fit(start,end,s,o,gate,next,leg);if(!z||distance(z.p,end)>.00015||Math.abs(z.p.time-end.time)>.01||z.p.total-start.total>=oldLength-.02)continue;
   // No backwards steps or loops. Reject implausibly wide excursions.
   let prior=0,ok=true;for(const q of z.path){const v=xy(start,q),f=dot(v,dir)/dir2;if(f<prior-.0005||f>1.0005||Math.abs(v[0]*dir[1]-v[1]*dir[0])/Math.sqrt(dir2)>12){ok=false;break;}prior=f;}
   if(!ok)continue;
   // Re-sail the untouched downstream commands at their original absolute
   // switch times. Tiny rounding differences can amplify on a week-long
   // passage, so never splice/snap stored coordinates or assume the ETA.
   const prefix=p.slice(0,at+1).concat(z.path.slice(1));
   const tail=replaySuffix(prefix,groups.filter(g=>g.first>anchor.last),o,next,leg,p);
   if(!tail)continue;
   const candidate={...incumbent,path:tail,risk:undefined,iso:[]};
   const audit=await verify(candidate,o);
   if(!audit.checked){report.reason=audit.reason;continue;}
   report.status='simplified';report.accepted++;report.from=start.time;report.to=end.time;report.oldGroups=old.length;report.newGroups=3;report.savedNM=end.total-z.p.total;report.finishSavedMs=p.at(-1).time-tail.at(-1).time;
   return {route:{...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true},gateAudit:audit.gateAudit},report};
  }

 }
 return {route:incumbent,report};
}

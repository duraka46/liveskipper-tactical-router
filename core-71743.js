import {directionAllowed,gateMarginAllowed,sideNM} from './gate-direction-71740.js';
import {referenceSpeed} from './reference-714.js';
import {allSailPolars} from './sail-polars-70.js';
const foilTables=allSailPolars.foilmax;
export function foilBestSail(w,a,boat){
 let name=null,v=-1;
 for(const sail of boat.sails||Object.keys(foilTables)){
  const polar=foilTables[sail];if(!polar)continue;
  const x=rawSpeed(w,a,{...boat,polar});
  if(x>v){name=sail;v=x}
 }
 return {name,v:Math.max(0,v)};
}
import {calibratedGlobalSpeed} from './polar-calibration-73.js';
import {extraBoats} from './boats-70.js';
export const R=Math.PI/180, norm=x=>(x%360+360)%360, lonNorm=x=>norm(x+180)-180, diff=(a,b)=>Math.abs(lonNorm(a-b)), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const winds=[4,8,12,16,20,25,30,40,50], angles=[35,45,60,75,90,110,125,140,155,170,180], polar=[[3.4,6.2,7.2,7.6,7.8,7.4,8.1,5.1,2],[4.3,7.1,8,8.3,8.6,8.4,8.9,5.6,2.3],[5.2,7.9,8.6,9.1,9.5,9.6,10.1,6.5,2.6],[5.6,8.2,9.2,9.8,10.4,11,11.7,7.6,3],[5.7,8.4,9.6,10.5,11.5,12.6,13.7,9.1,3.6],[5.8,8.6,9.9,11.2,12.9,14.2,15.9,10.6,4.2],[5.2,8.3,10,11.8,13.5,15.3,17,11.5,4.6],[4.2,7.5,9.3,11.5,14,16.1,18.2,12.4,5],[3.1,6.1,8.2,9.9,12.2,15.4,18.6,13.3,5.3],[2.5,5.1,7.3,8.9,10.6,13.7,16.7,12.5,5],[2.4,4.9,7.1,8.8,10.4,13.3,16.2,12.1,4.8]];
export const boats={class40:{name:"Class40",dead:10,max:21.3,sails:["Genoa","Jib","Code 0","Reacher","Runner"],polar},...extraBoats};
export function speed(w,a,boat=boats.class40){
 const exact=referenceSpeed(w,diff(a,0),boat);if(exact!==null)return exact*(boat.speedFactor??1);
 if(boat.name==='Foil MAX'){
  const table=foilTables[boat.sail];
  const v=table?rawSpeed(w,a,{...boat,polar:table}):boat.sail==='auto'||boat.polar===boats.foilmax.polar?foilBestSail(w,a,boat).v:rawSpeed(w,a,boat);
  return v*(boat.speedFactor??1);
 }
 const global=boat.sail==='auto'||(!boat.sail&&Object.values(boats).some(b=>b.polar===boat.polar));
 return (global?calibratedGlobalSpeed(w,diff(a,0),boat,rawSpeed):rawSpeed(w,a,boat))*(boat.speedFactor??1)
}
// Shape-preserving cubic interpolation of the user's existing Class40 samples.
// Other classes keep their original interpolation until checked independently.
function cubic(x0,x1,y0,y1,m0,m1,t){let h=x1-x0,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*y1+(t3-t2)*h*m1}
function slope(x,y,k){if(k===0)return (y[1]-y[0])/(x[1]-x[0]);if(k===x.length-1)return (y[k]-y[k-1])/(x[k]-x[k-1]);let a=(y[k]-y[k-1])/(x[k]-x[k-1]),b=(y[k+1]-y[k])/(x[k+1]-x[k]);return a*b<=0?0:2*a*b/(a+b)}
const slopeCache=new WeakMap();
function smoothSpeed(w,a,boat){
 let x=clamp(w,4,50),j=Math.max(1,winds.findIndex(v=>v>=x)),t=(x-winds[j-1])/(winds[j]-winds[j-1]),table=boat.polar,slopes=slopeCache.get(table);
 if(!slopes){slopes=table.map(row=>winds.map((_,k)=>slope(winds,row,k)));slopeCache.set(table,slopes)}
 let val=k=>k===0?0:Math.max(0,clamp(cubic(winds[j-1],winds[j],table[k-1][j-1],table[k-1][j],slopes[k-1][j-1],slopes[k-1][j],t),Math.min(table[k-1][j-1],table[k-1][j]),Math.max(table[k-1][j-1],table[k-1][j])));
 let ax=[boat.dead,...angles],i=Math.max(1,ax.findIndex(v=>v>=a)),f=(a-ax[i-1])/(ax[i]-ax[i-1]),l=val(i-1),r=val(i),d=(r-l)/(ax[i]-ax[i-1]);
 let harmonic=(a,b)=>a*b<=0?0:2*a*b/(a+b);
 let m0=i===1?d:harmonic((l-val(i-2))/(ax[i-1]-ax[i-2]),d),m1=i===ax.length-1?d:harmonic(d,(val(i+1)-r)/(ax[i+1]-ax[i]));
 return Math.max(0,clamp(cubic(ax[i-1],ax[i],l,r,m0,m1,f),Math.min(l,r),Math.max(l,r)))*Math.min(1,w/4);
}
function rawSpeed(w,a,boat){a=diff(a,0);if(a<=boat.dead||w<=0)return 0;if(boat.name==='Class40'&&boat.dead<35){let f=Math.max(clamp((w-20)/5,0,1),clamp((35-a)/5,0,1));if(f>0){let l=linearSpeed(w,a,boat);return l*(1-f)+smoothSpeed(w,a,boat)*f}}return linearSpeed(w,a,boat)}
function linearSpeed(w,a,boat){if(a<35)return linearSpeed(w,35,boat)*(a-boat.dead)/(35-boat.dead);let polar=boat.polar;let f=clamp(w,4,50),j=Math.max(1,winds.findIndex(x=>x>=f)),i=Math.max(1,angles.findIndex(x=>x>=a));let p=(f-winds[j-1])/(winds[j]-winds[j-1]),q=(a-angles[i-1])/(angles[i]-angles[i-1]);return ((polar[i-1][j-1]*(1-p)+polar[i-1][j]*p)*(1-q)+(polar[i][j-1]*(1-p)+polar[i][j]*p)*q)*Math.min(1,w/4)}
export function bestVMG(w,boat=boats.class40){let up={a:0,v:0},down={a:180,v:0};for(let a=1;a<=180;a++){let v=speed(w,a,boat)*Math.cos(a*R);if(v>up.v)up={a,v};if(-v>down.v)down={a,v:-v}}for(let dir of [1,-1]){let best=dir===1?up:down;let base=best.a;for(let a=Math.max(boat.dead,base-1);a<=Math.min(180,base+1);a+=.25){let v=dir*speed(w,a,boat)*Math.cos(a*R);if(v>best.v){best.a=a;best.v=v}}}return {up,down}}
export function distance(a,b){let p=(b.lat-a.lat)*R,q=lonNorm(b.lon-a.lon)*R,h=Math.sin(p/2)**2+Math.cos(a.lat*R)*Math.cos(b.lat*R)*Math.sin(q/2)**2;return 3440.065*2*Math.asin(Math.sqrt(clamp(h,0,1)))}
export function bearing(a,b){let p=a.lat*R,q=b.lat*R,d=lonNorm(b.lon-a.lon)*R;return norm(Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/R)}
export function move(a,h,nm){let d=nm/3440.065,t=h*R,p=a.lat*R,q=a.lon*R,l=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(t));return {lat:l/R,lon:lonNorm((q+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(l)))/R)}}
export function decodeUV(bytes,grid,enc){if(bytes.length!==grid.width*grid.height*2)throw Error('Neočekivana duljina UV datoteke: '+bytes.length);return bytes}
// Interpolate the quantized U,V vectors, never the circular wind direction.
// Wind vectors are interpolated in m/s before converting to direction.
// The forecast simulation grid uses 32-bit floats at each temporally blended cell.
const MS_TO_KNOTS=1.9438444924406;
function uvAt(bytes,next,f,grid,enc,lat,lon){
 const w=grid.width,h=grid.height;
 const x=grid.wrap_longitude===false?clamp((lon-grid.lon0)/grid.dlon,0,w-1):norm(lon-grid.lon0)/grid.dlon;
 const y=clamp((lat-grid.lat0)/grid.dlat,0,h-1);
 const col=Math.floor(x)%w,row=Math.floor(y),col2=grid.wrap_longitude===false?Math.min(col+1,w-1):(col+1)%w,row2=Math.min(row+1,h-1),a=x-Math.floor(x),b=y-row;
 const p=(row*w+col)*2,q=(row*w+col2)*2,r=(row2*w+col)*2,t=(row2*w+col2)*2;
 const decode=i=>{const v=(bytes[i]-enc.offset)*enc.scale;return Math.fround(next?v*(1-f)+(next[i]-enc.offset)*enc.scale*f:v)};
 const component=n=>{const north=decode(p+n)*(1-a)+decode(q+n)*a,south=decode(r+n)*(1-a)+decode(t+n)*a;return north*(1-b)+south*b};
 return [component(0),component(1)]
}
export function spatial(bytes,grid,enc,lat,lon){return uvAt(bytes,null,0,grid,enc,lat,lon)}
const timesCache=new WeakMap();
export function weather(manifest,frames,lat,lon,time){
 let t=timesCache.get(manifest);if(!t){t=manifest.steps.map(s=>Date.parse(s.valid_time));timesCache.set(manifest,t)}
 if(!Number.isFinite(time)||time<t[0]||time>t.at(-1))return null;
 let lo=0,hi=t.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(t[mid]<time)lo=mid+1;else hi=mid}
 const j=lo,i=t[j]===time?j:Math.max(0,j-1);if(!frames[i]||!frames[j])return null;
 const f=i===j?0:(time-t[i])/(t[j]-t[i]),[u,v]=uvAt(frames[i],i===j?null:frames[j],f,manifest.grid,manifest.encoding,lat,lon),magnitude=Math.hypot(u,v);
 return {tws:magnitude*MS_TO_KNOTS,twd:magnitude<1e-4?0:norm(Math.atan2(-u,-v)/R),u,v}
}
export function validateManifest(m){
 let g=m.grid,e=m.encoding;
 if(!g||g.width!==720||g.height!==361||g.lat0!==90||g.lon0!==-180||g.dlat!==-.5||g.dlon!==.5||g.wrap_longitude!==true||!e||e.format!=='uint8_interleaved_uv'||e.unit!=='m/s'||e.scale!==.3||e.offset!==128||e.raw_byte_length!==g.width*g.height*2)throw Error('Neočekivan format GFS mreže ili UV kodiranja.');
 let t=m.steps?.map(s=>Date.parse(s.valid_time))||[],init=Date.parse(m.init_time);
 if(t.length<2||t.some((x,i)=>!Number.isFinite(x)||x!==init+m.steps[i].hour*3600000||(i&&x<=t[i-1])))throw Error('Neispravan vremenski slijed GFS prognoze.');
 return m
}
// Fixed-coordinate bin indexing: no rounded positions or simplified coastlines.
export function makeLand(data){
 const polygons=[],cells=[],edges=[],ringBins=new WeakMap();
 // Exact memoization only in 0.25° cells with NO polygon boundary.
 // Any cell touched by an edge uses the original full point-in-polygon test.
 const pointCache=new Uint8Array(1441*721),unsafeRows=new Uint8Array(721);
 let cacheSafe=true;
 const add=(grid,x,y,v)=>{const column=grid[x]||(grid[x]=[]);(column[y]||(column[y]=[])).push(v)};
 for(const f of data.features){let p=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];for(const rings of p){if(!rings.length)continue;let r=rings[0],box=[Infinity,Infinity,-Infinity,-Infinity];for(let p of r){box[0]=Math.min(box[0],p[0]);box[1]=Math.min(box[1],p[1]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1])}let o={rings,box};polygons.push(o);for(let x=Math.floor(box[0]/5);x<=Math.floor(box[2]/5);x++)for(let y=Math.floor(box[1]/5);y<=Math.floor(box[3]/5);y++)add(cells,x+36,y+18,o);for(const ring of rings){let bins=new Map();ringBins.set(ring,bins);if(!ring.length||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1]||ring.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))cacheSafe=false;for(let i=1;i<ring.length;i++){let a=ring[i-1],b=ring[i];for(let y=Math.floor(Math.min(a[1],b[1])*4);y<=Math.floor(Math.max(a[1],b[1])*4);y++){let bucket=bins.get(y);if(!bucket)bins.set(y,bucket=[]);bucket.push([a,b])}if(Math.abs(a[0]-b[0])>180){for(let y=Math.floor(Math.min(a[1],b[1])*4);y<=Math.floor(Math.max(a[1],b[1])*4);y++)unsafeRows[y+360]=1;continue;}let e=[a,b];for(let x=Math.floor(Math.min(a[0],b[0])*4);x<=Math.floor(Math.max(a[0],b[0])*4);x++)for(let y=Math.floor(Math.min(a[1],b[1])*4);y<=Math.floor(Math.max(a[1],b[1])*4);y++)add(edges,x+720,y+360,e)}}}}
 function inside(r,x,y){let c=false,bucket=ringBins.get(r)?.get(Math.floor(y*4));if(bucket)for(let [a,b] of bucket){if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
 function exactPoint(p){let x=p.lon,y=p.lat,bucket=cells[Math.floor(x/5)+36]?.[Math.floor(y/5)+18];if(!bucket)return false;for(const o of bucket){if(x>=o.box[0]&&x<=o.box[2]&&y>=o.box[1]&&y<=o.box[3]&&inside(o.rings[0],x,y)){let hole=false;for(let i=1;i<o.rings.length;i++)if(inside(o.rings[i],x,y)){hole=true;break}if(!hole)return true}}return false}
 // The original inside() test is constant on a connected boundary-free
 // cell of closed rings. Inclusive edge bins cover exact cell boundaries;
 // dateline edges were excluded from segment(), so those rows are unsafe.
 function point(p){
   const lon=p.lon,lat=p.lat;
   if(!cacheSafe||!Number.isFinite(lon)||!Number.isFinite(lat)||lon< -180||lon>180||lat< -90||lat>90)return exactPoint(p);
   const x=Math.floor(lon*4)+720,y=Math.floor(lat*4)+360;
   if(unsafeRows[y]||edges[x]?.[y]?.length)return exactPoint(p);
   const k=y*1441+x,old=pointCache[k];if(old)return old===2;
   const hit=exactPoint(p);pointCache[k]=hit?2:1;return hit;
 }
 function intersect(a,b,c,d){let cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0}
 function segment(a,b){if(point(b))return true;if(Math.abs(a.lon-b.lon)>180){let edge=a.lon>0?180:-180, end=b.lon+(a.lon>0?360:-360),f=(edge-a.lon)/(end-a.lon),lat=a.lat+(b.lat-a.lat)*f;return segment(a,{lat,lon:edge})||segment({lat,lon:-edge},b)}let p,q;const x0=Math.floor(Math.min(a.lon,b.lon)*4)+720,x1=Math.floor(Math.max(a.lon,b.lon)*4)+720,y0=Math.floor(Math.min(a.lat,b.lat)*4)+360,y1=Math.floor(Math.max(a.lat,b.lat)*4)+360;for(let x=x0;x<=x1;x++){const column=edges[x];if(!column)continue;for(let y=y0;y<=y1;y++){const bucket=column[y];if(!bucket)continue;if(!p){p=[a.lon,a.lat];q=[b.lon,b.lat]}for(const e of bucket)if(intersect(p,q,...e))return true}}return false}
 return {polygons,point,segment}
}
// A gate is the finite line segment A–B; both directions are accepted.
// Use unwrapped longitude, and return a crossing only within both segments.
function geometricGateCrossing(p,q,g){
 const ax=lonNorm(g.a.lon-p.lon), ay=g.a.lat-p.lat,bx=ax+lonNorm(g.b.lon-g.a.lon),by=g.b.lat-p.lat;
 const dx=lonNorm(q.lon-p.lon),dy=q.lat-p.lat,sx=bx-ax,sy=by-ay,den=dx*sy-dy*sx;
 if(Math.abs(den)<1e-14)return null;
 const t=(ax*sy-ay*sx)/den,u=(ax*dy-ay*dx)/den;
 if(t<=1e-8||t>1+1e-8||u< -1e-8||u>1+1e-8)return null;
 return {lat:p.lat+dy*clamp(t,0,1),lon:lonNorm(p.lon+dx*clamp(t,0,1)),fraction:clamp(t,0,1)};
}
export function gateCrossing(p,q,g){const hit=geometricGateCrossing(p,q,g);return hit&&directionAllowed(p,q,g)&&gateMarginAllowed(g,hit)?hit:null;}
export function gatePoint(g,f){return {lat:g.a.lat+(g.b.lat-g.a.lat)*f,lon:lonNorm(g.a.lon+lonNorm(g.b.lon-g.a.lon)*f)}}
// A gate is a continuous line, including its interior; fractions are measured
// from A (0) to B (1), and intentionally not clamped for sub-gate validation.
export function gateFraction(p,g){const c=Math.max(.02,Math.cos((g.a.lat+g.b.lat)*R/2)),x=lonNorm(g.b.lon-g.a.lon)*c,y=g.b.lat-g.a.lat;return (lonNorm(p.lon-g.a.lon)*c*x+(p.lat-g.a.lat)*y)/Math.max(1e-20,x*x+y*y)}
function estimateNextMs(p,goal,wind,boat){
 if(!goal)return 0;const aim=targetPosition(p,goal),d=distance(p,aim);if(d<1e-6)return 0;
 const w=wind(p.lat,p.lon,p.time),h=bearing(p,aim),factor=boat.simulationSpeed??1;
 if(!w)return d/Math.max(boat.max*factor,1)*3600000;
 let v=0;for(let off=-90;off<=90;off+=10)v=Math.max(v,speed(w.tws,diff(h+off,w.twd),boat)*factor*Math.cos(off*R));
 return d/Math.max(.15,v)*3600000;
}
export function closestGate(p,g){
 let c=Math.max(.02,Math.cos(p.lat*R)),ax=lonNorm(g.a.lon-p.lon)*c,ay=g.a.lat-p.lat,bx=ax+lonNorm(g.b.lon-g.a.lon)*c,by=g.b.lat-p.lat,dx=bx-ax,dy=by-ay;
 return gatePoint(g,clamp(-(ax*dx+ay*dy)/Math.max(1e-20,dx*dx+dy*dy),0,1));
}
export function targetPosition(p,g){return g.type==='gate'?closestGate(p,g):g}
export const routingConfigs={adaptive:{angle:12,beam:140,cell:2.5,sector:12},fast:{angle:15,beam:100,cell:3.4,sector:9},standard:{angle:10,beam:180,cell:2.5,sector:12},fine:{angle:3,beam:320,cell:1.55,sector:24},max:{angle:1,beam:1000,cell:.85,sector:60}};
// Midpoint integration samples wind at the predicted position AND future time.
// For a shortened arrival segment, recompute its travel duration, not a full-step average.
export function integrateLeg(p,h,minutes,w,wind,boat,limit=Infinity){
 let twa0=diff(h,w.twd),v0=speed(w.tws,twa0,boat);if(v0<.05)return null;
 let hours=Math.min(minutes/60,limit/v0),mid=move(p,h,v0*hours/2),wm=wind(mid.lat,mid.lon,p.time+hours*1800000);if(!wm)return null;
 let twa=diff(h,wm.twd),bsp=speed(wm.tws,twa,boat);if(bsp<.05)return null;
 let nm=Math.min(limit,bsp*hours),time=p.time+nm/bsp*3600000;
 return {nm,time,twa,bsp,tws:wm.tws,twd:wm.twd}
}
// A short, fixed compass course advances in local north/east coordinates.
export function sailingMove(p,h,nm){
 const lat=p.lat+nm*Math.cos(h*R)/(3440.065*R),c=Math.max(.001,Math.cos((p.lat+lat)*R/2));
 return {lat,lon:lonNorm(p.lon+nm*Math.sin(h*R)/(3440.065*R*c))};
}
export function sailingBearing(a,b){return norm(Math.atan2(lonNorm(b.lon-a.lon)*Math.cos((a.lat+b.lat)*R/2),b.lat-a.lat)/R)}
export const signedTWA=(heading,windFrom)=>lonNorm(windFrom-heading);
export function sameCommand(a,b){return !!a&&!!b&&a.mode===b.mode&&(b.mode==='TWA'?a.signed===b.signed:diff(a.hdg,b.hdg)<.25)}
// Keep one command over this time interval, but advance positions at short
// intervals. Test the actual sailed polyline for gate crossings and land.
// The game uses a signed angle (wind from minus heading) and whole degrees.
export function integrateCommand(p,cmd,minutes,wind,boat,land=null,goal=null,trace=false,initialWind=null){
 let a={lat:p.lat,lon:p.lon},elapsed=0,nm=0,course=cmd.h,first=null,last=null,samples=trace?[]:null,finish=false;
 const factor=boat.simulationSpeed??1, isGate=goal?.type==='gate';
 while(elapsed<minutes-1e-8){
   let dt=Math.min(cmd.mode==='TWA'?2:5,minutes-elapsed),t=p.time+elapsed*60000,w=elapsed===0&&initialWind?initialWind:wind(a.lat,a.lon,t);
   if(!w)return null;
   let h=cmd.mode==='TWA'?(w.tws>.1&&diff(w.twd-cmd.signed,course)>=1?norm(Math.round(w.twd-cmd.signed)):course):cmd.h;
   let v=speed(w.tws,diff(h,w.twd),boat)*factor;
   let mid=sailingMove(a,h,v*dt/120),wm=wind(mid.lat,mid.lon,t+dt*30000);
   if(!wm)return null;
   if(cmd.mode==='TWA'){
     let desired=norm(wm.twd-cmd.signed);
     if(wm.tws>.1&&diff(desired,h)>=1)h=norm(Math.round(desired));
   }
   let twa=diff(h,wm.twd),bsp=speed(wm.tws,twa,boat)*factor;
   if(!Number.isFinite(bsp))return null;
   // Allow drifting/waiting in calm; no invented minimum speed.
   let traveled=bsp*dt/60,b=sailingMove(a,h,traveled),fraction=1;
   let cross=isGate?geometricGateCrossing(a,b,goal):null;
   if(cross&&(!directionAllowed(a,b,goal)||!gateMarginAllowed(goal,cross)))return null;
   if(cross){fraction=cross.fraction;b={lat:cross.lat,lon:cross.lon};finish=true;}
   // Exact point target only on a direct HDG command, close to the actual trajectory.
   else if(goal&&!isGate&&cmd.mode==='HDG'){
     let d=distance(a,goal);
     if(d<=traveled+1e-8&&diff(h,sailingBearing(a,goal))<.035){
       fraction=clamp(d/Math.max(1e-12,traveled),0,1);b={lat:goal.lat,lon:goal.lon};finish=true;
     }
   }
   if(Math.abs(b.lat)>=89.5||land?.segment(a,b))return null;
   let stepNm=traveled*fraction;nm+=stepNm;elapsed+=dt*fraction;
   last={hdg:h,twa,tws:wm.tws,twd:wm.twd,bsp};
   if(!first)first=last;
   if(samples)samples.push({...b,...last,time:p.time+elapsed*60000,nm});
   a=b;course=h;if(finish)break;
 }
 return {...a,time:p.time+elapsed*60000,nm,finish,first,last,samples,course,bsp:nm/Math.max(1e-12,elapsed/60)};
}
// Supplemental two-heading approach around the correct end of a directed
// gate. Only active when the boat is on the wrong side close to the gate.
// Keep the full original beam search and let this actual path compete.
export function probeDirectedGate(start,goal,opts,deadline){
 if(!goal.approachSide||sideNM(goal,start)*goal.approachSide>=-.025||Math.min(distance(start,goal.a),distance(start,goal.b))>35)return null;
 const {wind,boat,land,cancel=()=>{}}=opts,origin={...start,time:start.time,total:0},limit=Math.min(180,(deadline-origin.time)/60000),heads=new Set(),hits=[];
 for(const a of [goal.a,goal.b]){const h=sailingBearing(origin,a);for(let n=-30;n<=30;n+=2)heads.add(norm(Math.round(h)+n));}
 // Use a wider than one-degree heading trial around the endpoints, with
 // a two-minute coarse scan; replay the best candidates at real HDG steps.
 for(const hdg of heads){if(cancel())return null;let p=origin;
  for(let m=2;m<=limit;m+=2){
   const a=integrateCommand(p,{mode:'HDG',h:hdg},2,wind,boat,land,goal);if(!a?.last||a.finish)break;p=a;
   if(sideNM(goal,p)*goal.approachSide<.025||Math.min(distance(p,goal.a),distance(p,goal.b))>12)continue;
   const f=distance(p,goal.a)<=distance(p,goal.b)?Math.min(.005,.2/distance(goal.a,goal.b)):1-Math.min(.005,.2/distance(goal.a,goal.b));
   const direct=sailingBearing(p,gatePoint(goal,f));
   for(let off=-6;off<=12;off+=2){let h=norm(Math.round(direct+off));let b=integrateCommand(p,{mode:'HDG',h},Math.min(30,(deadline-p.time)/60000),wind,boat,land,goal);if(b?.finish)hits.push({hdg,m,h,time:b.time});}
  }
 }
 hits.sort((a,b)=>a.time-b.time);let best=null;
 for(let t of hits.slice(0,40))for(let dh1 of [-1,0,1])for(let dm of [-1,0,1])for(let dh2 of [-1,0,1]){
  const h1=norm(t.hdg+dh1),m=t.m+dm,h2=norm(t.h+dh2);if(m<=0)continue;
  const a=integrateCommand(origin,{mode:'HDG',h:h1},m,wind,boat,land,goal,true);if(!a?.samples?.length||a.finish)continue;
  const b=integrateCommand(a,{mode:'HDG',h:h2},Math.min(30,(deadline-a.time)/60000),wind,boat,land,goal,true);if(!b?.finish||best&&b.time>=best.time)continue;
  best={a,b,h1,h2,time:b.time};
 }
 if(!best)return null;
 let path=[origin];for(const [z,h,finish] of [[best.a,best.h1,false],[best.b,best.h2,true]]){const total=path.at(-1).total;for(let i=0;i<z.samples.length;i++){const q=z.samples[i],done=finish&&i===z.samples.length-1;path.push({...q,mode:'HDG',hdg:h,actualHdg:q.hdg,leg:0,total:total+q.nm,vmg:q.bsp*Math.cos(diff(q.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),goal)))*R),finished:done,gateCrossed:done,buoy:false});}}
 return path;
}
export async function route({start,targets,departure,step,wind,land,maxTime,boat=boats.class40,quality="standard",variant=0,refine=false,collect=1,gateLookahead=null,gateConstraint=null,smart=false,race=false,steeringMode='auto',onProgress=()=>{},cancel=()=>false,sharedVmgCache=null,corridorDiversity=false}){
 let origin={...start,time:departure,total:0,parent:null},iso=[],collected=[];
 const locked=steeringMode==='twa';
 const baseCfg=routingConfigs[quality]||routingConfigs.standard,cfg=race?{...baseCfg,beam:Math.ceil(baseCfg.beam*2),sector:Math.ceil(baseCfg.sector*1.8)}:baseCfg, adaptive=quality==='adaptive',precision=adaptive||quality==='max'||quality==='fine',vmgCache=sharedVmgCache??new Map();
 const vmax=Math.max(boat.max*(boat.simulationSpeed??1),1),forecastFactor=boat.simulationSpeed??1;
 let angle=quality==="max"&&!refine?2:cfg.angle,started=Date.now();
 for(let leg=0;leg<targets.length;leg++){
 const goal=targets[leg],isGate=goal.type==='gate',center=isGate?gatePoint(goal,.5):goal,legOrigin=origin,legBearing=bearing(origin,center),legDistance=Math.max(1,distance(origin,center));
 let front=[origin],lastViable=origin,found=null,iterations=0,firstArrival=-1,gateOptions=[];
 const follow=isGate?(gateLookahead||(refine?targets[leg+1]:null)):null;
 // A cheap continuous through-gate lookahead steers the search toward a
 // sensible approach AND exit, without assigning a mandatory crossing point.
 const width=isGate?distance(goal.a,goal.b):0,centerCos=Math.cos(center.lat*R);
 const hints=follow?Array.from({length:9},(_,i)=>{const a=gatePoint(goal,i/8);return {...a,after:distance(a,targetPosition(a,follow))}}):[];
 const minAfter=hints.length?Math.min(...hints.map(a=>a.after)):0;
 const gateAims=isGate?Array.from({length:precision?11:5},(_,i)=>gatePoint(goal,i/(precision?10:4))):[];
 function gateGuide(q){let best=Infinity;const c=Math.max(.02,Math.cos(q.lat*R));for(const a of hints)best=Math.min(best,60*Math.hypot(a.lat-q.lat,lonNorm(a.lon-q.lon)*c)+Math.max(0,a.after-minAfter));return best}
 function gateScore(n){return n.time+estimateNextMs(n,follow,wind,boat)}
 function chooseGate(){return gateOptions.sort((a,b)=>a.lookahead-b.lookahead||a.time-b.time)[0]}

 while(front.length&&front[0].time<=maxTime&&!found){
 if(cancel())throw Error('Izračun zaustavljen.');
 let next=new Map(),arrivals=[], closest=Math.min(...front.map(p=>distance(p,targetPosition(p,goal))));
 // A common time layer; shorten steps near the next target; never exceed horizon.
 let nearCoast=precision&&land&&front.slice(0,3).some(p=>(adaptive?[0,45,90,135,180,225,270,315]:[0,90,180,270]).some(h=>land.segment(p,move(p,h,adaptive?12:5))));
 let stepCap=adaptive?(nearCoast?5:closest<15?5:closest<35?10:30):quality==='max'?Math.min(step,refine?10:15):step;if(nearCoast)stepCap=Math.min(stepCap,5);
 let layerAngle=adaptive?(nearCoast||closest<15?6:closest<35?10:12):precision&&closest>60&&!nearCoast?Math.max(angle,3):angle;
 let headings=Array.from({length:Math.round(360/layerAngle)},(_,i)=>norm(i*layerAngle+(refine?layerAngle/2:0))),halfHeadings=headings.filter((_,i)=>i%2===0);
 let dt=precision?Math.min(stepCap,Math.max(2,closest/Math.max(boat.max*(boat.simulationSpeed??1),5)*60*.65)):stepCap;
 dt=Math.min(dt,(maxTime-front[0].time)/60000);if(dt<1e-5)break;
 const cell=Math.max(.025,dt/60*cfg.cell);
 for(let p of front){
 let w=wind(p.lat,p.lon,p.time);if(!w)continue;
 let aim=targetPosition(p,goal),direct=sailingBearing(p,aim),d=distance(p,aim);
 if(!isGate&&d<1e-8){arrivals.push({...p,leg,gateCrossed:!!goal.buoy,buoy:!!goal.buoy});continue}
 let key=Math.round(w.tws*10),opt=vmgCache.get(key);if(!opt){opt=bestVMG(key/10,boat);vmgCache.set(key,opt)}let gateHeads=gateAims.map(g=>sailingBearing(p,g));
 let candidates=[...(isGate?[Math.floor(direct),Math.ceil(direct),...gateHeads.flatMap(h=>[Math.floor(h),Math.ceil(h)])]:[]),...(race?[norm(direct-3),norm(direct+3),norm(direct-6),norm(direct+6)]:[]),...(smart&&Number.isFinite(p.hdg)?[p.hdg]:[]),direct,...gateHeads,...headings,norm(w.twd+opt.up.a),norm(w.twd-opt.up.a),norm(w.twd+opt.down.a),norm(w.twd-opt.down.a)];
 let seen=new Set();
 const commands=locked?[]:candidates.map(h=>({h,mode:'HDG'}));
 if(locked){
   // A point mark (unlike a finite gate) may need an exact final intercept.
   // Offer this HDG only within one physically reachable integration layer.
   if(!isGate&&d<=boat.max*(boat.simulationSpeed??1)*(boat.speedFactor??1)*dt/60+1e-7)commands.push({h:direct,mode:'HDG',intercept:true});
   const add=s=>{const signed=lonNorm(Math.round(s));if(Math.abs(signed)<=boat.dead)return;commands.push({mode:'TWA',signed,h:p.mode==='TWA'&&p.signed===signed?(p.actualHdg??norm(Math.round(w.twd-signed))):norm(Math.round(w.twd-signed))})};
   const directSigned=signedTWA(direct,w.twd);
   for(const s of [directSigned,directSigned-1,directSigned+1,directSigned-2,directSigned+2,opt.up.a,-opt.up.a,opt.down.a,-opt.down.a])add(s);
   if(p.mode==='TWA')for(const delta of [0,-1,1,-2,2])add(p.signed+delta);
   for(const h of [...gateHeads,...headings])add(signedTWA(h,w.twd));
   // Try a lock that anticipates the midpoint wind instead of reacting only
   // to the current instantaneous TWD. Every candidate is actually sailed.
   const future=wind(p.lat,p.lon,p.time+dt*30000);
   if(future){const s=signedTWA(direct,future.twd);for(let delta of [0,-1,1])add(s+delta)}
 } else if(steeringMode==='auto'){
 if(p.mode==='TWA')commands.push({h:p.actualHdg??norm(w.twd-p.signed),mode:'TWA',signed:p.signed});
 for(const h of [direct,...gateHeads,...halfHeadings,norm(w.twd+opt.up.a),norm(w.twd-opt.up.a),norm(w.twd+opt.down.a),norm(w.twd-opt.down.a)]){let signed=Math.round(signedTWA(h,w.twd));commands.push({h:norm(w.twd-signed),mode:'TWA',signed})}
 }
 for(let cmd of commands){let h=cmd.h;
 h=norm(cmd.mode==='HDG'&&!cmd.intercept&&isGate?Math.round(h):h);let headingKey=cmd.mode+ (cmd.mode==='TWA'?cmd.signed:Math.round(h*10000));if(seen.has(headingKey))continue;seen.add(headingKey);
 cmd.h=h;
 let z=integrateCommand(p,cmd,dt,wind,boat,land,gateConstraint||goal,false,w);if(!z||!z.first||cmd.intercept&&!z.finish)continue;
 // A targeted search may not sail across the *real* gate and only later
 // pretend to cross the chosen band. The first crossing must be in the band.
 if(gateConstraint&&z.finish){const f=gateFraction(z,goal);if(f< -1e-7||f>1+1e-7)continue;}
 let {finish,time,nm}=z,q={lat:z.lat,lon:z.lon};
 if(time>maxTime+1)continue;
 let changed=!sameCommand(p,{mode:cmd.mode,signed:cmd.signed,hdg:h}),turn=Number.isFinite(p.hdg)?diff(h,p.hdg):0;
 let held=(p.time-(p.lastTurn??p.time))/60000;
 // Ranking preference only; no speed/time penalty. Preserve the same command
 // when the progress difference is tiny, while retaining alternatives.
 // Only the smart beam ranks rapid large changes lower. The classic beam
 // remains completely free, and neither changes simulated speed or ETA.
 const quickTurn=changed&&Number.isFinite(p.hdg)&&held<30&&diff(h,p.actualHdg??p.hdg)>20;
 const signedTurn=locked&&Number.isFinite(p.actualHdg??p.hdg)?lonNorm(h-(p.actualHdg??p.hdg)):0;
 const largeTurn=locked&&changed&&Math.abs(signedTurn)>=20;
 const reversal=largeTurn&&Number.isFinite(p.lastLargeAt)&&p.time-p.lastLargeAt<=60*60000&&Math.sign(signedTurn)!==Math.sign(p.lastLargeTurn);
 let node={...(locked?{alternating:(p.alternating??0)+(reversal?1:0),lastLargeAt:largeTurn?p.time:p.lastLargeAt,lastLargeTurn:largeTurn?signedTurn:p.lastLargeTurn,pointIntercept:!!cmd.intercept}:{}),rapidTurns:(p.rapidTurns??0)+(quickTurn?1:0),mode:cmd.mode,signed:cmd.signed,commands:(p.commands??0)+(changed?1:0),lastTurn:changed||!Number.isFinite(p.hdg)?p.time:p.lastTurn,...q,time,total:p.total+nm,parent:p,hdg:h,actualHdg:z.last.hdg,twa:z.first.twa,tws:z.first.tws,twd:z.first.twd,bsp:z.bsp,vmg:z.bsp*Math.cos(diff(z.first.hdg,direct)*R),leg,gateCrossed:finish&&(isGate||!!goal.buoy),buoy:finish&&!!goal.buoy,finished:finish,plannedMinutes:dt};
 if(finish){arrivals.push(node);continue}
 let aim2=targetPosition(q,goal),remain=distance(q,aim2),x=Math.round(lonNorm(q.lon-center.lon)*60*centerCos/cell),y=Math.round((q.lat-center.lat)*60/cell),k=x+','+y+((smart||steeringMode==='auto')?','+cmd.mode+','+Math.floor((cmd.mode==='TWA'?cmd.signed:h)/15):'');
 node.remain=remain;node.score=(follow?Math.max(remain,gateGuide(q)):remain)+(smart?(locked?node.commands*.18+node.rapidTurns*.70+(node.alternating??0)*.65:node.commands*.12+node.rapidTurns*.42):0);
 // Forecast lookahead and variant adjustments are nonnegative. An already
 // dominated candidate in the same cell/steering bin cannot win, even with
 // zero future penalty; avoid expensive future wind and polar evaluation.
 const old=next.get(k);if(old&&node.score>=old.score)continue;
 if(race){
 const hd=bearing(q,aim2);
 let penalty=0,weight=0,lastHours=-1,lastV=null;
 for(const horizon of [1,2,4,6]){
   const hours=Math.min(horizon,remain/vmax);
   if(hours<=.05||time+hours*3600000>maxTime)continue;
   // When the remaining distance caps several horizons at the exact same
   // time, the sampled position, wind and polar inputs are identical.
   // Reuse that evaluation but still apply every original horizon weight.
   if(hours!==lastHours){
     lastHours=hours;lastV=null;
     const future=move(q,hd,Math.min(remain,vmax*hours*.45)),fw=wind(future.lat,future.lon,time+hours*3600000);
     if(fw){let v=0;for(let off=-80;off<=80;off+=20)v=Math.max(v,speed(fw.tws,diff(hd+off,fw.twd),boat)*forecastFactor*Math.cos(off*R));lastV=v}
   }
   if(lastV===null)continue;const v=lastV;
   const wt=1/horizon;penalty+=wt*Math.min(remain,vmax*hours)*.35*(1-clamp(v/vmax,0,1));weight+=wt;
 }
 if(weight)node.score+=penalty/weight;
 }if(variant){let traveled=distance(legOrigin,q),crossTrack=traveled*Math.sin(lonNorm(bearing(legOrigin,q)-legBearing)*R),wanted=Math.min(legDistance*.18,Math.max(1,traveled*.4));node.score+=.65*Math.abs(crossTrack-variant*wanted)}
 if(!old||node.score<old.score)next.set(k,node);
 }
 // Yield during large layers, so cancellation and map interaction still work.
 if(Date.now()-started>65){await new Promise(r=>setTimeout(r,0));started=Date.now();if(cancel())throw Error('Izračun zaustavljen.')}
 }
 if(arrivals.length){
 if(!follow&&collect===1){found=arrivals.sort((a,b)=>a.time-b.time||(a.commands??0)-(b.commands??0))[0];break}
 if(firstArrival<0)firstArrival=iterations;
 for(let n of arrivals){n.lookahead=follow?gateScore(n):n.time;gateOptions.push(n)}
 }
 if(firstArrival>=0&&iterations-firstArrival>=(collect>1?(follow?5:3):2)){found=chooseGate();break}
 let pool=[...next.values()].sort((a,b)=>a.score-b.score),kept=[],sectors=new Map();
 if(corridorDiversity&&legDistance>=65){
  // Separate lateral corridors of the *sailed* front, not fictitious
  // waypoints or penalties. Preserve the best nodes and reserve a quota
  // for alternate positions even if temporarily behind in VMG.
  const bins=new Map(),used=new Set(),width=Math.max(2,Math.min(18,Math.max(1,iterations)*dt/60*.9));
  const add=n=>{if(used.has(n)||kept.length>=cfg.beam)return;used.add(n);kept.push(n);};
  for(const n of pool){const cross=distance(legOrigin,n)*Math.sin(lonNorm(bearing(legOrigin,n)-legBearing)*R),k=Math.round(cross/width);const b=bins.get(k)??[];if(b.length<cfg.beam/3){b.push(n);bins.set(k,b);}}
  const lanes=[...bins.values()].sort((a,b)=>a[0].score-b[0].score);
  for(const n of pool.slice(0,Math.floor(cfg.beam*.6)))add(n);
  for(let rank=0;rank<cfg.beam&&kept.length<cfg.beam;rank++){let found=false;for(const lane of lanes){if(lane[rank]){found=true;add(lane[rank]);}}if(!found)break;}
  for(const n of pool){add(n);if(kept.length>=cfg.beam)break;}
 }else for(let n of pool){let s=Math.floor(bearing(center,n)/10);if((sectors.get(s)||0)<cfg.sector){sectors.set(s,(sectors.get(s)||0)+1);kept.push(n)}if(kept.length>=cfg.beam)break}
 front=kept;if(front.length)lastViable=front.reduce((a,b)=>a.remain<=b.remain?a:b);iterations++;iso.push(front.map(p=>({lat:p.lat,lon:p.lon})));if(iso.length>80)iso.shift();
 if(iterations%(precision?1:4)===0){onProgress({leg,remaining:Math.min(...front.map(n=>n.remain)),time:front[0]?.time,iso,frontier:front.length,iterations,step:dt});await new Promise(r=>setTimeout(r,0))}
 }
 if(!found&&gateOptions.length)found=chooseGate();if(!found){
 let path=unpack(lastViable);if(path.length<2)throw Error('Nema izvedivog polaznog segmenta. Provjeri vjetar, kopno ili koordinate.');
 return {path,iso,variant,refine,partial:true,stopReason:lastViable.time>=maxTime-1000?'horizon':'blocked',completedLegs:leg,remaining:distance(lastViable,targetPosition(lastViable,goal)),horizon:maxTime};
 }
 if(collect>1){let sorted=gateOptions.slice().sort((a,b)=>a.lookahead-b.lookahead||a.time-b.time),chosen=[],space=isGate?Math.max(.04,Math.min(.4,width/10)):.05;
 // Keep candidates from distinct portions of the line first, not four
 // slightly different arrivals hugging the same buoy.
 if(isGate){let zones=new Set();for(const a of sorted){const z=Math.min(4,Math.max(0,Math.floor(gateFraction(a,goal)*5)));if(zones.has(z))continue;zones.add(z);chosen.push(a);if(chosen.length>=collect)break;}}
 for(let a of sorted){if(chosen.length>=collect)break;if(chosen.every(b=>distance(a,b)>space))chosen.push(a)}
 if(!chosen.length)chosen=[found];collected=chosen.map(unpack)
 }
 origin=found;
 }
 function unpack(node){
 let coarse=[];for(let x=node;x;x=x.parent){let {parent,...clean}=x;coarse.push(clean)}coarse.reverse();
 let path=[coarse[0]];
 for(let i=1;i<coarse.length;i++){
   let a=coarse[i-1],b=coarse[i],goal=targets[b.leg],dt=b.plannedMinutes??(b.time-a.time)/60000;
   let z=integrateCommand(a,{mode:b.mode,h:b.hdg,signed:b.signed},dt,wind,boat,null,gateConstraint||goal,true);
   if(z?.samples?.length){
     for(let [j,v] of z.samples.entries()){
       let final=j===z.samples.length-1;
       path.push({...b,...v,hdg:b.hdg,actualHdg:v.hdg,vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),goal)))*R),total:a.total+v.nm,gateCrossed:final&&b.gateCrossed,buoy:final&&b.buoy,finished:final&&b.finished});
     }
     // Search endpoint and crossing time are authoritative (no map snapping).
     let last=path.at(-1);Object.assign(last,{lat:b.lat,lon:b.lon,time:b.time,total:b.total,gateCrossed:b.gateCrossed,buoy:b.buoy});
   }else path.push(b);
 }
 return path
}
 let path=unpack(origin);
 return {path,iso,variant,refine,partial:false,completedLegs:targets.length,remaining:0,horizon:maxTime,candidates:collect>1?collected:undefined};
}

// Stage beam: evaluate different areas of a gate with real sailing to the
// following marks. A bounded local fan covers parts missed by the main beam.
// Compute one independent entry state, including the original local gate fan.
export async function solveGateBranch(options,{state,branch,branches,leg,limit}){
 const {targets,boat=boats.class40,wind,onProgress=()=>{},cancel=()=>false}=options;
 const turbo=options.quality==='adaptive',sharedVmgCache=options.sharedVmgCache??new Map();
 const goal=targets[leg],last=leg===targets.length-1,follow=!last&&goal.type==='gate'?targets[leg+1]:null;
 const zone=(p,g)=>Math.min(4,Math.max(0,Math.floor(5*gateFraction(p,g))));
 const broadZone=(p,g)=>Math.min(2,Math.max(0,Math.floor(3*gateFraction(p,g))));
 const steering=p=>options.smart?{hdg:p.hdg,lastTurn:p.lastTurn,mode:p.mode,signed:p.signed,actualHdg:p.actualHdg,commands:p.commands,rapidTurns:p.rapidTurns,alternating:p.alternating,lastLargeAt:p.lastLargeAt,lastLargeTurn:p.lastLargeTurn}:{};
 const candidates=[],partials=[];
     if(cancel())throw Error('Izračun zaustavljen.');
     let end=state.path.at(-1),result;
     if(end.time>=options.maxTime-1000){if(state.path.length>1)partials.push({...state,partial:true,stopReason:'horizon',completedLegs:leg,remaining:distance(end,targetPosition(end,goal)),horizon:options.maxTime});return {candidates,partials}}
     const progress=p=>onProgress({...p,leg,branch:branch+1,branches});
     const run=(from,g,params={})=>route({...options,sharedVmgCache,start:{lat:from.lat,lon:from.lon,...steering(from)},departure:from.time,targets:[g],quality:options.quality==='max'?'fine':options.quality,refine:false,variant:0,collect:follow?(turbo&&limit===3?5:7):1,gateLookahead:follow,gateConstraint:null,onProgress:progress,...params});
     try{result=await run(end,goal)}catch(e){if(cancel())throw e;if(state.path.length>1)partials.push({...state,partial:true,stopReason:'blocked',completedLegs:leg,remaining:distance(end,targetPosition(end,goal)),horizon:options.maxTime});return {candidates,partials}}
     if(result.partial){let joined=state.path.concat(result.path.slice(1).map(n=>({...n,leg,total:end.total+n.total})));partials.push({...result,path:joined,completedLegs:leg});return {candidates,partials}}
     const paths=[result.path,...(result.candidates||[])].filter((r,i,all)=>all.findIndex(q=>distance(q.at(-1),r.at(-1))<.015&&Math.abs(q.at(-1).time-r.at(-1).time)<60000)===i);
     if(goal.approachSide){const direct=probeDirectedGate({...end,time:end.time},goal,options,Math.min(options.maxTime,result.path.at(-1).time+10*60000));if(direct&&direct.at(-1).time<result.path.at(-1).time)paths.unshift(direct);}
     // Fill unrepresented thirds of a wide gate using actual constrained
     // crossing searches from a common earlier approach anchor. Do this for
     // the best prior branch only to avoid multiplying ocean-length searches.
     if(follow&&branch===0&&distance(goal.a,goal.b)>.35){
       const width=distance(goal.a,goal.b),covered=new Set(paths.map(q=>zone(q.at(-1),goal))),base=result.path,finish=base.at(-1);
       const lead=Math.min(55,Math.max(12,width*2.2+5));let j=base.length-2;
       while(j>0&&finish.total-base[j].total<lead&&finish.time-base[j].time<8*3600000)j--;
       const anchor=base[j],fanEnd=Math.min(options.maxTime,finish.time+clamp(width/Math.max(2,boat.max*(boat.simulationSpeed??1)*.4)*1.8*3600000,3600000,6*3600000));
       const bands=turbo?limit:5,coverage=bands===3?new Set(paths.map(q=>broadZone(q.at(-1),goal))):covered;
       for(const z of (bands===3?[0,1,2]:[0,2,4,1,3])){if(cancel())throw Error('Izračun zaustavljen.');
         // Keep the full previous local fan for a close next mark. A crossing
         // somewhere within an edge band need not be the best exit. On long
         // legs explicitly probe both end thirds, even when represented.
         if(turbo&&bands===3?coverage.has(z)&&z===1:coverage.has(z)&&z!==0&&z!==2&&z!==4)continue;
         const section={type:'gate',a:gatePoint(goal,z/bands),b:gatePoint(goal,(z+1)/bands)};
         try{const alt=await run(anchor,section,{gateConstraint:goal,collect:1,race:false,maxTime:fanEnd,onProgress:p=>progress({...p,gateZone:z+1,gateZones:bands})});
           if(alt.partial)continue;
           const joined=base.slice(0,j+1).concat(alt.path.slice(1).map(n=>({...n,total:anchor.total+n.total})));
           const at=joined.at(-1);if(at.gateCrossed&&gateFraction(at,goal)>=-1e-7&&gateFraction(at,goal)<=1+1e-7)paths.push(joined);
         }catch(e){if(cancel())throw e;/* the whole-gate search remains valid */}
       }
     }
     for(const p of paths){
       const joined=state.path.concat(p.slice(1).map(n=>({...n,leg,total:end.total+n.total}))),at=joined.at(-1);let remaining=0,from=at;
       for(let i=leg+1;i<targets.length;i++){let to=targetPosition(from,targets[i]);if(i>leg+1)remaining+=distance(from,to);from=to}
       const clearance=goal.type==='gate'?Math.min(gateFraction(at,goal),1-gateFraction(at,goal))*distance(goal.a,goal.b):Infinity;
       const desired=goal.type==='gate'?Math.min(.15,distance(goal.a,goal.b)*.1):0;
       const clearancePenalty=boat.name==='Foil MAX'?Math.max(0,desired-clearance)/Math.max(desired,1e-9)*60000:0;
       candidates.push({path:joined,iso:result.iso,score:at.time+clearancePenalty+estimateNextMs(at,targets[leg+1],wind,boat)+remaining/Math.max(boat.max*(boat.simulationSpeed??1),1)*3600000});
     }
 return {candidates,partials};
}
export async function routeAcrossGates(options){
 const {start,departure,targets,boat=boats.class40,wind,onProgress=()=>{},cancel=()=>false}=options;
 const turbo=options.quality==='adaptive',sharedVmgCache=options.sharedVmgCache??new Map();
 // Turbo retains distinct thirds of a continuous gate; wider modes keep all five.
 const stageLimit=(goal,follow)=>{
   if(!turbo)return 5;
   // Nearby successor: keeping five possible crossing zones costs little and
   // helps optimize the immediate exit. Ocean-length continuations use three.
   return [0,.5,1].some(f=>{const p=gatePoint(goal,f);return distance(p,targetPosition(p,follow))<20})?5:3;
 };
 let states=[{path:[{...start,time:departure,total:0}],iso:[]}],partials=[];
 const zone=(p,g)=>Math.min(4,Math.max(0,Math.floor(5*gateFraction(p,g))));
 const broadZone=(p,g)=>Math.min(2,Math.max(0,Math.floor(3*gateFraction(p,g))));
 for(let leg=0;leg<targets.length;leg++){
   let candidates=[],goal=targets[leg],last=leg===targets.length-1,follow=!last&&goal.type==='gate'?targets[leg+1]:null,limit=follow?stageLimit(goal,follow):turbo?3:5;
   const tasks=states.map((state,branch)=>({state,branch,branches:states.length,leg,limit}));
   const solve=task=>solveGateBranch({...options,sharedVmgCache},task);
   // All branches start with independent positions and read-only physics.
   // Preserve the original order of insertion, even when completion differs.
   const answers=options.solveGateBranches&&tasks.length>1?await options.solveGateBranches(tasks,{...options,sharedVmgCache},solve):null;
   for(let i=0;i<tasks.length;i++){
     if(cancel())throw Error('Izračun zaustavljen.');
     const r=answers?.[i]??await solve(tasks[i]);
     candidates.push(...r.candidates);partials.push(...r.partials);
   }
   if(!candidates.length){if(partials.length){partials.sort(compareRoutes);const best=partials[0];return {...best,variant:0,global:true,searchAlternatives:partials.filter(x=>x!==best&&x.completedLegs===best.completedLegs).slice(0,4).map(x=>({...x,variant:0,global:true}))}}throw Error('Višeetapna pretraga nije pronašla prolaz kroz oznaku '+(leg+1));}
   candidates.sort((a,b)=>a.score-b.score);states=[];
   if(follow){const occupied=new Set();for(const c of candidates){const z=(limit===3?broadZone:zone)(c.path.at(-1),goal);if(occupied.has(z))continue;occupied.add(z);states.push(c);if(states.length>=limit)break;}}
   for(let c of candidates){if(states.length>=limit)break;let p=c.path.at(-1);if(states.every(s=>distance(p,s.path.at(-1))>.08||Math.abs(p.time-s.path.at(-1).time)>300000))states.push(c)}
   if(!states.length)states=[candidates[0]];
 }
 states.sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time);const done=x=>({...x,variant:0,global:true,partial:false,completedLegs:targets.length,remaining:0,horizon:options.maxTime});return {...done(states[0]),searchAlternatives:states.slice(1,5).map(done)};
}
// Fixed-path sensitivity: re-time each segment under a weather perturbation.
// It does not claim ensemble probabilities or re-optimize the course.
export function routeRisk(path,wind,boat){
 let result=[];
 for(let [label,scale,shift] of [['−10% vjetra',.9,0],['+10% vjetra',1.1,0],['−10° smjera',1,-10],['+10° smjera',1,10]]){
   let t=path[0].time,valid=true;
   for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i],nm=distance(a,b),mid=sailingMove(a,b.actualHdg??b.hdg,nm/2),duration=(b.time-a.time);
     for(let j=0;j<3;j++){let w=wind(mid.lat,mid.lon,t+duration/2);if(!w){valid=false;break}let v=speed(w.tws*scale,diff(b.actualHdg??b.hdg,w.twd+shift),boat)*(boat.simulationSpeed??1);if(v<.05){valid=false;break}duration=nm/v*3600000}
     if(!valid)break;t+=duration;
   }
   result.push({label,delta:valid?(t-path.at(-1).time)/60000:null})
 }
 return result
}
export function positionAt(path,time){
 if(!path.length||time<path[0].time||time>path.at(-1).time)return null;
 let i=path.findIndex(p=>p.time>=time);if(i<=0)return path[0];
 let a=path[i-1],b=path[i],f=(time-a.time)/Math.max(1,b.time-a.time);
 return {...b,lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f),total:(a.total??0)+((b.total??0)-(a.total??0))*f,time}
}
export function compareSteering(start,heading,wind,boat,target,minutes=60){
 const w=wind(start.lat,start.lon,start.time);if(!w)return null;
 return (boat.sail==='auto'?['HDG']:['HDG','TWA']).map(mode=>{
 let z=integrateCommand(start,{mode,h:heading,signed:Math.round(signedTWA(heading,w.twd))},minutes,wind,boat);
 return {mode,progress:z?distance(start,target)-distance(z,target):null,total:z?.nm??0,position:z||start}
 })
}
// Complete routes are always preferred. Incomplete ones are ranked by completed
// marks and distance to the next required mark, never by fictitious finish ETA.
export function compareRoutes(a,b){
 if(!!a.partial!==!!b.partial)return a.partial?1:-1;
 if(!a.partial)return a.path.at(-1).time-b.path.at(-1).time;
 return (b.completedLegs??0)-(a.completedLegs??0)||(a.remaining??Infinity)-(b.remaining??Infinity)||b.path.at(-1).time-a.path.at(-1).time
}
export function forecastHorizon(departure,lastForecast,hours){return Math.min(lastForecast,hours>0?departure+hours*3600000:lastForecast)}


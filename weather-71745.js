// Exact snapshot-local reuse. Cache only the temporally interpolated values
// at the four ORIGINAL GFS grid cells. Latitude/longitude fractions and wind
// direction/magnitude are still calculated for every exact query.
export {weather} from './weather-7177.js';
const norm=x=>(x%360+360)%360,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const R=Math.PI/180,MS_TO_KNOTS=1.9438444924406;
export function makeCalibratedWind(manifest,frames,calibration={}){
 const t=manifest.steps.map(s=>Date.parse(s.valid_time)),g=manifest.grid,e=manifest.encoding;
 const values=Float64Array.from({length:256},(_,i)=>(i-e.offset)*e.scale);
 const w=g.width,h=g.height,wrap=g.wrap_longitude!==false,lat0=g.lat0,lon0=g.lon0,dlat=g.dlat,dlon=g.dlon;
 const factor=calibration.windFactor??1,offset=calibration.windOffset??0,times=new Map();
 // Two hot time slots avoid repeated Map lookups in alternating start/midpoint integration.
 let lastTime,priorTime,lastSlice,priorSlice;
 function remember(time,a){priorTime=lastTime;priorSlice=lastSlice;lastTime=time;lastSlice=a;return a;}
 function timeSlice(time){
  if(lastSlice&&time===lastTime)return lastSlice;
  if(priorSlice&&time===priorTime)return remember(time,priorSlice);
  let a=times.get(time);if(a)return remember(time,a);
  if(!Number.isFinite(time)||time<t[0]||time>t.at(-1))return null;
  let lo=0,hi=t.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(t[mid]<time)lo=mid+1;else hi=mid;}
  const j=lo,i=t[j]===time?j:Math.max(0,j-1),bytes=frames[i],next=frames[j];if(!bytes||!next)return null;
  const f=i===j?0:(time-t[i])/(t[j]-t[i]);a={bytes,next,exact:i===j,f,k:1-f,cells:new Map()};
  if(times.size>=128)times.clear();times.set(time,a);return remember(time,a);
 }
 return function wind(lat,lon,time){
  const at=timeSlice(time);if(!at)return null;
  const x=wrap?norm(lon-lon0)/dlon:clamp((lon-lon0)/dlon,0,w-1),y=clamp((lat-lat0)/dlat,0,h-1);
  const x0=Math.floor(x),col=x0%w,row=Math.floor(y),a=x-x0,b=y-row,key=row*w+col;
  let v=key===at.lastKey?at.lastCell:at.cells.get(key);
  if(!v){
   const col2=wrap?(col+1)%w:Math.min(col+1,w-1),row2=Math.min(row+1,h-1);
   const p=key*2,q=(row*w+col2)*2,r=(row2*w+col)*2,s=(row2*w+col2)*2,{bytes,next,exact,f,k}=at;
   const cell=i=>exact?Math.fround(values[bytes[i]]):Math.fround(values[bytes[i]]*k+values[next[i]]*f);
   v=[cell(p),cell(p+1),cell(q),cell(q+1),cell(r),cell(r+1),cell(s),cell(s+1)];
   if(at.cells.size>=128)at.cells.clear();at.cells.set(key,v);
  }
  at.lastKey=key;at.lastCell=v;
  const u=(v[0]*(1-a)+v[2]*a)*(1-b)+(v[4]*(1-a)+v[6]*a)*b,vv=(v[1]*(1-a)+v[3]*a)*(1-b)+(v[5]*(1-a)+v[7]*a)*b,magnitude=Math.hypot(u,vv);
  const twd=magnitude<1e-4?0:norm(Math.atan2(-u,-vv)/R);
  return {tws:Math.max(0,magnitude*MS_TO_KNOTS*factor),twd:norm(twd+offset),u,v:vv};
 };
}

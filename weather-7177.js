// Exact, allocation-light interpolation of the same encoded UV grid as 7.17.6.
// Preserve all arithmetic ordering and Float32 cell blending. No rounding of
// spatial coordinates/times, no coarser weather grid, no approximation cache.
const norm=x=>(x%360+360)%360,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const MS_TO_KNOTS=1.9438444924406,R=Math.PI/180;
const contexts=new WeakMap();
function context(m){
 let c=contexts.get(m);if(c)return c;
 const e=m.encoding,g=m.grid;
 c={t:m.steps.map(s=>Date.parse(s.valid_time)),g,values:Float64Array.from({length:256},(_,i)=>(i-e.offset)*e.scale)};
 contexts.set(m,c);return c;
}
export function weather(manifest,frames,lat,lon,time){
 const {t,g,values}=context(manifest);
 if(!Number.isFinite(time)||time<t[0]||time>t.at(-1))return null;
 let lo=0,hi=t.length-1;
 while(lo<hi){const mid=(lo+hi)>>1;if(t[mid]<time)lo=mid+1;else hi=mid;}
 const j=lo,i=t[j]===time?j:Math.max(0,j-1),bytes=frames[i],next=frames[j];if(!bytes||!next)return null;
 const f=i===j?0:(time-t[i])/(t[j]-t[i]);
 const w=g.width,h=g.height,x=g.wrap_longitude===false?clamp((lon-g.lon0)/g.dlon,0,w-1):norm(lon-g.lon0)/g.dlon,y=clamp((lat-g.lat0)/g.dlat,0,h-1);
 const col=Math.floor(x)%w,row=Math.floor(y),col2=g.wrap_longitude===false?Math.min(col+1,w-1):(col+1)%w,row2=Math.min(row+1,h-1),a=x-Math.floor(x),b=y-row;
 const p=(row*w+col)*2,q=(row*w+col2)*2,r=(row2*w+col)*2,s=(row2*w+col2)*2;
 let pu,pv,qu,qv,ru,rv,su,sv;
 if(i===j){pu=Math.fround(values[bytes[p]]);pv=Math.fround(values[bytes[p+1]]);qu=Math.fround(values[bytes[q]]);qv=Math.fround(values[bytes[q+1]]);ru=Math.fround(values[bytes[r]]);rv=Math.fround(values[bytes[r+1]]);su=Math.fround(values[bytes[s]]);sv=Math.fround(values[bytes[s+1]]);}
 else {const k=1-f;
 pu=Math.fround(values[bytes[p]]*k+values[next[p]]*f);pv=Math.fround(values[bytes[p+1]]*k+values[next[p+1]]*f);
 qu=Math.fround(values[bytes[q]]*k+values[next[q]]*f);qv=Math.fround(values[bytes[q+1]]*k+values[next[q+1]]*f);
 ru=Math.fround(values[bytes[r]]*k+values[next[r]]*f);rv=Math.fround(values[bytes[r+1]]*k+values[next[r+1]]*f);
 su=Math.fround(values[bytes[s]]*k+values[next[s]]*f);sv=Math.fround(values[bytes[s+1]]*k+values[next[s+1]]*f);}
 const u=(pu*(1-a)+qu*a)*(1-b)+(ru*(1-a)+su*a)*b,v=(pv*(1-a)+qv*a)*(1-b)+(rv*(1-a)+sv*a)*b,magnitude=Math.hypot(u,v);
 return {tws:magnitude*MS_TO_KNOTS,twd:magnitude<1e-4?0:norm(Math.atan2(-u,-v)/R),u,v};
}

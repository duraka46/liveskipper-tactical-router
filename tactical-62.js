import {bearing,distance,diff,lonNorm,norm,move,integrateLeg} from './core-62.js';
// Compare fixed heading, fixed signed TWA and the computed plan over equal time.
export function tacticalPerformance(path,wind,boat,target,land,minutes=60){
 if(path.length<2)return null;
 const start=path[0],end=Math.min(path.at(-1).time,start.time+minutes*60000),w0=wind(start.lat,start.lon,start.time);
 if(!w0||end<=start.time)return null;
 const heading=path[1].hdg,signed=lonNorm(heading-w0.twd),goal=target||path.at(-1),initial=distance(start,goal);
 const results=[];
 for(const mode of (boat.sail==='auto'?['HDG','PLAN']:['HDG','TWA','PLAN'])){
  let p={...start},nm=0,reason=null,i=1;
  while(p.time<end-1){
   while(i<path.length-1&&path[i].time<=p.time+1)i++;
   const dt=Math.min(5,(end-p.time)/60000,mode==='PLAN'?(path[i].time-p.time)/60000:Infinity);
   if(dt<=0){reason='vrijeme';break}
   const w=wind(p.lat,p.lon,p.time);if(!w){reason='prognoza';break}
   const h=mode==='PLAN'?path[i].hdg:mode==='HDG'?heading:norm(w.twd+signed);
   const z=integrateLeg(p,h,dt,w,wind,boat);if(!z){reason='nema brzine';break}
   const q=move(p,h,z.nm);if(land?.segment(p,q)){reason='kopno';break}
   nm+=z.nm;p={...q,time:p.time+dt*60000};
  }
  results.push({mode,reason,progress:reason?null:initial-distance(p,goal),nm});
 }
 const valid=results.filter(r=>!r.reason).sort((a,b)=>b.progress-a.progress);
 let next=path.slice(2).findIndex(q=>diff(q.hdg,heading)>=5),turn=next<0?null:path[next+2],hold=(turn?path[next+1].time:path.at(-1).time)-start.time;
 const shifts=[1,3,6].map(hours=>{let t=start.time+hours*3600000;if(t>path.at(-1).time)return null;let j=path.findIndex(q=>q.time>=t),a=path[j-1],b=path[j],p=move(a,b.hdg,distance(a,b)*(t-a.time)/(b.time-a.time)),w=wind(p.lat,p.lon,t);return w?{hours,tws:w.tws,twd:w.twd,shift:lonNorm(w.twd-w0.twd)}:null}).filter(Boolean);
 return {minutes:(end-start.time)/60000,results,best:valid[0]||null,hold:hold/60000,turn,shifts};
}

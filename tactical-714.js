import {distance,signedTWA,integrateCommand,positionAt,sameCommand,lonNorm} from './core-714.js';
export function tacticalPerformance(path,wind,boat,target,land,minutes=60){
 if(path.length<2)return null;
 const start=path[0],end=Math.min(path.at(-1).time,start.time+minutes*60000),w0=wind(start.lat,start.lon,start.time);
 if(!w0||end<=start.time)return null;
 const heading=path[1].actualHdg??path[1].hdg,signed=Math.round(signedTWA(heading,w0.twd)),goal=target||path.at(-1),initial=distance(start,goal),results=[];
 for(let mode of (boat.sail==='auto'?['HDG']:['HDG','TWA'])){
 let z=integrateCommand(start,{mode,h:heading,signed},(end-start.time)/60000,wind,boat,land);
 results.push({mode,reason:z?null:'kopno ili prognoza',progress:z?initial-distance(z,goal):null,nm:z?.nm??0});
 }
 let p=positionAt(path,end);results.push({mode:'PLAN',reason:null,progress:initial-distance(p,goal),nm:p.total??distance(start,p)});
 const valid=results.filter(r=>!r.reason).sort((a,b)=>b.progress-a.progress);
 let next=path.slice(2).findIndex((q,i)=>!sameCommand(path[i+1],q)),turn=next<0?null:path[next+2],hold=(turn?path[next+1].time:path.at(-1).time)-start.time;
 const shifts=[1,3,6].map(hours=>{let t=start.time+hours*3600000,p=positionAt(path,t),w=p&&wind(p.lat,p.lon,t);return w?{hours,tws:w.tws,twd:w.twd,shift:lonNorm(w.twd-w0.twd)}:null}).filter(Boolean);
 return {minutes:(end-start.time)/60000,results,best:valid[0]||null,hold:hold/60000,turn,shifts}
}

// Treat a single profitable return maneuver differently from a staircase.
// This is a relative candidate guard, not an absolute tack/gybe limit.
import {displayedGroups} from './commands-71715.js';
import {steeringMetrics} from './precision-716.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import {distance,lonNorm} from './core-71714.js';
const M=60000,actual=p=>p.actualHdg??p.hdg;
export const ISOLATED_GAIN_MS=15000;
function byLeg(path){
 const out=[];let start=0;
 for(let i=1;i<path.length;i++)if(path[i].finished){out.push(path.slice(start,i+1));start=i;}
 if(start<path.length-1)out.push(path.slice(start));
 return out;
}
// Two opposing turns are one isolated return. Three or more consecutive
// opposing turns in close time/distance form a staircase. Count only real
// displayed command changes, not drift of heading while locked to TWA.
export function staircaseStats(path){
 let last=null,chain=0,maxChain=0,repeat=0;
 const groups=displayedGroups(path);
 for(let i=1;i<groups.length;i++){
  const a=groups[i-1],b=groups[i];
  if(a.leg!==b.leg){last=null;chain=0;continue;}
  const pos=b.start,angle=lonNorm(actual(path[b.first])-actual(a.end));
  if(!Number.isFinite(angle)||Math.abs(angle)<20)continue;
  const sign=Math.sign(angle);
  const close=last&&(pos.time-last.pos.time<=60*M||distance(pos,last.pos)<=5);
  chain=close&&sign!==last.sign?chain+1:1;
  maxChain=Math.max(chain,maxChain);if(chain>=3)repeat++;
  last={pos,sign};
 }
 return {maxChain,repeat};
}
const metrics=p=>({...steeringMetrics(p),short:shortHolds(p),rapidCount:rapidChanges(p),...staircaseStats(p)});
export function maneuverAssessment(candidate,base){
 const a=metrics(candidate.path),b=metrics(base.path),la=byLeg(candidate.path),lb=byLeg(base.path);
 if(la.length!==lb.length)return {ok:false,reason:'leg-count'};
 // No added chain of three or more reversing turns, even if a different
 // part of the race has become smoother. One additional isolated return
 // is allowed per candidate comparison, not a lifetime race limit.
 let extra=0;
 for(let i=0;i<la.length;i++){
  const x=metrics(la[i]),y=metrics(lb[i]);
  if(x.repeat>y.repeat||x.maxChain>Math.max(2,y.maxChain))return {ok:false,reason:'staircase'};
  if(x.alternating>y.alternating+1||x.rapidCount>y.rapidCount+1||x.short>y.short+1||x.commands>y.commands+2)return {ok:false,reason:'local-density'};
  extra+=Math.max(0,x.alternating-y.alternating,x.rapidCount-y.rapidCount,x.short-y.short);
 }
 if(extra>1||a.alternating>b.alternating+1||a.rapidCount>b.rapidCount+1||a.short>b.short+1||a.commands>b.commands+2)return {ok:false,reason:'route-density'};
 return {ok:true,extra,minimumGainMs:extra?ISOLATED_GAIN_MS:5000,before:b,after:a};
}

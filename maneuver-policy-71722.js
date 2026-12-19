// Final candidate ranking. All maneuvers have the original physical model;
// the margin only decides between independently simulated schedules.
// Charge a small incremental ETA margin for extra steering, a larger
// margin for concentrated reversals, never a lifetime tack/gybe cap.
import {displayedGroups} from './commands-71715.js';
import {steeringMetrics} from './precision-716.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import {distance,lonNorm} from './core-71714.js';
const M=60000,actual=p=>p.actualHdg??p.hdg,positive=x=>Math.max(0,x);
export const MANEUVER_POLICY=Object.freeze({equivalentMs:5000,perExtraMs:15000,perRepeatedMs:30000,perPeakMs:15000,excessivePer5NM:6,excessivePerHour:8,excessiveCommands5NM:12,excessiveCommandsHour:16});
function byLeg(path){
 const out=[];let start=0;
 for(let i=1;i<path.length;i++)if(path[i].finished){out.push(path.slice(start,i+1));start=i;}
 if(start<path.length-1)out.push(path.slice(start));
 return out;
}
function peak(events,key,width){
 let max=0,left=0;
 for(let right=0;right<events.length;right++){
  while(left<right&&events[right][key]-events[left][key]>width)left++;
  max=Math.max(max,right-left+1);
 }
 return max;
}
// Count alternating *ordered* commands, not curvature under the same TWA.
// Density is based on actual sailed distance and time in sliding windows,
// not the full voyage length or a fixed total number of maneuvers.
export function staircaseStats(path){
 let last=null,chain=0,maxChain=0,repeat=0,peak5NM=0,peakHour=0,peakCommands5NM=0,peakCommandsHour=0,along=0,events=[],commands=[];
 const groups=displayedGroups(path),cumulative=[0];
 for(let i=1;i<path.length;i++){along+=distance(path[i-1],path[i]);cumulative.push(along);}
 const flush=()=>{peak5NM=Math.max(peak5NM,peak(events,'nm',5));peakHour=Math.max(peakHour,peak(events,'time',60*M));peakCommands5NM=Math.max(peakCommands5NM,peak(commands,'nm',5));peakCommandsHour=Math.max(peakCommandsHour,peak(commands,'time',60*M));events=[];commands=[];last=null;chain=0;};
 for(let i=1;i<groups.length;i++){
  const a=groups[i-1],b=groups[i];
  if(a.leg!==b.leg){flush();continue;}
  const pos=b.start,angle=lonNorm(actual(path[b.first])-actual(a.end)),event={time:pos.time,nm:cumulative[b.first-1],sign:Math.sign(angle)};
  commands.push(event);
  if(!Number.isFinite(angle)||Math.abs(angle)<20)continue;
  const close=last&&(event.time-last.time<=60*M||event.nm-last.nm<=5);
  chain=close&&event.sign!==last.sign?chain+1:1;
  maxChain=Math.max(chain,maxChain);
  if(chain>=2)events.push(event);
  if(chain>=3)repeat++;
  last=event;
 }
 flush();
 return {maxChain,repeat,peak5NM,peakHour,peakCommands5NM,peakCommandsHour};
}
const metrics=p=>({...steeringMetrics(p),short:shortHolds(p),rapidCount:rapidChanges(p),...staircaseStats(p)});
// Candidate paths are immutable in this selection phase. Avoid recomputing
// a multi-day baseline’s steering profile for every launch/rejoin proposal.
const profiles=new WeakMap();
function profile(path){
 let x=profiles.get(path);
 if(!x){x={whole:metrics(path),legs:byLeg(path).map(metrics)};profiles.set(path,x);}
 return x;
}
// Scoped opt-in used by the ETA-first release. Legacy versions retain the
// existing steering preference; this flag changes ranking, never physics.
let etaFirst=false;
export function setETAFirst(value){const prior=etaFirst;etaFirst=!!value;return prior;}
export function maneuverAssessment(candidate,base){
 const ca=profile(candidate.path),ba=profile(base.path),a=ca.whole,b=ba.whole,la=ca.legs,lb=ba.legs,policy=MANEUVER_POLICY;
 if(la.length!==lb.length)return {ok:false,reason:'leg-count'};
 if(etaFirst)return {ok:true,extra:Math.max(0,a.commands-b.commands),repeated:0,peakIncrease:0,minimumGainMs:0,before:b,after:a};
 let extra=0,repeated=0,peakIncrease=0;
 for(let i=0;i<la.length;i++){
  const x=la[i],y=lb[i];
  // Reject only a genuinely excessive NEW concentration. An isolated or
  // moderate repeated sequence remains eligible at a higher ETA threshold.
  if((x.peak5NM>=policy.excessivePer5NM&&x.peak5NM>y.peak5NM)||(x.peakHour>=policy.excessivePerHour&&x.peakHour>y.peakHour)||(x.peakCommands5NM>=policy.excessiveCommands5NM&&x.peakCommands5NM>y.peakCommands5NM)||(x.peakCommandsHour>=policy.excessiveCommandsHour&&x.peakCommandsHour>y.peakCommandsHour))return {ok:false,reason:'excessive-density',leg:i,peak5NM:x.peak5NM,peakHour:x.peakHour};
  extra+=Math.max(positive(x.commands-y.commands),positive(x.alternating-y.alternating),positive(x.rapidCount-y.rapidCount),positive(x.short-y.short));
  repeated+=positive(x.repeat-y.repeat);
  // One isolated return has no density surcharge. Concentration beyond
  // one within a 5 NM/hour window becomes progressively less attractive.
  peakIncrease+=Math.max(positive(x.peak5NM-Math.max(1,y.peak5NM)),positive(x.peakHour-Math.max(1,y.peakHour)));
 }
 const minimumGainMs=Math.max(policy.equivalentMs,extra*policy.perExtraMs+repeated*policy.perRepeatedMs+peakIncrease*policy.perPeakMs);
 return {ok:true,extra,repeated,peakIncrease,minimumGainMs,before:b,after:a};
}
// Compare the candidate with the actual incumbent, not a fictional loss
// in boat speed. Do not select a slower plan or a negligible change.
export function betterManeuver(candidate,incumbent,baseline=incumbent){
 const guard=maneuverAssessment(candidate,baseline),gain=incumbent.path.at(-1).time-candidate.path.at(-1).time;
 if(!guard.ok)return {...guard,gain,accept:false};
 const compare=incumbent===baseline?guard:maneuverAssessment(candidate,incumbent);
 if(!compare.ok)return {...compare,gain,accept:false};
 return {...guard,minimumGainMs:compare.minimumGainMs,gain,accept:etaFirst?gain>0:gain>=compare.minimumGainMs};
}

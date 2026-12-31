// Fixed-work, independent late-leg search for the locked-TWA solver.
// Each search begins at an actual command boundary of the audited incumbent.
// No race-specific times, positions, forecast IDs or synthetic marks.
import {distance} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {replayArchived} from './stable-history-71761.js';
import {galapagosSide,northQuality} from './whale-north-gate-71813.js';
const H=3600000,MIN=60000,eta=r=>r.path.at(-1).time;
const pure=r=>r?.path?.length>1&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180);

// Long enough to justify reopening, but never launch a new ocean search.
// Pick the next real switch after a time window; do not interpolate a
// position or cut a hold in the middle of its integration cadence.
export function whaleTailAnchors(path){
 if(!path?.length||path.length<3)return [];
 const end=path.at(-1).time,hours=(end-path[0].time)/H;
 if(!Number.isFinite(hours)||hours<4||hours>48)return [];
 const groups=displayedGroups(path),used=new Set(),out=[];
 for(const [window,fraction,rotate,step] of [[15,.5,10,8],[12,.4,-8,8],[6,.2,0,5]]){
  const cutoff=end-Math.min(window,hours*fraction)*H;
  const gr=groups.find(g=>g.first>1&&g.start.time>=cutoff-2*MIN&&g.start.time<=end-30*MIN);
  if(!gr||used.has(gr.first-1))continue;
  used.add(gr.first-1);
  out.push({index:gr.first-1,window,rotate,step});
 }
 return out;
}

export async function refineWhaleGateTail(incumbent,o,{search,progress=()=>{},leg=0,margin,verify=verifyFinal,replay=replayArchived}={}){
 const goal=o.targets?.[0],north=!!galapagosSide(goal);
 const report={baselineEta:incumbent?.path?.at(-1)?.time??null,selectedEta:incumbent?.path?.at(-1)?.time??null,searches:0,tested:0,trials:[],savedMs:0};
 if(goal?.type!=='gate'||!pure(incumbent)||incumbent.partial||!incumbent.commandAudit?.checked||typeof search!=='function')return {route:incumbent,report};
 margin??=Math.min(north?.35:.2,distance(goal.a,goal.b)*.08);
 const anchors=whaleTailAnchors(incumbent.path),jobs=anchors.slice(),used=new Set(anchors.map(x=>x.index));
 let best=incumbent;
 // Anchor positions come only from the immutable incumbent. At most one
 // adjacent-boundary retry can be inserted for a rejected first seam.
 for(let j=0;j<jobs.length;j++){
  const {index,window,rotate,step,retry=false}=jobs[j];
  if(o.cancel?.())throw Error('Izračun zaustavljen.');
  const origin=incumbent.path[index],deadline=Math.min(o.maxTime,eta(best));
  const trial={window,start:origin.time,adopted:false,...(retry?{retry:true}:{})};report.trials.push(trial);
  if(origin.time>=deadline-30*MIN){trial.status='no-window';continue;}
  const profile={id:'locked-gate-tail-'+window+(retry?'-retry':''),step,bin:.075,keep:4,cap:160,vmg:true,vmgWeight:.04,rotated:true,rotate,extra:true,approachCorridor:north?60:0,minMargin:margin};
  report.searches++;
  const emit=p=>progress({...p,phase:'whale-gate-tail',leg,branchIndex:report.searches,branches:jobs.length,eta:eta(best)});
  emit({});
  const tail=await search(origin,goal,{...o,maxTime:deadline,steeringMode:'twa'},0,profile,emit);
  report.tested+=tail?.tested??0;
  if(o.cancel?.())throw Error('Izračun zaustavljen.');
  if(!tail?.reached||!pure(tail)){trial.status='no-crossing';continue;}
  const last=tail.path.at(-1);trial.eta=last.time;
  if(last.time>=eta(best)-.01){trial.status='not-faster';continue;}
  if(Math.min(distance(last,goal.a),distance(last,goal.b))<margin-1e-7){trial.status='margin';continue;}
  // Keep the exact original sailed prefix. The independent audit replays
  // the joined whole-degree schedule from the original start, including
  // the seam, coast, gate direction, crossing time, and endpoint.
  const path=incumbent.path.slice(0,index+1).concat(tail.path.slice(1).map(p=>({...p,leg:0})));
  let candidate={...incumbent,path,partial:false,completedLegs:1,remaining:0};
  if(north&&!northQuality(candidate,goal).normal){trial.status='wrong-side';continue;}
  let audit=await verify(candidate,o);
  if(!audit.checked){
   trial.auditReason=audit.reason??'unverified';
   // A seam can reset the 2-minute integration cadence even if its TWA
   // remains identical. Resail the exact joined command schedule once.
   const repaired=o.wind&&o.boat?await replay(candidate,{...o,maxTime:deadline},false):null;
   if(pure(repaired)&&!repaired.partial&&eta(repaired)<eta(best)-.01&&Math.min(distance(repaired.path.at(-1),goal.a),distance(repaired.path.at(-1),goal.b))>=margin-1e-7&&(!north||northQuality(repaired,goal).normal)){
    const originalStart=incumbent.path[0],offset=(originalStart.total??0)-(repaired.path[0].total??0);
    const replayed={...repaired,path:[originalStart,...repaired.path.slice(1).map(p=>({...p,total:(p.total??0)+offset}))]};
    const a=await verify(replayed,o);
    if(a.checked){candidate={...candidate,...replayed};audit=a;trial.eta=eta(replayed);trial.replayed=true;}
   }
   if(!audit.checked){
    trial.status='audit-rejected';
    // The longest reopening is the most strategically useful. If its
    // seam fails independently, try the next actual switch once, not an
    // unlimited refinement loop. Other scheduled jobs remain unchanged.
    if(j===0&&!retry){
     const n=displayedGroups(incumbent.path).find(g=>g.first-1>index&&!used.has(g.first-1)&&g.start.time<=origin.time+45*MIN&&g.start.time<=deadline-30*MIN);
     if(n){used.add(n.first-1);jobs.splice(j+1,0,{index:n.first-1,window,rotate,step,retry:true});}
    }
    continue;
   }
  }
  best={...candidate,commandAudit:{...audit,adopted:true,scheduleVerified:true},gateAudit:audit.gateAudit};
  trial.status='verified';trial.adopted=true;report.selectedEta=eta(best);report.savedMs=report.baselineEta-report.selectedEta;
  emit({});
 }
 return {route:best,report};
}

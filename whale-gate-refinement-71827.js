// Reuse real gate schedules when the player advances or switches from a
// full race to first-gate priority. Only command timings are reused;
// every candidate is integrated and audited from the new live position.
import {distance,targetPosition,positionAt} from './core-71750.js';
const H=3600000;
export function firstGateClockSeed(r,o){
 const path=r?.path,g=o.targets?.[0],t=o.departure;
 if(g?.type!=='gate'||!path?.length||!Number.isFinite(t))return null;
 const last=path.findIndex((p,i)=>i>0&&p.finished&&p.leg===0);
 if(last<1||distance(path[last],targetPosition(path[last],g))>.01)return null;
 if(t<path[0].time||t>=path[last].time||t-path[0].time>6*H)return null;
 const at=positionAt(path.slice(0,last+1),t);
 if(!at||distance(at,o.start)>5)return null;
 const tail=path.slice(0,last+1).filter(p=>p.time>t);
 if(!tail.length||tail.some(p=>p.mode!=='TWA'||!Number.isInteger(p.signed)))return null;
 return {path:[{...o.start,time:t,total:0},...tail.map(p=>({...p,leg:0,total:(p.total??0)-(at.total??0)}))],partial:false,completedLegs:1,remaining:0,iso:[]};
}
// Preserve feasible whole-degree commands with a practical minimum hold
// during the new deep stage; older fully audited routes remain eligible.
export function practicalGatePlan(plan){
 return plan?.length>0&&plan.every((p,i)=>Number.isInteger(p.s)&&Math.abs(p.s)<=180&&Number.isFinite(p.m)&&p.m>0&&(i===plan.length-1||p.m>=2));
}
// A positive local improvement changes the surrounding optimum. Two fixed,
// independently recentered sweeps search it, without timing-based cutoffs.
export async function repeatGateRefinement(run,{cancel=()=>false,maxPasses=2,budget=2800}={}){
 const reports=[];
 for(let i=0;i<maxPasses;i++){
  if(cancel())throw Error('Izračun zaustavljen.');
  const report=await run(i+1,budget);if(!report)break;
  reports.push(report);if(!report.accepted)break;
 }
 return reports;
}

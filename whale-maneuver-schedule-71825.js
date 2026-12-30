// Deterministic, bounded search of complete locked-TWA command schedules.
// The caller supplies real physics, gate validation and command auditing.
// No new isochrones, no wall-clock termination, no synthetic wind or HDG.
const clone=p=>p.map(x=>({...x}));
const angle=s=>((s+180)%360+360)%360-180;
function normalized(input){
 const out=[];
 for(const a of input){
  if(!Number.isInteger(a.s)||Math.abs(a.s)>180||!Number.isFinite(a.m)||a.m<=1e-6)return null;
  const prev=out.at(-1);
  if(prev&&prev.s===a.s)prev.m+=a.m;
  else out.push({mode:'TWA',s:a.s,m:a.m});
 }
 return out;
}
function indices(n,max){
 if(n<=max)return Array.from({length:n},(_,i)=>i);
 // Preserve both opening and final maneuvers and sample the rest evenly.
 const set=new Set([0,1,n-2,n-1]);
 for(let k=0;k<max-2;k++)set.add(Math.round(k*(n-1)/Math.max(1,max-3)));
 return [...set].sort((a,b)=>a-b);
}
export function whaleManeuverBudget(hours){
 // Bound total integration cost on ocean-length runs. The expensive wide
 // search remains unchanged; spend more on replay for shorter schedules.
 return Math.max(220,Math.min(1900,Math.floor(1900*36/Math.max(36,hours||36))));
}
export async function optimizeWhaleManeuvers({getPlan,offer,hours,progress=()=>{},cancel=()=>false,yieldWork=()=>new Promise(r=>setTimeout(r,0)),budget=whaleManeuverBudget(hours)}){
 const initial=normalized(getPlan()),report={tested:0,accepted:0,wide:0,local:0,fine:0,nonAdjacent:0,opening:0,passes:0,budget};
 if(!initial||initial.length<2)return report;
 const seen=new Set(),key=p=>p.map(a=>a.s+':'+a.m).join('|');
 seen.add(key(initial));
 const maxIndices=budget>=1500?18:budget>=900?12:8;
 const active=()=>normalized(getPlan());
 let ceiling=budget;
 async function attempt(input,phase,i,j){
  if(cancel())throw Error('Izračun zaustavljen.');
  if(report.tested>=ceiling)return false;
  const p=normalized(input);if(!p||p.length<1)return false;
  const k=key(p);if(seen.has(k))return false;seen.add(k);
  report.tested++;report[phase]++;
  if(j!=null&&j-i>1)report.nonAdjacent++;
  if(i===0)report.opening++;
  if(await offer(p,phase))report.accepted++;
  if(report.tested%64===0){progress({...report,stage:phase});await yieldWork();}
  return true;
 }
 // Coarse balanced moves between any distant pair. The initial schedule is
 // frozen for this sweep; local passes then polish the fastest audited one.
 ceiling=Math.min(budget,Math.max(40,Math.floor(budget*.24)));
 const wideIndices=indices(initial.length-1,maxIndices);
 for(const i of wideIndices){
  if(report.tested>=ceiling)break;
  for(const dt of [-90,-60,-30,30,60,90])for(const j of wideIndices){
   if(j<=i||report.tested>=ceiling)continue;
   const p=clone(initial);p[i].m+=dt;p[j].m-=dt;
   await attempt(p,'wide',i,j);
  }
  if(i>0)for(const j of [i-1,i+1]){
   const p=clone(initial);p[j].m+=p[i].m;p.splice(i,1);
   await attempt(p,'wide',i,j);
  }
 }
 // Coordinate refinement uses all pairs on normal-length schedules, with
 // a deterministic bounded sample on very long schedules. A transfer can
 // combine two different switch instants without shifting every later one.
 async function passes(steps,phase,limit){
  ceiling=limit;
  for(const dt of steps){
   if(report.tested>=ceiling)break;
   report.passes++;
   for(const i of indices(active().length,maxIndices)){
    if(report.tested>=ceiling)break;
    for(const da of [-1,1]){
     const p=clone(active());if(!p[i])continue;p[i].s=angle(p[i].s+da);
     await attempt(p,phase,i);
    }
    if(i>=active().length-1)continue;
    for(const dm of [-dt,dt]){
     const p=clone(active());p[i].m+=dm;if(p[i].m<=1e-6)continue;
     await attempt(p,phase,i);
     // Keep the candidate's time move while compensating at a separate
     // maneuver, even if the single move did not improve ETA.
     for(const j of indices(p.length-1,maxIndices)){
      if(j<=i||report.tested>=ceiling)continue;
      const v=clone(p);v[j].m-=dm;await attempt(v,phase,i,j);
     }
    }
   }
   progress({...report,stage:phase,step:dt});await yieldWork();
  }
 }
 await passes([30,15,7.5,3,1,.25,.05],'local',Math.max(report.tested,Math.floor(budget*.7)));
 // Re-open coarse timing after the first pass has merged or changed angles;
 // narrow once again to sub-minute precision. Fixed order, no random drift.
 await passes([15,5,2,.5,.1],'fine',budget);
 // A final recentered pass only if a real improvement was found and work
 // remains. This can unlock a different final gate interception.
 if(report.accepted&&report.tested<budget)await passes([15,5,2,.5,.1],'fine',budget);
 return report;
}

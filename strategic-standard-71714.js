// Independent large-scale manoeuvre search. Never changes the core weather,
// polars, integration step, mandatory gates or coastline checks.
// Explore both sides of each substantial leg, not just locally faster VMG.
import {integrateCommand,gatePoint,sailingBearing,targetPosition,distance,norm,diff,R} from './core-7165.js';
import {generateEnduranceDirect} from './endurance-candidates-7176.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,MIN=60000,MAX_LEGS=4,LIMIT=12;
const eta=c=>c.result.path.at(-1).time;
const next=c=>c.result.path.find(p=>p.finished)?.time??Infinity;
const key=c=>[c.leg,c.heading,c.hours,c.result.path.filter(p=>p.finished).map(p=>p.lat.toFixed(5)+','+p.lon.toFixed(5)).join(';'),Math.round(eta(c)/1000)].join('|');
function shortlist(rows,limit=LIMIT){
 const unique=[...new Map(rows.map(c=>[key(c),c])).values()];
 const selected=[],seen=new Set(),add=c=>{if(c&&!seen.has(key(c))&&selected.length<limit){seen.add(key(c));selected.push(c);}};
 const byEta=unique.slice().sort((a,b)=>eta(a)-eta(b)),byGate=unique.slice().sort((a,b)=>next(a)-next(b));
 byEta.slice(0,4).forEach(add);byGate.slice(0,2).forEach(add);
 // Reserve candidates for both departure directions and later leg searches.
 const groups=new Set();
 for(const c of byEta){const k=c.leg+':'+c.side;if(groups.has(k))continue;groups.add(k);add(c);}
 for(const c of byEta)add(c);
 return selected;
}
function center(g){return g.type==='gate'?gatePoint(g,.5):g;}
function legsOf(result,opts){
 const path=result.path,marks=path.map((p,i)=>p.finished?i:-1).filter(i=>i>0);
 let start=0;
 return marks.map((end,leg)=>{const a=path[start],b=path[end],s={leg,start,end,hours:(b.time-a.time)/H,nm:distance(a,center(opts.targets[leg]))};start=end;return s;})
 .filter(s=>s.hours>=10&&s.nm>=65);
}
export async function searchStrategicRoutes(baseline,opts,{onProgress=()=>{},budgetMs=Infinity}={}){
 const deadline=performance.now()+budgetMs,expired=()=>performance.now()>=deadline;
 const empty=(reason,stats={})=>({candidates:[],tested:0,legs:0,reason,...stats});
 if(opts.steeringMode==='twa'||baseline?.partial||!makeRouteReference(baseline,opts.targets))return empty('Nema dovršene rute za stratešku provjeru.');
 const legs=legsOf(baseline,opts);if(!legs.length)return empty('Kratke dionice.');
 // Bound cost on very long multi-gate races. Prioritize the first substantial
 // leg (actionable now), then the longest other legs.
 const chosen=[legs[0],...legs.slice(1).sort((a,b)=>b.hours-a.hours).slice(0,MAX_LEGS-1)];
 let tested=0,pool=[],attempts=new Set(),accepted=0;
 for(const info of chosen){
  if(expired())break;
  if(opts.cancel?.())return empty('Zaustavljeno.',{tested,legs:chosen.length});
  const {leg,start,hours:legHours}=info,g=opts.targets[leg],origin=baseline.path[start];
  const anchor=Math.round(sailingBearing(origin,center(g))),maxHold=Math.min(48,Math.floor(legHours*.75));
  const durations=[...new Set([.125,.25,.4,.45,.6].map(f=>Math.max(1,Math.min(maxHold,Math.round(legHours*f)))))];
  const local=[];
  const attempt=async(heading,hours)=>{
   heading=norm(Math.round(heading));hours=Math.round(hours*2)/2;
   if(hours<1||hours>maxHold||opts.cancel?.()||expired())return;
   const fingerprint=leg+'|'+heading+'|'+hours;if(attempts.has(fingerprint))return;attempts.add(fingerprint);tested++;
   if(tested%4===0){onProgress({tested,leg,accepted});await new Promise(r=>setTimeout(r,0));}
   // A prefix that hits land or cannot be sailed is rejected, not patched.
   const z=integrateCommand(origin,{mode:'HDG',h:heading},hours*60,opts.wind,opts.boat,opts.land,g,true);
   if(!z?.samples?.length||z.finish||z.time>=opts.maxTime||opts.cancel?.()||expired())return;
   const suffix=await generateEnduranceDirect({...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,targets:opts.targets.slice(leg),cancel:()=>opts.cancel?.()||expired()},{width:24,limit:4,maxEvaluations:3000});
   for(const c of suffix){
    const baseTotal=origin.total??0,baseCommands=origin.commands??0,turn=origin.time;
    const prefix=baseline.path.slice(0,start+1);
    const hold=z.samples.map((p,i)=>{const prev=i?z.samples[i-1]:origin;return {...p,mode:'HDG',hdg:heading,actualHdg:heading,total:baseTotal+p.nm,vmg:p.bsp*Math.cos(diff(heading,sailingBearing(prev,targetPosition(prev,g)))*R),leg,finished:false,gateCrossed:false,buoy:false,commands:baseCommands+1,lastTurn:turn};});
    const tail=c.result.path.slice(1).map(p=>({...p,leg:p.leg+leg,total:baseTotal+z.nm+p.total,commands:baseCommands+1+(p.commands??0)}));
    const result={...c.result,path:[...prefix,...hold,...tail],partial:false,completedLegs:opts.targets.length,remaining:0,strategic:{leg,heading,hours,turnTime:z.time,returnHeading:c.headings[0]}};
    if(!makeRouteReference(result,opts.targets))continue;
    const item={id:'strategic-'+leg+'-'+heading+'-'+hours+'-'+c.id,leg,heading,hours,side:Math.sign(((heading-anchor+540)%360)-180),result};
    local.push(item);accepted++;
   }
   if(local.length>48){const keep=shortlist(local,24);local.splice(0,local.length,...keep);}
  };
  // Symmetric coarse search; includes delayed return to the original axis.
  // Never assume that closer to the target or increased local wind is better.
  for(const hours of durations)for(const d of [-24,24,-16,16,-12,12,-8,8,-4,4])await attempt(anchor+d,hours);
  // Refine the time and heading around the best current-forecast alternatives,
  // and at least one seed on each side. Bound the total number of refinements.
  const sorted=local.slice().sort((a,b)=>eta(a)-eta(b));
  const seeds=[sorted[0],sorted.find(c=>c.side===-1),sorted.find(c=>c.side===1)].filter(Boolean);
  for(const s of seeds){
   for(const dt of [-1,1])await attempt(s.heading,s.hours+dt);
   for(const dh of [-2,2])await attempt(s.heading+dh,s.hours);
   for(const dh of [-1,1])for(const dt of [-1,1])await attempt(s.heading+dh,s.hours+dt);
  }
  pool=shortlist([...pool,...local],24);
 }
 const verified=[];
 for(const c of shortlist(pool,LIMIT)){
  if(opts.cancel?.())return empty('Zaustavljeno.',{tested,legs:chosen.length});
  const ref=makeRouteReference(c.result,opts.targets);
  const check=await replayPreviousRoute(ref,opts);
  if(!check.ok||check.gateTimes?.length!==opts.targets.length||Math.abs(check.eta-eta(c))>60000)continue;
  verified.push(c);
 }
 onProgress({tested,leg:chosen.at(-1).leg,accepted,verified:verified.length});
 return {candidates:verified.sort((a,b)=>eta(a)-eta(b)),tested,legs:chosen.length,accepted,budgetReached:expired()};
}
export function fastestStrategic(baseline,scan){
 const best=scan?.candidates?.[0]?.result;
 if(!best||best.partial||best.path.at(-1).time>=baseline.path.at(-1).time-1000)return baseline;
 return {...best,strategic:{...best.strategic,tested:scan.tested,legs:scan.legs,savedMs:baseline.path.at(-1).time-best.path.at(-1).time}};
}

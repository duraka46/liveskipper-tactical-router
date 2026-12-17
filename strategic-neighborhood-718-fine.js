// Bounded second-stage local optimization. Keep the original Endurance/Race
// solution and replay all challengers under identical conditions.
import {integrateCommand,norm,distance,diff,R,sailingBearing,targetPosition} from './core-7165.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
import {makeRouteReference} from './route-compare-7168.js';
const H=3600000,MIN=60000,MAX_TRIALS=12,MAX_CHOICES=24,MAX_SCAN_MS=8000;
const eta=c=>c.result.path.at(-1).time;
const gate=c=>c.result.path.find(p=>p.finished)?.time??Infinity;
const key=c=>[c.heading,c.hours,...c.result.path.filter(p=>p.finished).map(p=>p.lat.toFixed(5)+','+p.lon.toFixed(5))].join('|');
export async function refineStrategicNeighborhood(seed,opts,{onProgress=()=>{},gateWeight=.5,experimentalFine=false}={}){
 const empty={tested:0,candidates:[]},s=seed?.strategic;
 // Restrict to a verified multi-hour first leg; no change to Sprint/Race,
 // locked TWA, short/partial routes or later-leg command plans.
 if(!s||s.leg!==0||!Number.isFinite(s.heading)||!Number.isFinite(s.hours)||s.hours<2||opts.steeringMode==='twa'||opts.targets.length<2||!makeRouteReference(seed,opts.targets)||distance(seed.path[0],opts.start)>.00001||Math.abs(seed.path[0].time-opts.departure)>1||opts.cancel?.())return empty;
 const start={...opts.start,time:opts.departure,total:0},firstGate=seed.path.find(p=>p.finished),maxHold=Math.min(48,(firstGate.time-opts.departure)/H*.8);
 // Include coupled heading/turn timing, not just changing one dimension.
 const offsets=[[0,-1],[0,1],[-1,0],[1,0],[-2,-1],[2,1],[-2,1],[2,-1],[-3,-2],[3,2],[-2,0],[2,0]];
 let tested=0,pool=[];const started=performance.now(),expired=()=>performance.now()-started>=MAX_SCAN_MS;
 for(const [dh,dt] of offsets.slice(0,MAX_TRIALS)){
  if(opts.cancel?.())return {tested,candidates:[]};
  if(expired())break;
  const heading=norm(s.heading+dh),hours=s.hours+dt;
  if(hours<1||hours>maxHold)continue;
  tested++;
  const z=integrateCommand(start,{mode:'HDG',h:heading},hours*60,opts.wind,opts.boat,opts.land,opts.targets[0],true);
  if(!z?.samples?.length||z.finish||z.time>=opts.maxTime)continue;
  const tails=await generateEnduranceDirect({...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,cancel:()=>opts.cancel?.()||expired()},{width:24,limit:4,maxEvaluations:3000});
  for(const c of tails){
   const path=[start,...z.samples.map((p,i)=>({...p,vmg:p.bsp*Math.cos(diff(heading,sailingBearing(i?z.samples[i-1]:start,targetPosition(i?z.samples[i-1]:start,opts.targets[0])))*R),mode:'HDG',hdg:heading,actualHdg:heading,total:p.nm,leg:0,finished:false,gateCrossed:false,buoy:false,commands:1,lastTurn:start.time})),...c.result.path.slice(1).map(p=>({...p,total:z.nm+p.total,commands:1+(p.commands??0)}))];
   const result={...c.result,path,strategic:{leg:0,heading,hours,turnTime:z.time,returnHeading:c.headings[0]}};
   if(!makeRouteReference(result,opts.targets))continue;
   pool.push({id:'neighborhood-'+heading+'-'+hours+'-'+c.id,heading,hours,result});
  }
  onProgress({phase:'neighborhood',tested,total:MAX_TRIALS});
 }
 // Preserve a varied pool: fast gate, fast finish, and balanced whole route.
 // The final decision is still based on multi-forecast replay, not this shortlist.
 const selected=[],seen=new Set(),add=c=>{if(c&&selected.length<MAX_CHOICES&&!seen.has(key(c))){seen.add(key(c));selected.push(c);}};
 const byBalance=[...pool].sort((a,b)=>(eta(a)-eta(b))+gateWeight*(gate(a)-gate(b))),byETA=[...pool].sort((a,b)=>eta(a)-eta(b)),byGate=[...pool].sort((a,b)=>gate(a)-gate(b));
 byBalance.slice(0,8).forEach(add);byETA.slice(0,4).forEach(add);byGate.slice(0,4).forEach(add);
 const prefixes=new Set();for(const c of byBalance){const k=c.heading+':'+c.hours;if(prefixes.has(k))continue;prefixes.add(k);add(c);}
 for(const c of byBalance)add(c);
 if(!experimentalFine||opts.cancel?.()||expired()||!selected.length)return {tested,candidates:opts.cancel?.()?[]:selected};
 // Fine pass is separate: never evict a coarse candidate, and share the deadline.
 const anchor=byBalance[0], fine=[];let fineTested=0;
 for(const [dh,dt] of [[0,-5],[0,5],[0,-1],[0,1],[-1,0],[1,0]]){
  if(opts.cancel?.()||expired())break;
  const heading=norm(anchor.heading+dh),hours=anchor.hours+dt/60;
  if(hours<1||hours>maxHold)continue;
  fineTested++;
  const z=integrateCommand(start,{mode:'HDG',h:heading},hours*60,opts.wind,opts.boat,opts.land,opts.targets[0],true);
  if(!z?.samples?.length||z.finish||z.time>=opts.maxTime)continue;
  const tails=await generateEnduranceDirect({...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,cancel:()=>opts.cancel?.()||expired()},{width:24,limit:4,maxEvaluations:3000});
  for(const c of tails){
   const path=[start,...z.samples.map((p,i)=>({...p,vmg:p.bsp*Math.cos(diff(heading,sailingBearing(i?z.samples[i-1]:start,targetPosition(i?z.samples[i-1]:start,opts.targets[0])))*R),mode:'HDG',hdg:heading,actualHdg:heading,total:p.nm,leg:0,finished:false,gateCrossed:false,buoy:false,commands:1,lastTurn:start.time})),...c.result.path.slice(1).map(p=>({...p,total:z.nm+p.total,commands:1+(p.commands??0)}))];
   const result={...c.result,path,strategic:{leg:0,heading,hours,turnTime:z.time,returnHeading:c.headings[0]}};
   if(makeRouteReference(result,opts.targets))fine.push({id:'fine-'+heading+'-'+hours+'-'+c.id,heading,hours,result});
  }
 }
 const extras=[];for(const c of fine.sort((a,b)=>(eta(a)-eta(b))+gateWeight*(gate(a)-gate(b)))){if(extras.length>=6)break;if(!seen.has(key(c))){seen.add(key(c));extras.push(c);}}
 return {tested,candidates:opts.cancel?.()?[]:[...selected,...extras],fineTested};
}

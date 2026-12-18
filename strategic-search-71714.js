// More complete but bounded tactical search for long races. Keep primary
// isochrones unchanged. Short races retain the existing strategy engine.
// Only use executable commands and fully replayed current-forecast routes.
import {route,integrateCommand,gatePoint,sailingBearing,targetPosition,distance,norm,diff,R} from './core-71714.js';
import {generateEnduranceDirect} from './endurance-candidates-7176.js';
import {searchStrategicRoutes as standardSearch,fastestStrategic} from './strategic-standard-71714.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
import {commandCount,rapidChanges} from './stability-716.js';
export {fastestStrategic};
const H=3600000,MIN=60000,eta=c=>c.result.path.at(-1).time;
const next=c=>c.result.path.find(p=>p.finished)?.time??Infinity;
const center=g=>g.type==='gate'?gatePoint(g,.5):g;
const key=c=>[c.leg,c.heading,c.hours,c.result.path.filter(p=>p.finished).map(p=>p.lat.toFixed(5)+','+p.lon.toFixed(5)).join(';'),Math.round(eta(c)/1000)].join('|');
function shortlist(rows,limit=12){
 const unique=[...new Map(rows.map(c=>[key(c),c])).values()],out=[],seen=new Set(),groups=new Set();
 const byEta=unique.slice().sort((a,b)=>eta(a)-eta(b)),byGate=unique.slice().sort((a,b)=>next(a)-next(b));
 const add=c=>{if(c&&out.length<limit&&!seen.has(key(c))){out.push(c);seen.add(key(c));}};
 byEta.slice(0,4).forEach(add);byGate.slice(0,2).forEach(add);
 for(const c of byEta){const k=c.leg+':'+c.side;if(groups.has(k))continue;groups.add(k);add(c);}
 byEta.forEach(add);return out;
}
function legsOf(result,opts){
 const path=result.path,marks=path.map((p,i)=>p.finished?i:-1).filter(i=>i>0);let start=0;
 return marks.map((end,leg)=>{const a=path[start],b=path[end],v={leg,start,end,hours:(b.time-a.time)/H,nm:distance(a,center(opts.targets[leg]))};start=end;return v;}).filter(s=>s.hours>=10&&s.nm>=65);
}
async function validated(c,opts){
 const ref=makeRouteReference(c.result,opts.targets);if(!ref)return false;
 const check=await replayPreviousRoute(ref,opts);
 return check.ok&&check.gateTimes?.length===opts.targets.length&&Math.abs(check.eta-eta(c))<=60000;
}
function joinCandidate(baseline,opts,info,heading,hours,z,c,side){
 const {leg,start}=info,g=opts.targets[leg],origin=baseline.path[start],baseTotal=origin.total??0,baseCommands=origin.commands??0,turn=origin.time;
 const prefix=baseline.path.slice(0,start+1);
 const hold=z.samples.map((p,i)=>{const prev=i?z.samples[i-1]:origin;return {...p,mode:'HDG',hdg:heading,actualHdg:heading,total:baseTotal+p.nm,vmg:p.bsp*Math.cos(diff(heading,sailingBearing(prev,targetPosition(prev,g)))*R),leg,finished:false,gateCrossed:false,buoy:false,commands:baseCommands+1,lastTurn:turn};});
 const tail=c.result.path.slice(1).map(p=>({...p,leg:p.leg+leg,total:baseTotal+z.nm+p.total,commands:baseCommands+1+(p.commands??0)}));
 const result={...c.result,path:[...prefix,...hold,...tail],partial:false,completedLegs:opts.targets.length,remaining:0,strategic:{leg,heading,hours,turnTime:z.time,returnHeading:c.headings[0]}};
 return {id:'strategic-'+leg+'-'+heading+'-'+hours+'-'+c.id,leg,heading,hours,side,result};
}
export async function searchStrategicRoutes(baseline,opts,{onProgress=()=>{},budgetMs=Infinity}={}){
 const empty=reason=>({candidates:[],directCandidates:null,tested:0,legs:0,reason});
 if(opts.steeringMode==='twa'||baseline?.partial||!makeRouteReference(baseline,opts.targets))return empty('Nema dovršene rute za stratešku provjeru.');
 const legs=legsOf(baseline,opts);
 const many=opts.targets.length>=4, ocean=baseline.path.at(-1).time-opts.departure>=48*H;
 // Ordinary shorter few-gate races retain their existing strategic search.
 if(!many&&!ocean)return standardSearch(baseline,opts,{onProgress});
 // Long few-gate (ocean) races additionally retain all the existing search
 // choices. Widen the long-range scan only after that search, so today's
 // fastest verified route is never lost due to a narrower experimental beam.
 const retainStandard=!many||(opts.targets.length===4&&baseline.path.at(-1).time-opts.departure<72*H);
 const standard=retainStandard?await standardSearch(baseline,opts,{onProgress,budgetMs:Infinity}):null;
 if(opts.cancel?.())return empty('Zaustavljeno.');
 // Extra solver work is bounded separately from the principal route.
 // Search all selected legs coarsely, then allocate wider continuation beams
 // to promising distinct sides. Never abort a verified completed candidate.
 const deadline=performance.now()+Math.max(1,budgetMs);
 const expired=()=>performance.now()>=deadline;
 const cancel=()=>opts.cancel?.()||expired();
 const chosen=legs.length?[legs[0],...legs.slice(1).sort((a,b)=>b.hours-a.hours).slice(0,2)]:[];
 let tested=standard?.tested??0,pool=[],accepted=standard?.accepted??0,directCandidates=null;
 const direct=await generateEnduranceDirect({...opts,cancel},{onProgress:p=>onProgress({tested,leg:p.leg,accepted,phase:'direct'})});
 if(!cancel()){directCandidates=direct;for(const c of direct)if(await validated(c,opts)){pool.push({...c,leg:0,side:0,heading:c.headings[0],hours:0});accepted++;}}
 const seedsByLeg=[],probes=[];
 for(const info of chosen){
  if(cancel())break;
  const {leg,start,hours:legHours}=info,g=opts.targets[leg],origin=baseline.path[start],anchor=Math.round(sailingBearing(origin,center(g))),maxHold=Math.min(48,Math.floor(legHours*.75));
  const local=[],attempted=new Set();
  const attempt=async(heading,hours,width)=>{
   heading=norm(Math.round(heading));hours=Math.round(hours*2)/2;
   if(cancel()||hours<1||hours>maxHold)return;
   const fingerprint=heading+'|'+hours+'|'+width;if(attempted.has(fingerprint))return;attempted.add(fingerprint);tested++;
   onProgress({tested,leg,accepted,phase:width===4?'coarse':'refine'});
   const z=integrateCommand(origin,{mode:'HDG',h:heading},hours*60,opts.wind,opts.boat,opts.land,g,true);
   if(!z?.samples?.length||z.finish||z.time>=opts.maxTime||cancel())return;
   if(width===4){
    const w=opts.wind(z.lat,z.lon,z.time);
    if(w)probes.push({info,heading,hours,z,side:Math.sign(((heading-anchor+540)%360)-180),score:z.time+distance(z,targetPosition(z,g))/Math.max(2,.6*opts.boat.max)*H,leg});
   }
   const su=await generateEnduranceDirect({...opts,start:{lat:z.lat,lon:z.lon},departure:z.time,targets:opts.targets.slice(leg),cancel},{width,limit:2,maxEvaluations:width===4?1200:2200});
   for(const c of su){
    const item=joinCandidate(baseline,opts,info,heading,hours,z,c,Math.sign(((heading-anchor+540)%360)-180));
    if(makeRouteReference(item.result,opts.targets)){local.push(item);accepted++;}
   }
   pool=shortlist([...pool,...local],36);
  };
  // Broad headings and hold durations on both sides. Retain the possibility
  // of a deliberate longer detour; actual ETA, not instantaneous VMG, ranks.
  const durations=[...new Set((ocean?[.17,.38,.65]:[.2,.45]).map(f=>Math.max(1,Math.min(maxHold,Math.round(legHours*f)))))];
  for(const hours of durations)for(const d of (ocean?[-42,42,-30,30,-12,12]:[-28,28,-14,14,-7,7]))await attempt(anchor+d,hours,4);
  seedsByLeg.push({attempt,local,width:10,maxHold});
  // Start after the initial coastal approach, instead of assuming every
  // long leg can be sailed directly from the previous mark.
  const at=baseline.path.findIndex((p,i)=>i>start&&i<info.end&&p.time>=origin.time+Math.min(3,legHours*.22)*H);
  if(at>start&&!cancel()){
   const q=baseline.path[at],a=Math.round(sailingBearing(q,center(g))),hold=Math.min(6,Math.max(1,Math.round((baseline.path[info.end].time-q.time)/H*.18)));
   for(const off of [-20,20]){
    if(cancel())break;tested++;
    const z=integrateCommand(q,{mode:'HDG',h:norm(a+off)},hold*60,opts.wind,opts.boat,opts.land,g,true);
    if(z?.samples?.length&&!z.finish&&z.time<opts.maxTime)probes.push({info:{...info,start:at},heading:norm(a+off),hours:hold,z,side:Math.sign(off),leg,score:z.time+distance(z,targetPosition(z,g))/Math.max(2,.6*opts.boat.max)*H});
   }
  }
 }
 // Widen the suffix beam only for good, geometrically distinct coarse seeds.
 for(const {attempt,local,width,maxHold} of seedsByLeg){
  if(cancel())break;const sorted=local.slice().sort((a,b)=>eta(a)-eta(b));
  const best=[sorted[0],sorted.find(c=>c.side===-1),sorted.find(c=>c.side===1)].filter(Boolean);
  for(const s of [...new Set(best)]){await attempt(s.heading,s.hours,width);await attempt(s.heading-2,Math.max(1,s.hours-1),width);await attempt(s.heading+2,Math.min(maxHold,s.hours+1),width);}
 }
 if(opts.cancel?.())return empty('Zaustavljeno.');
 // Re-optimize a few promising continuations with actual isochrones. This
 // handles several tactical bends / coastal obstacles that a direct suffix
 // cannot handle. No synthetic waypoint, no altered forecast or physics.
 const candidatesBefore=[...(standard?.candidates??[]),...pool].sort((a,b)=>eta(a)-eta(b));
 const prefixOptions=[],serial=new Set();
 const offer=(prefix,leg,side,id)=>{
  const p=prefix.at(-1);if(!p||p.finished)return;
  const k=[leg,Math.round(p.time/MIN),p.lat.toFixed(3),p.lon.toFixed(3)].join('|');
  if(serial.has(k))return;serial.add(k);prefixOptions.push({prefix,leg,side,id});
 };
 const top=candidatesBefore.filter(c=>Number.isFinite(c.result.strategic?.turnTime));
 for(const c of [top[0],top.find(c=>c.side===-1),top.find(c=>c.side===1)].filter(Boolean)){
  const turn=c.result.strategic.turnTime,ix=c.result.path.findIndex(p=>Math.abs(p.time-turn)<1);
  if(ix>0)offer(c.result.path.slice(0,ix+1),c.leg,c.side,c.id);
 }
 const scoreProbes=probes.slice().sort((a,b)=>a.score-b.score);
 // Reserve the first slot for an actual sailed prefix on a different side.
 for(const v of [scoreProbes[0],scoreProbes.find(p=>p.side===-1),scoreProbes.find(p=>p.side===1)].filter(Boolean)){
  const g=opts.targets[v.leg],origin=baseline.path[v.info.start],n=origin.total??0;
  const hold=v.z.samples.map((p,i)=>{const prev=i?v.z.samples[i-1]:origin;return {...p,mode:'HDG',hdg:v.heading,actualHdg:v.heading,total:n+p.nm,vmg:p.bsp*Math.cos(diff(v.heading,sailingBearing(prev,targetPosition(prev,g)))*R),leg:v.leg,finished:false,gateCrossed:false,buoy:false,commands:(origin.commands??0)+1,lastTurn:origin.time};});
  offer([...baseline.path.slice(0,v.info.start+1),...hold],v.leg,v.side,'probe-'+v.leg+'-'+v.heading+'-'+v.hours);
 }
 let hybrids=0,hybridAccepted=0;
 const bestTime=Math.min(baseline.path.at(-1).time,...candidatesBefore.map(eta));
 const maxCmd=commandCount(baseline.path),maxRapid=rapidChanges(baseline.path);
 // Try two top full-route seeds plus two diverse alternative prefixes. The
 // optional continuation still obeys the deadline and retains all old choices.
 const chosenPrefixes=prefixOptions.slice(0,4);
 for(const p of chosenPrefixes){
  if(cancel())break;hybrids++;tested++;
  const from=p.prefix.at(-1),start={lat:from.lat,lon:from.lon,hdg:from.hdg,mode:from.mode,actualHdg:from.actualHdg,signed:from.signed,lastTurn:from.lastTurn};
  onProgress({tested,leg:p.leg,accepted,phase:'isochrone'});
  try{
   const suffix=await route({...opts,start,departure:from.time,targets:opts.targets.slice(p.leg),maxTime:Math.min(opts.maxTime,bestTime),quality:'fast',step:30,smart:true,race:false,refine:false,variant:0,cancel,onProgress:()=>{}});
   if(!suffix||suffix.partial||!suffix.path?.length)continue;
   const total=from.total??0,tail=suffix.path.slice(1).map(q=>({...q,leg:q.leg+p.leg,total:total+q.total}));
   const result={...suffix,path:[...p.prefix,...tail],iso:[],partial:false,completedLegs:opts.targets.length,remaining:0,horizon:opts.maxTime,strategic:{leg:p.leg,heading:from.hdg,turnTime:from.time,hybrid:true}};
   const item={id:'strategic-hybrid-'+hybrids,leg:p.leg,side:p.side,heading:from.hdg,hours:0,result};
   if(eta(item)<bestTime-MIN&&commandCount(result.path)<=maxCmd&&rapidChanges(result.path)<=maxRapid&&await validated(item,opts)){pool.push(item);accepted++;hybridAccepted++;}
  }catch(e){if(opts.cancel?.())return empty('Zaustavljeno.');}
 }
 // Verification is deliberately outside soft deadline. Those are the only
 // alternatives that can become the delivered course plan.
 const verified=[];
 for(const c of shortlist(pool,12)){if(opts.cancel?.())return empty('Zaustavljeno.');if(await validated(c,opts))verified.push(c);}
 onProgress({tested,leg:chosen.at(-1)?.leg??0,accepted,verified:verified.length});
 const candidates=[...(standard?.candidates??[]),...verified].sort((a,b)=>eta(a)-eta(b));
 // Preserve the best and a geographically diverse subset for the robust
 // selector; ordinary old candidates are still available in the returned pool.
 return {candidates,directCandidates,legacyCandidates:standard?.candidates??null,legacyTested:standard?.tested??0,tested,legs:chosen.length,accepted,hybrids,hybridAccepted,budgeted:true,budgetReached:expired()||!!standard?.budgetReached};
}

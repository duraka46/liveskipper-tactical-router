// Independent maneuver topology discovery: leave the current corridor,
// then reconnect at a future command boundary or cross the actual gate.
// This is an extra search only, with the original full route as incumbent.
import {distance,sailingBearing,targetPosition,gatePoint,gateFraction,integrateCommand,diff,norm,lonNorm,bestVMG,speed,R,routeRisk} from './core-71750.js';
import {displayedGroups,repairExecutablePlan,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const eligible=(b,o)=>b?.commandAudit?.checked&&!b.partial&&!o.cancel?.()&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false;
function commandList(p,aim,o,baseline){
 const w=o.wind(p.lat,p.lon,p.time);if(!w)return [];
 const h=sailingBearing(p,aim),v=bestVMG(w.tws,o.boat),map=new Map();
 function add(h){if(!Number.isFinite(h))return;h=norm(Math.round(h));if(speed(w.tws,diff(h,w.twd),o.boat)>.05)map.set('H'+h,{mode:'HDG',h});}
 for(const off of [-30,-15,-7,0,7,15,30])add(h+off);
 for(const off of [-8,0,8])add(baseline+off);
 for(const side of [-1,1])for(const a of [v.up.a,v.down.a])add(w.twd+side*a);
 if(o.steeringMode==='auto'){
  for(const s of [-1,1])for(const a of [v.up.a,v.down.a]){
   const signed=lonNorm(Math.round(s*a)),h=norm(Math.round(w.twd-signed));map.set('T'+signed,{mode:'TWA',signed,h});
  }
 }
 return [...map.values()];
}
function simulate(p,c,minutes,o,goal,trace=false){return integrateCommand(p,c,minutes,o.wind,o.boat,o.land,goal,trace);}
function actualCommand(p,c,o){if(c.mode!=='TWA')return c;const w=o.wind(p.lat,p.lon,p.time);if(!w)return null;return {...c,h:norm(Math.round(w.twd-c.signed))};}
function append(path,a,c,z,leg,goal,finished=false){
 for(const [i,p] of z.samples.entries()){
  const done=finished&&i===z.samples.length-1,previous=i?z.samples[i-1]:a;
  path.push({...p,mode:c.mode,hdg:c.h,actualHdg:p.hdg,signed:c.signed,leg,total:(a.total??0)+p.nm,finished:done,gateCrossed:done&&goal.type==='gate',buoy:done&&!!goal.buoy,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(previous,targetPosition(previous,goal)))*R)});
 }
}
function recount(path){let last=null,count=0,turn=path[0].time;return path.map((p,i)=>{if(!i)return p;const k=commandKey(p);if(k!==last){last=k;count++;turn=path[i-1].time;}return {...p,commands:count,lastTurn:turn};});}
// All actual legs get a chance; on a long leg choose its first and its
// largest-turn windows. Shortlist on actual time to the same point, not
// raw wind strength, estimated speed or distance-to-finish.
export function rejoinWindows(base,o){
 if(!eligible(base,o))return [];
 const groups=displayedGroups(base.path),out=[];
 for(let leg=0;leg<o.targets.length;leg++){
  const gs=groups.filter(g=>g.leg===leg),goal=o.targets[leg];
  if(!gs.length)continue;
  const last=gs.at(-1);
  const anchors=[gs[0]];
  if(gs.length>3){
   const ranked=gs.slice(1,-1).map((g,i)=>({g,turn:diff(base.path[g.first].actualHdg??base.path[g.first].hdg,gs[i].end.actualHdg??gs[i].end.hdg)})).sort((a,b)=>b.turn-a.turn);
   const other=ranked.find(x=>x.g.start.time-gs[0].start.time>=3*H&&last.end.time-x.g.start.time>=2*H);if(other)anchors.push(other.g);
  }
  for(const a of anchors){
   const candidates=gs.filter(g=>!g.end.finished&&g.end.time-a.start.time>=1.5*H&&g.end.time-a.start.time<=12*H);
   const indices=[candidates[0],candidates.at(-1)].filter(Boolean);
   const ends=[...new Set(indices)].map(g=>({index:g.last,real:false}));
   // Remain a true gate; no artificial constraint on its crossing location.
   if(last.end.finished&&goal.type==='gate'&&last.end.time-a.start.time<=18*H)ends.push({index:last.last,real:true});
   if(ends.length)out.push({index:a.first-1,leg,ends,hdg:base.path[a.first].actualHdg??base.path[a.first].hdg});
  }
 }
 return out;
}
function intercept(p,end,real,goal,o){
 const mins=(end.time-p.time)/M;if(mins<=0)return [];
 const w=o.wind(p.lat,p.lon,p.time);if(!w)return [];
 if(!real){
  if(distance(p,end)>mins/60*o.boat.max*(o.boat.simulationSpeed??1)*(o.boat.speedFactor??1)+.01)return [];
  const c={mode:'HDG',h:sailingBearing(p,end)},z=simulate(p,c,mins,o,end);
  return z?.finish&&z.time<end.time-1000?[{c,z,minutes:mins,primary:true}]:[];
 }
 const heads=new Set(),frac=gateFraction(end,goal);
 for(const f of [frac,.15,.5,.85])for(const d of [-1,0,1])heads.add(norm(Math.round(sailingBearing(p,gatePoint(goal,f)))+d));
 let best=null;const zones=new Map();
 for(const h of heads){
  const c={mode:'HDG',h},z=simulate(p,c,mins,o,goal);
  if(!z?.finish||z.time>=end.time-1000)continue;
  const r={c,z,minutes:mins},key=Math.max(0,Math.min(3,Math.floor(gateFraction(z,goal)*4))),old=zones.get(key);
  if(!old||z.time<old.z.time)zones.set(key,r);
  if(!best||z.time<best.z.time)best=r;
 }
 if(!best)return [];
 return [{...best,primary:true},...[...zones.values()].filter(r=>r!==best)];
}
async function scan(base,o,w){
 const anchor=base.path[w.index],goal=o.targets[w.leg],hits=[],longest=(base.path[w.ends.at(-1).index].time-anchor.time)/M;
 const center=o.targets[w.leg].type==='gate'?gatePoint(goal,.5):goal;
 const firsts=commandList(anchor,center,o,w.hdg);
 const holds=[...new Set([.125,.25,.375,.5,.65].map(f=>Math.max(5,Math.round(longest*f/5)*5)))].filter(m=>m<longest);
 let probes=0;
 function offer(p,orders){
  for(const endSpec of w.ends){
   const end=base.path[endSpec.index],arr=intercept(p,end,endSpec.real,goal,o);probes++;
   for(const a of arr)hits.push({orders:[...orders,{c:a.c,minutes:a.minutes,intercept:true}],endSpec,save:end.time-a.z.time,position:pos(a.z),primary:a.primary});
  }
 }
 offer(anchor,[]);
 for(const c of firsts){
  for(const m of holds){
   if(o.cancel?.())return {hits:[],probes};
   const a=simulate(anchor,c,m,o,goal);if(!a||a.finish)continue;
   offer(a,[{c,minutes:m}]);
   // Preserve the best port/starboard VMG and both reaching headings after
   // the first departure. A third, direct intercept can reconnect later.
   const wind=o.wind(a.lat,a.lon,a.time);if(!wind)continue;
   const vm=bestVMG(wind.tws,o.boat),aim=sailingBearing(a,center),cs=new Map();
   for(const h of [aim-15,aim+15,wind.twd-vm.up.a,wind.twd+vm.up.a,wind.twd-vm.down.a,wind.twd+vm.down.a]){const k=norm(Math.round(h));if(diff(k,c.h)>8)cs.set(k,{mode:'HDG',h:k});}
   if(o.steeringMode==='auto')for(const s of [-1,1])for(const v of [vm.up.a,vm.down.a]){const signed=lonNorm(Math.round(s*v));cs.set('T'+signed,{mode:'TWA',signed,h:norm(Math.round(wind.twd-signed))});}
   for(const c2 of cs.values())for(const m2 of [longest*.15,longest*.30].map(x=>Math.max(5,Math.round(x/5)*5))){
    if(m+m2>=longest)continue;
    const b=simulate(a,c2,m2,o,goal);if(b&&!b.finish)offer(b,[{c,minutes:m},{c:c2,minutes:m2}]);
   }
  }
  await new Promise(r=>setTimeout(r,0));
 }
 return {hits,probes};
}
async function build(base,o,w,hit){
 const anchor=base.path[w.index],g=o.targets[w.leg],end=base.path[hit.endSpec.index],real=hit.endSpec.real;
 const head=base.path.slice(0,w.index+1);
 for(const order of hit.orders){
  const a=head.at(-1),c=actualCommand(a,order.c,o);if(!c)return null;
  const target=order.intercept?(real?g:end):g;
  const z=simulate(a,c,order.minutes,o,target,true);
  if(!z?.samples?.length||z.finish!==!!order.intercept)return null;
  append(head,a,c,z,w.leg,g,order.intercept&&real);
 }
 const cross=head.at(-1),shift=cross.time-end.time,nextLeg=w.leg+(real?1:0);
 if(hit.endSpec.index<base.path.length-1){
  const tailOpts={...o,start:pos(cross),departure:cross.time,targets:o.targets.slice(nextLeg),maxTime:Math.min(o.maxTime,eta(base))};
  const tailSeed={path:[{...pos(cross),time:cross.time,total:0},...base.path.slice(hit.endSpec.index+1).map(p=>({...p,leg:p.leg-nextLeg,time:p.time+shift,total:p.total-end.total}))],partial:false,completedLegs:tailOpts.targets.length,remaining:0,iso:[]};
  const tail=await repairExecutablePlan(tailSeed,tailOpts)??await repairExecutablePlan(tailSeed,tailOpts,{wide:true});if(!tail)return null;
  head.push(...tail.path.slice(1).map(p=>({...p,leg:p.leg+nextLeg,total:p.total+cross.total})));
 }
 const seed={path:recount(head),partial:false,completedLegs:o.targets.length,remaining:0,iso:[]};
 // Fractional direct intercept is only a discovery aid. The final commands
 // must all be whole degrees and physically checked against the real gates.
 let audit=await verifyFinal(seed,o);
 if(audit.checked)return {...seed,commandAudit:audit};
 const repaired=await repairExecutablePlan(seed,o)??await repairExecutablePlan(seed,o,{wide:true});
 if(!repaired)return null;
 audit=await verifyFinal(repaired,o);
 return audit.checked?{...repaired,commandAudit:audit}:null;
}
export async function challengeRejoins(base,o,{progress=()=>{}}={}){
 const windows=rejoinWindows(base,o);if(!windows.length)return base;
 const begun=Date.now(),report={baselineEta:eta(base),savedMs:0,windows:[],tested:0,verified:0};let winner=base;
 // Scan the prior route. A different early winner cannot erase candidates
 // from its later windows. All candidates compete on complete audited ETA.
 for(const w of windows){
  if(o.cancel?.())return base;
  const {hits,probes}=await scan(base,o,w);
  const row={leg:w.leg+1,index:w.index,probes,hits:hits.length,trials:[]};report.windows.push(row);
  const sorted=hits.sort((a,b)=>b.save-a.save),primary=sorted.filter(h=>h.primary);
  const shortlist=[];
  // Separate rejoin targets + distinct first orders. Expensive suffix replay
  // is done for promising routes, not every coarse screen.
  for(const end of w.ends){const a=primary.find(h=>h.endSpec===end);if(a)shortlist.push(a);}
  for(const a of primary){
   if(shortlist.length>=6)break;
   if(shortlist.some(b=>a.endSpec===b.endSpec&&Math.abs(a.save-b.save)<15000&&diff(a.orders[0].c.h,b.orders[0].c.h)<4))continue;
   shortlist.push(a);
  }
  const g=o.targets[w.leg];
  const real=sorted.filter(h=>h.endSpec.real);
  if(real.length){
   // The earliest crossing can make the next leg worse. Preserve an
   // alternate from other gate quarters as well as a near-baseline exit.
   const k=h=>Math.max(0,Math.min(3,Math.floor(gateFraction(h.position,g)*4)));
   const seen=new Set(shortlist.filter(h=>h.endSpec.real).map(k));
   for(const a of real){if(!seen.has(k(a))){seen.add(k(a));shortlist.push(a);}}
   const close=real.slice().sort((a,b)=>distance(a.position,base.path[a.endSpec.index])-distance(b.position,base.path[b.endSpec.index])||b.save-a.save)[0];
   if(close&&!shortlist.includes(close))shortlist.push(close);
  }
  for(const h of shortlist){
   if(o.cancel?.())return base;
   const trial={potentialMs:h.save,orders:h.orders.map(x=>[x.c.mode,x.c.h,x.c.signed,x.minutes]),rejoin:h.endSpec.index};row.trials.push(trial);report.tested++;
   progress({phase:'strategic-rejoin',tested:report.windows.length,total:windows.length});
   try{
    const r=await build(base,o,w,h);if(!r){trial.status='audit-failed';continue;}
    const gain=eta(base)-eta(r);trial.gainMs=gain;
    if(eta(r)>=eta(winner)){trial.status='not-faster';continue;}
    report.verified++;trial.status='adopted';winner={...base,...r,risk:routeRisk(r.path,o.wind,o.boat),gateAudit:r.commandAudit.gateAudit,commandAudit:{...r.commandAudit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:r.commandAudit.maxDriftNM,deltaMs:-gain}};
   }catch{trial.status='failed';}
  }
 }
 report.savedMs=eta(base)-eta(winner);report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 return {...winner,strategicRejoins:report};
}

// Successive improvements can expose a new optimal departure/turn. Stop
// after three supplemental passes or when a pass gains less than a minute.
// This does not change or truncate any incumbent search stage.
export async function challengeStrategicRejoins(base,o,config={}){
 if(!eligible(base,o))return base;
 const begun=Date.now(),passes=[];let winner=base;
 for(let i=0;i<3;i++){
  if(o.cancel?.())return base;
  const r=await challengeRejoins(winner,o,config),report=r.strategicRejoins;
  if(!report||report===winner.strategicRejoins)break;
  passes.push(report);
  const gain=eta(winner)-eta(r);
  if(gain>0)winner=r;
  if(gain<60000)break;
 }
 return {...winner,strategicRejoins:{status:winner===base?'retained':'adopted',baselineEta:eta(base),savedMs:eta(base)-eta(winner),elapsedMs:Date.now()-begun,passes}};
}

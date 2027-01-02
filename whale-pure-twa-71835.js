// Xmas Whale has its own strict signed-TWA solver. HDG history is only an
// angular/timing hint: no HDG is simulated, returned or eligible to win.
import {distance,integrateCommand,norm,diff,R,sailingBearing,targetPosition,routeRisk,move,lonNorm,speed} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {galapagosSide,northQuality,whaleCourseTargets} from './whale-north-gate-71813.js';
import {sideNM} from './gate-direction-71740.js';
import {archivedSeeds} from './stable-history-71761.js';
import {makeReplayCache} from './whale-replay-cache-71808.js';
import {searchLeg} from './whale-twa-search-71821.js';
import {polishNorthGateManeuvers} from './whale-gate-maneuvers-71816.js';
import {polishWhaleGate} from './whale-turn-polish-71821.js';
import {oceanCorridorProbes} from './whale-corridors-71815.js';
import {optimizeWhaleManeuvers,whaleManeuverBudget} from './whale-maneuver-schedule-71825.js';
import {oceanLeg,oceanProfile,tryDirectGate,exactArchivedRoute,challengeArchivedOcean} from './whale-ocean-71826.js';
import {firstGateClockSeed,practicalGatePlan,repeatGateRefinement} from './whale-gate-refinement-71827.js';
import {probeGalapagosEast} from './whale-galapagos-corridor-71834.js';
import {gateChallengerProfiles,challengerDeadline} from './whale-gate-challenger-71835.js';
import {releaseGatePlan} from './whale-release-seed-71835.js';
import {refineWhaleGateTail} from './whale-gate-tail-71831.js';
import {bestWhaleIncumbent,whaleHistoryLimit,liveWhaleSeeds} from './whale-incumbent-71829.js';
const M=60000,H=60*M,end=r=>r.path.at(-1),angle=s=>lonNorm(Math.round(s));
export const pureWhale=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true;
export const onlyTwa=r=>!!r?.path?.length&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180);
function append(path,z,c,g,leg,done=z.finish){const total=path.at(-1).total??0;for(const [i,p] of z.samples.entries()){const last=done&&i===z.samples.length-1,previous=path.at(-1);path.push({...p,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:p.hdg,leg,total:total+p.nm,finished:last,gateCrossed:last&&(g.type==='gate'||!!g.buoy),buoy:last&&!!g.buoy,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(previous,targetPosition(previous,g)))*R)});}}
function pack(path,o,partial=false,completedLegs=partial?0:o.targets.length){return {path,iso:[],partial,completedLegs,remaining:partial&&o.targets[completedLegs]?distance(path.at(-1),targetPosition(path.at(-1),o.targets[completedLegs])):0,horizon:o.maxTime,stopReason:partial?(o.maxTime-path.at(-1).time<1000?'horizon':'blocked'):undefined};}
function compact(pl){const out=[];for(const x of pl){if(!(x.m>1e-6)||!Number.isInteger(x.s)||Math.abs(x.s)>180)continue;const p=out.at(-1);if(p&&p.s===x.s)p.m+=x.m;else out.push({mode:'TWA',s:x.s,m:x.m});}return out;}
const signed=p=>angle(p.twd-p.hdg);
function fromPath(path,up=35,reach=110,nearest=false){return compact(displayedGroups(path).map(g=>{const p=path[g.first];let s=p.signed;if(g.mode!=='TWA'){const v=signed(p),a=Math.abs(v),peak=[35,110,150,180].reduce((x,y)=>Math.abs(a-x)<=Math.abs(a-y)?x:y);s=nearest||!Number.isFinite(v)?v:Math.sign(v)*(peak===35?up:peak===110?reach:peak);}return {s:angle(s),m:(g.end.time-g.start.time)/M};}));}
function cmd(p,s,w){return {mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s&&Number.isFinite(p.actualHdg)?p.actualHdg:norm(Math.round(w.twd-s))};}
function clearance(g){return g.type!=='gate'?0:Math.min(galapagosSide(g)?.35:.2,distance(g.a,g.b)*.08);}
// Point marks require an actual intercept within the existing 0.01 NM
// command-audit radius. Use an internal 0.016 NM line, not a snapped point.
function searchGoal(g,origin){if(g.type==='gate')return g;const h=sailingBearing(origin,g);return {type:'gate',a:move(g,h-90,.008),b:move(g,h+90,.008)};}
function validGate(path,g){if(g.type!=='gate')return distance(path.at(-1),g)<=.01;const p=path.at(-1);if(Math.min(distance(p,g.a),distance(p,g.b))<clearance(g)-1e-7)return false;if(galapagosSide(g)){const q=northQuality({path,partial:false},g);return q.normal;}return true;}
const profiles=[{id:'locked-direct-24',step:24,bin:.18,keep:3,cap:240,vmg:true,vmgWeight:.04,rotated:true,rotate:15,extra:true,noTree150:true},{id:'locked-ocean-30',step:30,bin:.16,keep:4,cap:260,vmg:true,vmgWeight:.04,rotated:true,rotate:-8,extra:true}];
function better(a,b){return !b||end(a).time<end(b).time-.01||Math.abs(end(a).time-end(b).time)<=.01&&displayedGroups(a.path).length<displayedGroups(b.path).length;}
export async function solvePureWhaleRoute(options,{history=[],seeds=[],progress=()=>{},search=searchLeg,earlyCorridors=true,branchOnly=false,solveOpeningTail=null}={}){
 if(!pureWhale(options))throw Error('Poseban TWA izračun vrijedi samo za Xmas Whale.');
 const o={...options,steeringMode:'twa',targets:whaleCourseTargets(options.targets,options.boat)},started=Date.now(),report={status:'verified',tested:0,trials:[],legs:[]};
 if(!o.wind||o.avoid&&!o.land||!o.targets.length)throw Error('Kitovi: nedostaju podaci za TWA izračun.');
 const cancelled=()=>o.cancel?.();const pause=async()=>{if(cancelled())throw Error('Izračun zaustavljen.');await new Promise(r=>setTimeout(r,0));};
 let path=[{...o.start,time:o.departure,total:0}],completed=0;
 // A mixed historical path may supply only a sequence of signed-angle
 // suggestions, never an incumbent ETA or a displayed route.
 const sources=seeds.filter(r=>r?.path?.length&&distance(r.path[0],o.start)<.00001&&Math.abs(r.path[0].time-o.departure)<1);
 if(!branchOnly){
  for(const src of [...seeds,...history.slice(0,whaleHistoryLimit).filter(r=>r?.boat===o.boat.name)]){sources.push(...liveWhaleSeeds(src,o));if(o.targets.length>1)sources.push(...liveWhaleSeeds(src,{...o,targets:o.targets.slice(0,1)}));}
 }
 // Scope changes used to discard full-course plans when the first mark
 // was selected alone. Reanchor only a physically matching first gate.
 if(!branchOnly&&o.targets[0]?.type==='gate'){
  const clockSources=[...seeds,...history.slice(0,whaleHistoryLimit).filter(r=>r?.boat===o.boat.name)];
  const keys=new Set(sources.map(r=>fromPath(r.path.slice(0,r.path.findIndex((p,i)=>i>0&&p.finished)+1)).map(x=>x.s+':'+x.m).join('|')));
  for(const src of clockSources){
   const r=firstGateClockSeed(src,o);if(!r)continue;
   const key=fromPath(r.path).map(x=>x.s+':'+x.m).join('|');
   if(!keys.has(key)){keys.add(key);sources.push(r);}
  }
 }
 for(const row of history.slice(0,whaleHistoryLimit)){for(const {seed} of archivedSeeds(row,{...o,steeringMode:'auto'}))sources.push(seed);}
 // First-gate-only archived records remain useful for a full-course request.
 if(o.targets.length>1)for(const row of history.slice(0,whaleHistoryLimit))for(const {seed} of archivedSeeds(row,{...o,targets:o.targets.slice(0,1),steeringMode:'auto'}))sources.push(seed);
 // The exact saved route is eligible only after replay against today's wind.
 const protectedPlan=branchOnly?null:await bestWhaleIncumbent(sources,o);
 const archived=protectedPlan?.route??(branchOnly?null:await exactArchivedRoute(sources.filter(r=>r.partial),o));
 if(protectedPlan)report.incumbent=protectedPlan.report;
 let archivedChallenger=null;
 for(let leg=0;leg<o.targets.length;leg++){
  if(cancelled())throw Error('Izračun zaustavljen.');
  const original=o.targets[leg],origin=path.at(-1),g=searchGoal(original,origin),isNorth=!!galapagosSide(original),margin=clearance(original),cap=o.maxTime;
  if(origin.time>=cap-1)break;
  const longOcean=oceanLeg(origin,original);
  const local={...o,start:{lat:origin.lat,lon:origin.lon},departure:origin.time,targets:[original],markSettings:o.markSettings?[o.markSettings[leg]]:undefined};
  let winner=leg===0&&o.targets.length===1&&archived&&!archived.partial?archived:null,partial=null,historyRepairs=0,coastRejoins=0;
  const cache=makeReplayCache(origin,32000),seen=new Set();
  const row={leg:leg+1,seeds:0,searches:0,tested:0},warm=[];report.legs.push(row);
  function simulate(pl,deadline,trace=false,finishLast=true){
   pl=compact(pl);if(!pl.length)return null;
   let p=origin,out=trace?[origin]:null,node=null,total=origin.total??0,i=0;
   if(!trace){const s=cache.resume(pl);({i,p,node,total}=s);}
   for(;i<pl.length;i++){
    const a=pl[i],last=i===pl.length-1,w=o.wind(p.lat,p.lon,p.time),m=last&&finishLast?(deadline-p.time)/M:Math.min(a.m,(deadline-p.time)/M);
    if(!w||m<=1e-8)return null;const c=cmd(p,a.s,w),z=integrateCommand(p,c,m,o.wind,o.boat,o.land,g,trace);if(!z?.last)return null;
    if(trace)append(out,z,c,original,leg);
    total+=z.nm;p={...z,mode:'TWA',signed:a.s,hdg:c.h,actualHdg:z.last.hdg,total};
    if(z.finish)return {p,path:out,plan:pl.slice(0,i+1),finish:true};
    if(!trace&&!last&&m>=a.m-1e-8)node=cache.remember(node,a,p,total);
   }
   return {p,path:out,plan:pl,finish:false};
  }
  async function consider(pl,id,deadline=cap){
   pl=compact(pl);const key=deadline+'|'+pl.map(c=>c.s+':'+c.m).join('|');if(!pl.length||seen.has(key))return false;seen.add(key);row.tested++;report.tested++;
   const z=simulate(pl,deadline,true);if(!z?.finish||!validGate(z.path,original))return false;
   const candidate=pack(z.path.map((x,i)=>i?{...x,leg:0}:x),local);
   // A previous gate's finish flag is an origin marker, not a second mark.
   candidate.path[0]={...candidate.path[0],finished:false,gateCrossed:false};
   if(!onlyTwa(candidate)||!better(candidate,winner))return false;
   const a=await verifyFinal(candidate,local);if(!a.checked)return false;
   winner={...candidate,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit};report.trials.push({id,leg:leg+1,eta:end(winner).time,groups:displayedGroups(winner.path).length});return true;
  }
  let optimizedEta=Infinity,deepEta=Infinity;
  const deepGate=()=>!branchOnly&&!longOcean&&original.type==='gate'&&(isNorth||o.whaleNextGate===true)&&winner&&(end(winner).time-origin.time)<=36*H;
  async function optimizeGateRepeated(stage){
   if(!deepGate())return;
   await repeatGateRefinement((i,budget)=>optimizeIncumbent(stage+'-'+i,budget,true),{cancel:cancelled});
   deepEta=end(winner).time;
  }
  async function directGate(){
   if(!winner||!isNorth||branchOnly||row.directGate)return;
   const deadline=Math.min(cap,end(winner).time+90*M),baseline=end(winner).time;
   row.directGate=await tryDirectGate({plan:fromPath(winner.path),cancel:cancelled,yieldWork:pause,
    progress:p=>progress({phase:'whale-direct-gate',leg,tested:p.tested,eta:end(winner).time}),
    offer:async pl=>{
     row.tested++;report.tested++;
     const z=simulate(pl,deadline,false);
     if(!z?.finish||z.p.time>=end(winner).time-1||Math.min(distance(z.p,original.a),distance(z.p,original.b))<margin)return false;
     return consider(pl,'locked-direct-gate',deadline);
    }});
   row.directGate.savedMs=baseline-end(winner).time;
  }
  // Optimize an exact audited seed before the old nearest-neighbor polish
  // can change its switch timings into a different local minimum. A later
  // search can still beat it; the incumbent is never replaced by a worse ETA.
  async function optimizeIncumbent(stage,budget,practical=false){
   if(!winner||branchOnly||original.type!=='gate')return;
   const baseline=end(winner).time,deadline=Math.min(cap,baseline+90*M);
   let bestPlan=fromPath(winner.path);
   const detail=await optimizeWhaleManeuvers({
    getPlan:()=>bestPlan,hours:(baseline-origin.time)/H,cancel:cancelled,yieldWork:pause,
    ...(budget==null?{}:{budget}),
    progress:p=>progress({phase:'whale-maneuver-optimize',leg,...p,tested:report.tested,eta:end(winner).time}),
    offer:async(pl,phase)=>{
     row.tested++;report.tested++;
     if(practical&&!practicalGatePlan(pl))return false;
     const z=simulate(pl,deadline,false);
     if(!z?.finish||z.p.time>=end(winner).time-1)return false;
     if(Math.min(distance(z.p,original.a),distance(z.p,original.b))<margin)return false;
     if(!await consider(pl,'locked-maneuver-'+stage+'-'+phase,deadline))return false;
     bestPlan=fromPath(winner.path);return true;
    }
   });
   optimizedEta=end(winner).time;
   const rec={...detail,stage,baselineEta:baseline,selectedEta:optimizedEta,savedMs:baseline-optimizedEta};
   const prev=row.maneuverOptimization;
   if(!prev)row.maneuverOptimization={...rec,stages:[rec]};
   else{
    const tally={};
    for(const k of ['tested','accepted','wide','local','fine','nonAdjacent','opening','passes','budget'])tally[k]=prev[k]+detail[k];
    row.maneuverOptimization={...prev,...tally,selectedEta:optimizedEta,savedMs:prev.baselineEta-optimizedEta,stages:[...prev.stages,rec]};
   }
   return detail;
  }
  // Release plan is optional and expires with the forecast. Never use its
  // ETA or stored geometry as a result. The ordinary solver independently
  // replays it from the real origin and checks land + the directed gate.
  if(!branchOnly&&leg===0){
   const released=releaseGatePlan(origin,original,local);
   if(released){
    const limit=Math.min(cap,origin.time+36*H);
    row.releaseSeed={adopted:await consider(released,'release-gate-replayed',limit),tested:1};
    // A few seconds of live-position rounding can move a narrow passage.
    // Retiming still uses the real start, weather, coast and gate.
    if(!row.releaseSeed.adopted){for(const i of [0,1,2,3].filter(i=>i<released.length-1))for(const dt of [-1,-.5,-.2,.2,.5,1]){
     const q=released.map(x=>({...x}));q[i].m+=dt;if(q[i].m<=0)continue;row.releaseSeed.tested++;
     if(await consider(q,'release-gate-retimed',limit))row.releaseSeed.adopted=true;
    }}
   }
  }
  // Convert all historical headings into pure polar-angle alternatives and
  // simulate the entire sequence. The actual wind and hull physics decide.
  const planKeys=new Set();
 const rankedSources=[...sources].sort((a,b)=>(a.originalEta??end(a).time)-(b.originalEta??end(b).time));
 for(const src of rankedSources.slice(0,30)){
   const first=src.path.findIndex((p,i)=>i>0&&p.leg===leg),last=src.path.findIndex((p,i)=>i>0&&p.leg===leg&&p.finished);
   if(first<1||last<first||distance(src.path[first-1],origin)>5||Math.abs(src.path[first-1].time-origin.time)>6*H)continue;
   const p=src.path.slice(first-1,last+1),seedKey=displayedGroups(p).map(g=>g.key+':'+Math.round(g.end.time)).join('|');if(planKeys.has(seedKey)||planKeys.size>=14)continue;planKeys.add(seedKey);const oldEta=p.at(-1).time,deadline=Math.min(cap,oldEta+4*H);if(deadline<origin.time)continue;
   const plans=onlyTwa({path:p})?[fromPath(p)]:[...([35,36,34,37].flatMap(a=>[110,109].map(b=>fromPath(p,a,b)))),fromPath(p,35,110,true)];
   for(const pl of plans){row.seeds++;const accepted=await consider(pl,'history-twa',deadline);
    // The finer island mask can reject an otherwise excellent old TWA
    // schedule. Preserve its physically sailed prefix and reopen only the
    // affected island approach; do not throw away many hours offshore.
    // Bounded to two local corridor searches per Galapagos leg.
    if(!accepted&&!branchOnly&&isNorth&&o.land?.galapagos&&onlyTwa({path:p})&&coastRejoins===0&&pl.length>=5&&(!winner||oldEta<end(winner).time+10*M)&&p.some((x,i)=>i>0&&o.land.regionalHit?.(p[i-1],x))){
     let fail=-1;
     for(let k=1;k<pl.length;k++){
      const v=simulate(pl.slice(0,k),deadline,false,false);
      if(!v){fail=k-1;break;}if(v.finish)break;
     }
     if(fail>=2){
      coastRejoins++;row.coastRejoin={blockedCommand:fail+1,trials:[]};
      for(const k of [...new Set([Math.max(1,fail-2),Math.max(1,fail-1)])]){
       if(cancelled())throw Error('Izračun zaustavljen.');
       const pre=pl.slice(0,k),v=simulate(pre,deadline,true,false);if(!v||v.finish)continue;
       const cutoff=winner?Math.min(deadline,end(winner).time):deadline;if(v.p.time>=cutoff)continue;
       const t={prefixCommands:k,start:v.p.time};row.coastRejoin.trials.push(t);row.searches++;
       const tail=await search(v.p,g,{...o,maxTime:cutoff,steeringMode:'twa'},leg,{id:'galapagos-coast-rejoin',step:8,bin:.055,keep:4,cap:210,vmg:true,vmgWeight:.04,rotated:true,rotate:0,extra:true,approachCorridor:60,minMargin:margin},progress);
       if(tail?.reached&&onlyTwa(tail)){t.nominalEta=end(tail).time;t.adopted=await consider(pre.concat(fromPath(tail.path)),'galapagos-coast-rejoin',cutoff);if(t.adopted)t.eta=end(winner).time;}
       await pause();
      }
     }
    }
    // A small live-position drift can invalidate a previously faster
    // intercept. Try bounded local timing repairs even when a slower
    // complete candidate has already been found.
    if(!branchOnly&&!longOcean&&original.type==='gate'&&onlyTwa({path:p})&&historyRepairs<3&&pl.length>=2&&(!winner||oldEta<end(winner).time+2*M)&&(!accepted||src.liveAnchor)){
     historyRepairs++;
     const indices=[...new Set([0,pl.length-2,1,pl.length-3,...Array.from({length:Math.min(8,pl.length-1)},(_,i)=>Math.round(i*(pl.length-2)/Math.max(1,Math.min(8,pl.length-1)-1)))])].filter(i=>i>=0&&i<pl.length-1);
     for(const i of indices)for(const dt of [-2,-1,-.5,-.25,-1/12,1/12,.25,.5,1,2]){
      if(cancelled())throw Error('Izračun zaustavljen.');
      const q=pl.map(x=>({...x}));q[i].m+=dt;if(q[i].m<=0)continue;
      row.tested++;report.tested++;
      const z=simulate(q,deadline,false);
      if(z?.finish&&(!winner||z.p.time<end(winner).time-.01))await consider(q,'history-live-repair',deadline);
      if(i+1<pl.length-1){const transfer=q.map(x=>({...x}));transfer[i+1].m-=dt;if(transfer[i+1].m>0){row.tested++;report.tested++;const v=simulate(transfer,deadline,false);if(v?.finish&&(!winner||v.p.time<end(winner).time-.01))await consider(transfer,'history-live-transfer',deadline);}}
      if(report.tested%32===0)await pause();
     }
    }
    if(winner&&!row.maneuverOptimization&&!branchOnly&&original.type==='gate'&&!longOcean){await directGate();if(deepGate())await optimizeGateRepeated('seed-deep');else await optimizeIncumbent('seed');}if(!winner&&pl.length>=4){
    const duration=pl.reduce((n,x)=>n+x.m,0),m=duration>600?360:Math.max(30,duration*.3);let i=pl.length-1,tail=pl[i].m;while(i>1&&tail<m){i--;tail+=pl[i].m;}const pre=pl.slice(0,i),z=simulate(pre,deadline,true,false);if(z&&!z.finish&&z.path?.length>1)warm.push({pre,z,eta:oldEta,dist:distance(z.p,targetPosition(z.p,g))});
   }}
   await pause();
  }
  if(!winner){
   // A changing forecast may invalidate the historical final approach. A
   // pure prefix is still a valid starting point for a new TWA-only tail.
   warm.sort((a,b)=>a.dist-b.dist||a.z.p.time-b.z.p.time);
   for(const v of warm.slice(0,2)){row.searches++;const deadline=Math.min(cap,v.eta+4*H);if(deadline<=v.z.p.time)continue;
    const tail=await search(v.z.p,g,{...o,maxTime:deadline,steeringMode:'twa'},leg,{...profiles[0],id:'locked-rejoin-tail',step:12,bin:.07,cap:160,approachCorridor:isNorth?60:0,minMargin:margin},progress);
    if(tail?.reached&&onlyTwa(tail))await consider(v.pre.concat(fromPath(tail.path)),'locked-rejoin-tail',deadline);await pause();
   }
  }
  // Wide offshore corridor before the actual Galápagos approach. The
  // internal probe is only a geometrical search aid; replay all its TWA
  // commands against the real gate. No fake marks or snapped position.
  if(isNorth&&!branchOnly){
   const probes=oceanCorridorProbes({...local,whaleNextGate:true});
   for(const probe of probes.slice(0,1)){
    const deadline=winner?Math.min(cap,end(winner).time):cap,profile={id:'locked-offshore',step:30,bin:.18,keep:3,cap:240,vmg:true,vmgWeight:.04,rotated:true,extra:true,rotate:0};row.searches++;
    const a=await search(origin,probe.goal,{...o,maxTime:deadline,steeringMode:'twa'},leg,profile,progress);
    if(a?.reached&&onlyTwa(a)){const pre=fromPath(a.path),v=simulate(pre,deadline,true,false);if(v?.finish)await consider(pre,'locked-offshore-direct',deadline);else if(v?.p.time<deadline){row.searches++;
      const b=await search(v.p,g,{...o,maxTime:deadline,steeringMode:'twa'},leg,{...profile,id:'locked-offshore-tail',step:12,bin:.09,cap:180,approachCorridor:60,minMargin:margin},progress);
      if(b?.reached&&onlyTwa(b))await consider(pre.concat(fromPath(b.path)),'locked-offshore-tail',Math.min(cap,b.path.at(-1).time+30*M));
    }}await pause();
   }
  }
  // Independent TWA search from the live start, even with archived plans.
  // Narrow the deadline only to a genuinely audited locked-TWA arrival.
  // Two independent wide cross-track bands replace the expensive short-leg
  // profiles on ocean passages. If a valid saved gate exit exists, use one
  // of these searches from that exact exit instead of discarding it.
  if(longOcean&&leg===o.targets.length-1&&archived&&!branchOnly){
   try{archivedChallenger=await challengeArchivedOcean(archived,o,search,progress);}
   catch(e){if(cancelled())throw e;report.archivedOcean={status:'unavailable',reason:String(e?.message??e)};}
   if(archivedChallenger)report.archivedOcean={eta:end(archivedChallenger).time,groups:displayedGroups(archivedChallenger.path).length};
  }
  const oceanProfiles=archivedChallenger?[oceanProfile(o.targets.length===1?0:-12)]:[oceanProfile(-12),oceanProfile(0)];
  for(const profile of (longOcean?oceanProfiles:branchOnly?[profiles[1]]:profiles)){
   if(cancelled())throw Error('Izračun zaustavljen.');row.searches++;
   const deadline=winner?Math.min(cap,end(winner).time+.01):cap;
   const z=await search(origin,g,{...o,maxTime:deadline,steeringMode:'twa'},leg,{...profile,approachCorridor:isNorth?60:0,minMargin:margin},progress);
   if(z?.path?.length>1&&onlyTwa(z)){
    const pl=fromPath(z.path);
    if(z.reached)await consider(pl,profile.id,Math.min(cap,z.path.at(-1).time+30*M));
    else if(!winner){const v=simulate(pl,Math.min(cap,z.path.at(-1).time),true,false);if(v?.path?.length>1&&(!partial||distance(v.p,targetPosition(v.p,g))<distance(partial.p,targetPosition(partial.p,g))))partial=v;}
   }
   await pause();
  }
  if(!branchOnly&&!longOcean&&isNorth){
   const corridor=await probeGalapagosEast(origin,original,local,{incumbent:winner,search,progress,cancel:cancelled,margin,
    offer:async(pl,id,deadline)=>await consider(pl,id,deadline)?end(winner).time:null});
   if(corridor.status!=='skipped'){row.islandCorridor=corridor;row.searches+=corridor.searches;}
  }
  // An incumbent is an upper bound only after its competitor has received
  // the same refinement. A raw corridor may arrive several minutes later,
  // then become substantially faster after whole-degree TWA time transfers.
  if(!branchOnly&&!longOcean){
   const profiles=gateChallengerProfiles(origin,original,local,winner);
   if(profiles.length){
    const before=winner?end(winner).time:null,limit=challengerDeadline(cap,before);
    const rec={baselineEta:before,trials:[],tested:0,selectedEta:before};row.fineGateChallengers=rec;
    for(const profile of profiles){
     if(cancelled())throw Error('Izračun zaustavljen.');
     const trial={id:profile.id,status:'searching'};rec.trials.push(trial);row.searches++;
     const emit=p=>progress({...p,phase:'whale-fine-gate',profile:profile.id,eta:winner?end(winner).time:undefined});
     emit({});
     try{
     const raw=await search(origin,g,{...o,maxTime:limit,steeringMode:'twa'},leg,{...profile,minMargin:margin},emit);
     if(!raw?.reached||!onlyTwa(raw)){trial.status='no-crossing';continue;}
     trial.rawEta=end(raw).time;rec.tested+=raw.tested??0;row.tested+=raw.tested??0;report.tested+=raw.tested??0;
     let branchPlan=fromPath(raw.path),z=simulate(branchPlan,limit,true);
     if(!z?.finish||!validGate(z.path,original)){trial.status='replay-failed';continue;}
     let branchEta=z.p.time;
     // Keep the new topology separately, even if its raw ETA loses.
     // The practical minimum here matches the existing deep gate stage.
     const optimize=await optimizeWhaleManeuvers({getPlan:()=>branchPlan,hours:(branchEta-origin.time)/H,cancel:cancelled,yieldWork:pause,budget:2800,progress:emit,
      offer:async q=>{
       row.tested++;report.tested++;
       if(!practicalGatePlan(q))return false;
       const v=simulate(q,limit,false);
       if(!v?.finish||v.p.time>=branchEta-1||Math.min(distance(v.p,original.a),distance(v.p,original.b))<margin)return false;
       const t=simulate(v.plan,limit,true);
       if(!t?.finish||!validGate(t.path,original))return false;
       branchEta=t.p.time;branchPlan=fromPath(t.path);return true;
      }});
     trial.refinement=optimize;trial.optimizedEta=branchEta;trial.adopted=await consider(branchPlan,profile.id,limit);
     trial.status=trial.adopted?'adopted':'not-faster';rec.selectedEta=winner?end(winner).time:null;
     }catch(error){if(cancelled())throw error;trial.status='unavailable';trial.reason=String(error?.message??error);}
     await pause();
    }
   }
  }
  // Re-optimize actual switch instants and angle, from first hold to last.
  // Fixed work/order and exact prefix reuse; no wall-clock cutoff.
  if(winner&&!longOcean){
   await directGate();
   let plan=fromPath(winner.path),best={eta:end(winner).time,plan},deadline=Math.min(cap,best.eta+90*M);
   function offer(p){p=compact(p);if(!p.length)return;row.tested++;report.tested++;const z=simulate(p,deadline,false);if(!z?.finish||z.p.time>best.eta+.01||z.p.time>=best.eta-.01&&z.plan.length>=best.plan.length)return;if(original.type==='gate'&&Math.min(distance(z.p,original.a),distance(z.p,original.b))<margin)return;const tr=simulate(z.plan,deadline,true);if(tr?.finish&&validGate(tr.path,original))best={eta:tr.p.time,plan:z.plan};}
   for(const dt of [30,15,5,2,.5,.1]){
    for(let i=0;i<best.plan.length;i++){
     if(cancelled())throw Error('Izračun zaustavljen.');const base=best.plan;
     for(const da of [-1,1]){const p=base.map(x=>({...x}));p[i].s=angle(p[i].s+da);offer(p);}
     if(i<base.length-1)for(const dm of [-dt,dt]){const p=base.map(x=>({...x}));p[i].m+=dm;if(p[i].m>0)offer(p);const q=base.map(x=>({...x}));q[i].m+=dm;q[i+1].m-=dm;if(q[i].m>0&&q[i+1].m>0)offer(q);}
     if(i<base.length-1&&base[i].m<dt*2){const p=base.map(x=>({...x}));p[i+1].m+=p[i].m;p.splice(i,1);offer(p);}
    }
    progress({phase:'whale-pure-polish',leg,tested:report.tested});await pause();
   }
   await consider(best.plan,'locked-turn-polish',deadline);
  }
  if(winner&&original.type==='gate'&&!longOcean){
   const q={...local,whaleNextGate:true,steeringMode:'twa'};
   // These established refiners receive an already pure plan and the TWA
   // flag; result eligibility is rechecked, including gate side and margin.
   if(isNorth){const a=await polishNorthGateManeuvers(winner,q,{progress});if(onlyTwa(a.route))await consider(fromPath(a.route.path),'locked-long-finish',Math.min(cap,end(winner).time+30*M));}
   const b=await polishWhaleGate(winner,q,{progress,minimumMarginNM:margin});if(onlyTwa(b))await consider(fromPath(b.path),'locked-turn-refinement',Math.min(cap,end(winner).time+30*M));
  }

  // Challenge the incumbent with independently routed opening TWA holds.
  // A coarse branch can look slower until its switch times are polished:
  // let that branch finish and refine BEFORE comparing its exact ETA.
  // No race coordinates, forecast IDs or previously calculated schedules
  // are embedded. Both manual and monitor use the same deterministic search.
  if(winner&&earlyCorridors&&!branchOnly&&!longOcean&&distance(origin,targetPosition(origin,original))>=300&&end(winner).time-origin.time>=4*H){
   const incumbent=winner,incPlan=fromPath(incumbent.path),first=incPlan[0],w0=o.wind(origin.lat,origin.lon,origin.time);
   if(first&&w0){
    const aim=sailingBearing(origin,targetPosition(origin,original));
    const candidates=[-35,35,-110,110,-180].map(s=>({s,vmg:speed(w0.tws,Math.abs(s),o.boat)*Math.cos(diff(w0.twd-s,aim)*R)})).sort((a,b)=>b.vmg-a.vmg||a.s-b.s);
    // If the incumbent has an early turn, test a longer/earlier hold of
    // that second polar peak; if already sailing that peak, extend it.
    const distinct=incPlan.find((x,i)=>i>0&&Math.abs(lonNorm(x.s-first.s))>=40);
    const nearPeak=Math.abs(first.s)<=45;
    const targetAngle=nearPeak?first.s:distinct?.s??candidates.find(x=>Math.abs(lonNorm(x.s-first.s))>=40&&x.vmg>0)?.s;
    if(Number.isInteger(targetAngle)){
     const delay=targetAngle===first.s?0:Math.min(10,first.m);
     const openingReport={trials:[],tested:0,baselineEta:end(incumbent).time,chosenEta:end(incumbent).time};
     row.earlyCorridors=openingReport;
     const branchDeadline=Math.min(cap,end(incumbent).time+4*H),replayDeadline=Math.min(cap,end(incumbent).time+2*H);
     let bestPlan=incPlan;
     async function fastOffer(pl,id){
      if(cancelled())throw Error('Izračun zaustavljen.');
      pl=compact(pl);if(!pl.length)return false;
      openingReport.tested++;row.tested++;report.tested++;
      const z=simulate(pl,replayDeadline,false);
      if(!z?.finish||z.p.time>=end(winner).time-.01)return false;
      if(original.type==='gate'&&Math.min(distance(z.p,original.a),distance(z.p,original.b))<margin)return false;
      if(await consider(pl,id,replayDeadline)){bestPlan=fromPath(winner.path);openingReport.chosenEta=end(winner).time;return true;}
      return false;
     }
     async function optimizeBranch(src,id){
      // A prefix generated from a later position may have a different
      // rounding cadence at the seam. Never accept its sampled geometry:
      // reconstruct its whole schedule from the original position.
      await fastOffer(src,id+'-joined');
      if(src.length<4)return;
      const reanchor=delay>0&&src[0].s===first.s&&Math.abs(src[0].m-first.m)>1e-6;
      // Preserve the existing first turn as an additional independent
      // candidate, transferring minutes among the opening holds.
      const offset=reanchor?first.m-src[0].m:0;let retimed=0;
      for(const de of [-12,-8,-4,0,4,8,12,16,24,32]){
       for(const ds of [-12,-6,0,6,12])for(const j of (delay>0?[1]:[0,1])){
        const p=src.map(x=>({...x}));if(reanchor)p[0].m=first.m;p[j].m+=de-offset;p[j+1].m+=ds;
        if(p[j].m<=0||p[j+1].m<=0)continue;
        retimed++;await fastOffer(p,id+'-retime');
        // Final gate correction, whole-degree TWA only. Keep enough
        // time for a genuine crossing, without snapping to a buoy.
        for(const da of [-1,0,1])for(const dt of [-12,-6,-3,3,6,12]){
         const q=p.map(x=>({...x}));q.at(-1).s=angle(q.at(-1).s+da);q.at(-2).m+=dt;
         if(q.at(-2).m>0)await fastOffer(q,id+'-retime-gate');
        }
       }
       progress({phase:'whale-early-corridor',leg,branchMinutes:Number(id.split('-').at(-1)),tested:openingReport.tested,eta:end(winner).time});await pause();
      }
      // A late incumbent opening can exceed the whole alternative's first
      // hold. The previous reanchor then silently discarded every retime.
      // Keep that alternative's actual opening and refine it instead.
      if(reanchor&&!retimed){
       let fallback=0;
       for(const de of [-12,0,12,24])for(const ds of [-6,0,6]){
        const p=src.map(x=>({...x}));p[1].m+=de;p[2].m+=ds;
        if(p[1].m<=0||p[2].m<=0)continue;
        fallback++;await fastOffer(p,id+'-raw-retime');
        for(const dt of [-6,6])for(const da of [-1,0,1]){
         const q=p.map(x=>({...x}));q.at(-2).m+=dt;q.at(-1).s=angle(q.at(-1).s+da);
         if(q.at(-2).m>0){fallback++;await fastOffer(q,id+'-raw-gate');}
        }
       }
       openingReport.rawFallback=(openingReport.rawFallback??0)+fallback;
      }
     }
     // 60 first, then independent shorter and longer holds. Same work
     // order on every repeat; an optional worker executor can compute
     // snapshots concurrently, but adoption still follows this order.
     const jobs=[];
     for(const [index,minutes] of [60,30,120].entries()){
      if(cancelled())throw Error('Izračun zaustavljen.');
      const pre=compact([...(delay>0?[{s:first.s,m:delay}]:[]),{s:targetAngle,m:minutes}]);
      const z=simulate(pre,branchDeadline,true,false);
      if(!z||z.p.time>=branchDeadline)continue;
      if(z.finish){await fastOffer(pre,'early-'+minutes);continue;}
      const info={minutes,signedTwa:targetAngle,delayMinutes:delay,status:'searching'};openingReport.trials.push(info);row.searches++;
      const opts={...local,start:{lat:z.p.lat,lon:z.p.lon},departure:z.p.time,maxTime:branchDeadline};
      const emit=p=>progress({...p,phase:'whale-early-corridor',leg,branchIndex:index+1,branches:3,branchMinutes:minutes});
      const run=()=>solvePureWhaleRoute(opts,{search,earlyCorridors:false,branchOnly:true,progress:emit});
      jobs.push({index,minutes,pre,info,opts,emit,run});
     }
     // Worker failure is not a reason to omit a variant. Retry the
     // same immutable snapshot locally. Async completion does not pick
     // the winner or change the search/adoption order.
     const parallel=solveOpeningTail?jobs.map(job=>Promise.resolve().then(()=>solveOpeningTail(job.opts,job.emit)).then(value=>({value}),error=>({error}))):null;
     for(const [i,job] of jobs.entries()){
      const {minutes,pre,info,emit,run}=job;
      emit({tested:openingReport.tested});
      try{
       const p=parallel?await parallel[i]:null;
       const tail=p?.value??await run();
       if(!tail.partial&&onlyTwa(tail)&&tail.commandAudit?.checked){
        info.status='verified-tail';info.tailEta=end(tail).time;
        await optimizeBranch(compact(pre.concat(fromPath(tail.path))),'early-'+minutes);
       }else info.status='partial-tail';
      }catch(e){if(cancelled())throw e;info.status='no-complete-tail';info.reason=String(e?.message??e);}
      info.adoptedEta=end(winner).time;await pause();
     }
     // Optimize the fastest newly joined schedule downstream of opening
     // command. Keep the winning opening direction, then optimize time
     // transfer and angular neighbours; every adoption is fully audited.
     if(end(winner).time<end(incumbent).time-.01){
      for(const dt of [20,10,5,2,.5,.1]){
       for(let i=delay>0?1:0;i<bestPlan.length;i++){
        const p=bestPlan;
        if(i!==(delay>0?1:0))for(const da of [-1,1]){const q=p.map(x=>({...x}));q[i].s=angle(q[i].s+da);await fastOffer(q,'early-final-angle');}
        if(i>=p.length-1)continue;
        for(const dm of [-dt,dt]){
         const q=p.map(x=>({...x}));q[i].m+=dm;if(q[i].m>0)await fastOffer(q,'early-final-hold');
         const v=p.map(x=>({...x}));v[i].m+=dm;v[i+1].m-=dm;if(v[i].m>0&&v[i+1].m>0)await fastOffer(v,'early-final-transfer');
        }
       }
       progress({phase:'whale-early-corridor',leg,branchMinutes:0,tested:openingReport.tested,eta:end(winner).time});await pause();
      }
     }
     openingReport.chosenEta=end(winner).time;
    }
   }
  }
  // If an independent search really overtook the already optimized saved
  // schedule, polish its new switches too, with a small additional budget.
  // Never run the expensive refinement recursively within branch workers.
  if(winner&&!branchOnly&&original.type==='gate'){
   if(deepGate()&&end(winner).time<deepEta-1000)await optimizeGateRepeated('final-deep');
   else if(!row.maneuverOptimization)await optimizeIncumbent('final');
   else if(!deepGate()&&end(winner).time<optimizedEta-1000)
    await optimizeIncumbent('final-challenger',Math.max(120,Math.floor(whaleManeuverBudget((end(winner).time-origin.time)/H)*.32)));
  }
  // A local time/angle optimum is not necessarily a good gate approach.
  // Reopen bounded suffixes independently after all existing refiners.
  // Keep the audited incumbent if no strictly faster complete plan wins.
  if(winner&&!branchOnly&&!longOcean&&original.type==='gate'){
   const v=await refineWhaleGateTail(winner,local,{search,progress,leg,margin});
   row.gateTail=v.report;row.searches+=v.report.searches;row.tested+=v.report.tested;report.tested+=v.report.tested;
   if(v.route!==winner){
    winner=v.route;report.trials.push({id:'locked-gate-tail-reopen',leg:leg+1,eta:end(winner).time,groups:displayedGroups(winner.path).length});
    await optimizeIncumbent('gate-tail',320,true);
    row.gateTail.finalEta=end(winner).time;
   }
  }
  if(!winner){if(partial?.path?.length>1){path.push(...partial.path.slice(1));}break;}
  // Restore global leg index and cumulative distance; the origin belongs
  // to the preceding leg. No synthetic marks in the final path.
  path.push(...winner.path.slice(1).map(p=>({...p,leg,gateCrossed:p.finished&&(original.type==='gate'||!!original.buoy),buoy:p.finished&&!!original.buoy})));completed++;
  // Physically clear a directed gate on the exit side with the incoming
  // locked command before re-opening the next leg. No HDG escape order.
  if(leg+1<o.targets.length&&original.approachSide){const p=path.at(-1),w=o.wind(p.lat,p.lon,p.time);if(!w)break;const c=cmd(p,p.signed,w),next=o.targets[leg+1];let cleared=false;for(const m of [2,4,6,8,10]){if(p.time+m*M>cap)break;const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,next.type==='gate'?next:null,true);if(!z?.samples?.length||z.finish)continue;if(sideNM(original,z)*original.approachSide>-.02)continue;append(path,z,c,next,leg+1,false);cleared=true;break;}if(!cleared)break;}
 }
 let result=pack(path,o,completed<o.targets.length,completed);
 const preferred=(a,b)=>{
  if(!a?.path?.length||a.path.length<2)return false;
  if(!b?.path?.length||b.path.length<2)return true;
  if(!a.partial)return b.partial||end(a).time<end(b).time-.01;
  return b.partial&&(a.completedLegs>b.completedLegs||a.completedLegs===b.completedLegs&&a.remaining<b.remaining-1e-7);
 };
 if(preferred(archived,result)||archived&&!archived.partial&&!result.partial&&end(archived).time<=end(result).time+.01)result=archived;
 if(preferred(archivedChallenger,result))result=archivedChallenger;
 if(report.archivedOcean)report.archivedOcean.selected=result===archivedChallenger;
 if(report.incumbent){report.incumbent.selected=result===archived;report.incumbent.savedMs=archived&&!archived.partial&&!result.partial?end(archived).time-end(result).time:null;}
 if(!onlyTwa(result)||result.path.length<2)throw Error('Kitovi: nije pronađena izvediva zaključana TWA ruta.');
 const audit=await verifyFinal(result,o);
 if(!audit.checked)throw Error('Kitovi: zaključana TWA ruta nije prošla provjeru: '+audit.reason);
 report.elapsedMs=Date.now()-started;report.groups=displayedGroups(result.path).length;report.hdg=0;report.eta=end(result).time;report.status=result.partial?'partial':'verified';
 return {...result,whalePureTwa:report,whaleNextGate:o.whaleNextGate?{status:'verified'}:undefined,commandAudit:{...audit,adopted:true,scheduleVerified:true},gateAudit:audit.gateAudit,risk:routeRisk(result.path,o.wind,o.boat)};
}

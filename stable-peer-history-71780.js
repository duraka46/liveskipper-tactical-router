// Final incumbent protection: reconstruct archived commands under the actual
// CURRENT inputs. A stored ETA is never substituted for a simulated ETA.
import {distance,lonNorm,norm,diff,sailingBearing,targetPosition,integrateCommand,R,routeRisk} from './core-71750.js';
import {displayedGroups,commandKey,repairExecutablePlan} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {checkGateDirections} from './gate-direction-71740.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const M=60000,H=60*M,MAX=6,eta=r=>r.path.at(-1).time,pos=p=>({lat:p.lat,lon:p.lon});
const copy=p=>Object.fromEntries(['lat','lon','time','total','hdg','actualHdg','mode','signed','leg','finished','bsp','twa','tws','twd'].filter(k=>p[k]!==undefined).map(k=>[k,p[k]]));
export const stableHistoryLimit=MAX;
export function stableHistoryRecord(result,targets,boat){
 if(!boat?.name||!result?.commandAudit?.checked||result.partial||!checkGateDirections(result,targets).ok)return null;
 const ref=makeRouteReference(result,targets);if(!ref)return null;
 const keep=new Set([0]);for(const g of displayedGroups(result.path)){keep.add(g.first);keep.add(g.last);}
 let last=result.path[0].time;
 const p=result.path.filter((q,i)=>{if(keep.has(i)||q.time-last>=15*M){last=q.time;return true}return false}).map(copy);
 if(!makeRouteReference({path:p},ref.marks))return null;
 return {version:1,boat:boat.name,marks:ref.marks,path:p};
}
const id=r=>[r.boat,r.path[0].time,eta(r),r.path[0].lat,r.path[0].lon,displayedGroups(r.path).map(g=>g.key+':'+Math.round(g.end.time)).join('|')].join(':');
export function retainStableHistory(history,record){
 if(!record)return history;
 const rows=[record,...history.filter(r=>r?.path?.length>1&&r.boat===record.boat&&compatibleMarks(r.marks,record.marks)&&id(r)!==id(record))];
 const recent=rows.slice(0,3);
 // Keep recent routes AND fastest historical alternatives, so refreshing
 // repeatedly cannot evict a promising earlier command sequence.
 const extras=rows.slice(3).sort((a,b)=>eta(a)-eta(b)||b.path[0].time-a.path[0].time);
 return [...recent,...extras.slice(0,MAX-recent.length)];
}
const same=(a,b)=>a?.type==='gate'&&b?.type==='gate'?
 (distance(a.a,b.a)<.00002&&distance(a.b,b.b)<.00002)||(distance(a.a,b.b)<.00002&&distance(a.b,b.a)<.00002):
 a?.type!=='gate'&&b?.type!=='gate'&&!!a?.buoy===!!b?.buoy&&Number.isFinite(a?.lat)&&Number.isFinite(b?.lat)&&distance(a,b)<.00002;
function compatibleMarks(a,b){if(!Array.isArray(a)||!Array.isArray(b)||!a.length||!b.length)return false;const longer=a.length>=b.length?a:b,shorter=a.length>=b.length?b:a;return shorter.every((m,i)=>same(m,longer[i+longer.length-shorter.length]));}
function project(s,a,b){
 const c=Math.max(.02,Math.cos(s.lat*R)),ax=lonNorm(a.lon-s.lon)*c,ay=a.lat-s.lat,bx=ax+lonNorm(b.lon-a.lon)*c,by=b.lat-s.lat;
 const f=Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/Math.max(1e-20,(bx-ax)**2+(by-ay)**2)));
 return {f,dist:distance(s,{lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)}),time:a.time+(b.time-a.time)*f};
}
export function archivedSeeds(record,o){
 if(record?.version!==1||record.boat!==o.boat?.name||!Array.isArray(record.path)||record.path.length>20000||!Array.isArray(record.marks)||!o.targets?.length||!makeRouteReference({path:record.path},record.marks))return [];
 const p=record.path,offset=record.marks.length-o.targets.length;
 if(offset<0||o.targets.some((g,i)=>!same(g,record.marks[i+offset])))return [];
 const hits=[];let timed=null;
 for(let i=1;i<p.length;i++){
  if(p[i].leg!==offset)continue;
  const a=p[i-1],b=p[i],q=project(o.start,a,b);
  if(q.dist<=5&&Math.abs(q.time-o.departure)<=6*H)hits.push({...q,i});
  if(a.time<=o.departure&&b.time>o.departure){
   const f=(o.departure-a.time)/(b.time-a.time),at={lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)};
   if(distance(at,o.start)<=5)timed={i,f,time:o.departure};
  }
 }
 if(!hits.length&&!timed)return [];
 const min=Math.min(...hits.map(x=>x.dist)),near=hits.filter(x=>x.dist<=min+.03).sort((a,b)=>Math.abs(a.time-o.departure)-Math.abs(b.time-o.departure)||a.dist-b.dist)[0];
 const seeds=[],keys=new Set();
 for(const [kind,h] of [['clock',timed],['position',near]]){
  if(!h)continue;
  let i=h.i;if(h.f>=1-1e-7){if(p[i].finished)continue;i++}
  if(i>=p.length||p[i].leg!==offset)continue;
  const shift=o.departure-h.time,total=(p[h.i-1].total??0)+((p[h.i].total??0)-(p[h.i-1].total??0))*h.f;
  const path=[{...pos(o.start),time:o.departure,total:0},...p.slice(i).map(x=>({...x,leg:x.leg-offset,time:x.time+shift,total:(x.total??0)-total}))];
  if(path[1].time<=o.departure||o.steeringMode==='twa'&&path.slice(1).some(x=>x.mode!=='TWA')||o.steeringMode==='heading'&&path.slice(1).some(x=>x.mode==='TWA'))continue;
  const k=displayedGroups(path).map(g=>g.key+':'+Math.round(g.end.time)).join('|');
  if(keys.has(k))continue;keys.add(k);
  seeds.push({kind,seed:{path,partial:false,completedLegs:o.targets.length,remaining:0,iso:[]}});
 }
 return seeds;
}
function append(path,a,c,z,leg,g,done){
 const same=path.length>1&&commandKey(a)===commandKey({mode:c.mode,hdg:c.h,signed:c.signed});
 for(const [i,p] of z.samples.entries()){
  const final=done&&i===z.samples.length-1,previous=i?z.samples[i-1]:a;
  path.push({...p,mode:c.mode,hdg:c.h,actualHdg:p.hdg,signed:c.signed,leg,total:(a.total??0)+p.nm,finished:final,gateCrossed:final&&(g.type==='gate'||!!g.buoy),buoy:final&&!!g.buoy,commands:(a.commands??0)+(same?0:1),lastTurn:same?a.lastTurn:a.time,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(previous,targetPosition(previous,g)))*R)});
 }
}
// Replay the unmodified command sequence independently of the heuristic
// repair. A gate may cross earlier/later, but no position ever snaps to it.
export async function replayArchived(seed,o,absolute=false){
 const path=[{...pos(o.start),time:o.departure,total:0}];let leg=0;
 for(const [i,g] of displayedGroups(seed.path).entries()){
  if(o.cancel?.())return null;
  if(i%16===15)await new Promise(r=>setTimeout(r,0));
  const a=path.at(-1),goal=o.targets[leg],p=seed.path[g.first],w=o.wind(a.lat,a.lon,a.time);
  if(!goal||!w||g.leg!==leg)return null;
  const c=g.mode==='TWA'?{mode:'TWA',signed:Math.round(p.signed),h:a.mode==='TWA'&&a.signed===p.signed?a.actualHdg:norm(Math.round(w.twd-p.signed))}:{mode:'HDG',h:norm(Math.round(p.hdg))};
  const final=!!g.end.finished,gate=goal.type==='gate',nominal=(g.end.time-g.start.time)/M;
  let minutes=absolute?(g.end.time-a.time)/M:nominal;
  if(final&&gate)minutes=Math.max(minutes,nominal)+Math.min(120,Math.max(20,nominal*.2));
  if(minutes<=0)return null;
  minutes=Math.min(minutes,(o.maxTime-a.time)/M);
  const z=integrateCommand(a,c,minutes,o.wind,o.boat,o.land,gate?goal:null,true);
  if(!z?.samples?.length||gate&&z.finish!==final||final&&!gate&&distance(z,goal)>.01)return null;
  append(path,a,c,z,leg,goal,final);if(final)leg++;
 }
 if(leg!==o.targets.length)return null;
 return {path,partial:false,completedLegs:leg,remaining:0,iso:[]};
}
export async function protectBestHistory(base,o,{routeHistory=[],scenarios=[],progress=()=>{},acceptCandidate=()=>true}={}){
 if(o.cancel?.()||!o.targets?.length||!routeHistory.length)return base;
 const begun=Date.now(),report={status:'retained',baselineEta:base?.path?.length?eta(base):null,baselineVerified:false,tested:0,verified:0,trials:[]};
 const baseline=base?.path?.length&&!base.partial?await verifyFinal(base,o):null;
 report.baselineVerified=!!baseline?.checked;
 let winner=baseline?.checked?base:null,bestAudit=baseline;
 const seen=new Set();
 for(const record of routeHistory.slice(0,MAX)){
  for(const {kind,seed} of archivedSeeds(record,o)){
   if(o.cancel?.())return base;
   const k=displayedGroups(seed.path).map(g=>g.key+':'+Math.round(g.end.time)).join('|');
   if(seen.has(k))continue;seen.add(k);
   progress({phase:'stable-history',tested:report.tested+1,total:routeHistory.length*2});
   const trial={referenceDeparture:record.path[0].time,referenceEta:eta(record),kind,attempts:[]};report.trials.push(trial);report.tested++;
   for(const [method,run] of [['clock',()=>replayArchived(seed,o,true)],['duration',()=>replayArchived(seed,o,false)],['repair',()=>repairExecutablePlan(seed,{...o,etaFirst:true})],['wide',()=>repairExecutablePlan(seed,{...o,etaFirst:true},{wide:true})]]){
    if(o.cancel?.())return base;
    // Wide repair only rescues a route that failed all cheaper attempts.
    if(method==='wide'&&trial.attempts.some(x=>x.checked))continue;
    try{
     const r=await run();if(!r){trial.attempts.push({method,checked:false});continue;}
     const a=await verifyFinal(r,o);trial.attempts.push({method,checked:a.checked,eta:eta(r)});
     if(!a.checked)continue;report.verified++;
     const admissible=acceptCandidate(r);trial.attempts.at(-1).admissible=admissible;if(!admissible)continue;
     if(!winner||eta(r)<eta(winner)-1){winner=r;bestAudit=a;trial.adopted=method;}
    }catch{trial.attempts.push({method,checked:false});}
   }
  }
 }
 if(!winner||o.cancel?.())return base;
 report.savedMs=report.baselineVerified?eta(base)-eta(winner):0;report.elapsedMs=Date.now()-begun;report.status=winner===base?'retained':'adopted';
 if(winner===base)return {...base,stableHistory:report};
 // Recalculate old forecast risk on the adopted geometry, never display
 // stale previous-cycle rows as if they described this different path.
 const ref=makeRouteReference(winner,o.targets),rows=[];
 for(const s of scenarios.slice(0,-1)){try{const p=ref&&await replayPreviousRoute(ref,{...o,wind:s.wind,maxTime:Math.min(o.maxTime,s.maxTime??Infinity)});rows.push({id:s.id,ok:!!p?.ok,eta:p?.ok?p.eta:null});}catch{rows.push({id:s.id,ok:false,eta:null});}}
 rows.push({id:scenarios.at(-1)?.id??base.endurance?.finishPolicy?.currentScenarioId??'Aktualni GFS',ok:true,eta:eta(winner)});
 if(o.cancel?.())return base;
 return {...base,...winner,iso:[],risk:routeRisk(winner.path,o.wind,o.boat),gateAudit:bestAudit.gateAudit,commandAudit:{...bestAudit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:bestAudit.maxDriftNM,deltaMs:report.baselineVerified?eta(winner)-eta(base):0},stableHistory:{...report,scenarios:rows}};
}

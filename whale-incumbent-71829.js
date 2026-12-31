// A previous ETA is not a result at a new position. Independently sail
// the previous locked commands under the current forecast, then compare
// only fully audited candidates with the same requested finish/gate.
import {distance,targetPosition,positionAt,lonNorm,R} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {replayArchived,retainStableHistory} from './stable-history-71761.js';
import {northQuality,galapagosSide} from './whale-north-gate-71813.js';
export const whaleHistoryLimit=12;
const eta=r=>r.path.at(-1).time;
const pure=r=>r?.path?.length>1&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180);
const complete=(r,o)=>pure(r)&&!r.partial&&r.path.filter(p=>p.finished).length===o.targets.length&&Math.abs(r.path[0].time-o.departure)<1&&distance(r.path[0],o.start)<.00001&&eta(r)<=o.maxTime+1;
function margins(r,o){
 for(const [leg,g] of o.targets.entries()){
  if(g.type!=='gate')continue;
  const i=r.path.findIndex((p,i)=>i>0&&p.finished&&p.leg===leg);
  if(i<1)return false;
  const p=r.path[i],north=!!galapagosSide(g),margin=Math.min(north?.35:.2,distance(g.a,g.b)*.08);
  if(Math.min(distance(p,g.a),distance(p,g.b))<margin-1e-7)return false;
  if(north){
   const start=r.path.findIndex((p,i)=>i>0&&p.leg===leg);
   if(start<1||!northQuality({path:r.path.slice(start-1,i+1),partial:false},g).normal)return false;
  }
 }
 return true;
}
export async function bestWhaleIncumbent(sources,o){
 const report={tested:0,verified:0,exact:0,replayed:0,eta:null},seen=new Set();let best=null;
 const offer=async(r,kind)=>{
  if(!complete(r,o)||!margins(r,o))return false;
  if(best&&eta(r)>=eta(best)-.01)return false;
  const audit=await verifyFinal(r,o);if(!audit.checked)return false;
  report.verified++;report[kind]++;best={...r,commandAudit:{...audit,scheduleVerified:true},gateAudit:audit.gateAudit};report.eta=eta(best);return true;
 };
 // Audit exact paths first; sorting never allows a slower archived ETA to
 // replace a faster verified plan. No cancellation/time-budget randomness.
 const rows=sources.filter(r=>pure(r)&&!r.partial&&r.path.filter(p=>p.finished).length===o.targets.length&&Math.abs(r.path[0].time-o.departure)<1&&distance(r.path[0],o.start)<.00001);
 rows.sort((a,b)=>eta(a)-eta(b));
 for(const r of rows){
  if(o.cancel?.())throw Error('Izračun zaustavljen.');
  const key=displayedGroups(r.path).map(g=>g.leg+':'+g.key+':'+g.end.time).join('|');
  if(seen.has(key))continue;seen.add(key);report.tested++;
  if(await offer(r,'exact'))continue;
  // Even if the stored geometry no longer matches, the actual commands
  // may still yield a fast valid crossing from the current origin.
  for(const absolute of [true,false]){
   if(o.cancel?.())throw Error('Izračun zaustavljen.');
   const v=await replayArchived(r,o,absolute);
   if(v)await offer(v,'replayed');
  }
 }
 return {route:best,report};
}
// Scope separation: keep the best recent/fast historical records for
// both first gate and full course instead of deleting one on switching.
export function retainWhaleHistory(history,record){
 if(!record||record.boat!=='Xmas Whale')return retainStableHistory(history,record);
 const current=retainStableHistory(history,record);
 const other=history.filter(r=>r?.boat===record.boat&&r.marks?.length!==record.marks?.length&&r.path?.length>1&&!current.includes(r));
 const unique=[...new Set(other)];
 const recent=unique.slice(0,3),fast=unique.slice(3).sort((a,b)=>eta(a)-eta(b));
 return [...current,...recent,...fast.slice(0,3)].slice(0,whaleHistoryLimit);
}
// Include exact physical inputs and forecast identity. Do not compare
// different ticks, different target scopes, or different settings.
export function whaleInputKey(opts,forecast,calibration){
 return JSON.stringify(['whale-71829',forecast,calibration,opts]);
}
export function cachedWhaleRoute(r,key){
 return !!key&&r?.whaleInputKey===key&&pure(r)&&!r.partial&&r.commandAudit?.checked&&r.whalePureTwa?.status==='verified'?r:null;
}

// Keep the last actually accepted plan AND the fastest historical plan for
// each recently used physical scope. This store is independent of route
// rendering, which clears on fresh live fixes, WASM activation and reload.
const PIN_LIMIT=4;
const planId=r=>[r.path[0].lat,r.path[0].lon,r.path[0].time,eta(r),displayedGroups(r.path).map(g=>g.leg+':'+g.key+':'+g.end.time).join('|')].join(':');
export function whalePlanScope(opts,forecast,calibration){
 return JSON.stringify([forecast,calibration,opts.targets,opts.markSettings,opts.boat,opts.avoid]);
}
export function identifyWhalePlan(r){
 if(!pure(r)||r.partial||!r.commandAudit?.checked||!r.whalePureTwa)return null;
 if(r.whalePlanScope)return r.whalePlanScope;
 try{const [,f,c,o]=JSON.parse(r.whaleInputKey);return whalePlanScope(o,f,c);}catch{}
 return 'legacy:'+r.path.filter(p=>p.finished).map(p=>p.lat.toFixed(3)+','+p.lon.toFixed(3)).join('|');
}
export function pinWhalePlan(rows,r){
 const scope=identifyWhalePlan(r);if(!scope)return rows;
 const current={...r,whalePlanScope:scope};
 const all=[current,...rows.filter(p=>identifyWhalePlan(p)&&planId(p)!==planId(current))];
 const scopes=new Map();
 for(const a of all){const k=identifyWhalePlan(a),bucket=scopes.get(k)??[];bucket.push(a);scopes.set(k,bucket);}
 const out=[];
 for(const a of [...scopes.values()].slice(0,2)){
  const newest=a[0],best=a.reduce((b,c)=>eta(c)<eta(b)?c:b,newest);
  out.push(newest);if(best!==newest)out.push(best);
 }
 return out.slice(0,PIN_LIMIT);
}
// Store command-boundary geometry and sparse sampling only. A compact pin
// is a seed, never a cache hit: it must be re-sailed and independently audited.
export function compactWhalePins(rows){
 return rows.slice(0,PIN_LIMIT).map(r=>{
  const keep=new Set([0]);for(const g of displayedGroups(r.path)){keep.add(g.first);keep.add(g.last);}
  let last=r.path[0].time;
  const path=r.path.filter((p,i)=>{if(keep.has(i)||p.time-last>=8*60000){last=p.time;return true}return false}).map(p=>Object.fromEntries(['lat','lon','time','total','hdg','actualHdg','mode','signed','leg','finished'].filter(k=>p[k]!==undefined).map(k=>[k,p[k]])));
  return {path,partial:false,completedLegs:r.completedLegs,remaining:0,commandAudit:{checked:true},whalePureTwa:{status:'verified'},whalePlanScope:identifyWhalePlan(r)};
 });
}
export function uniqueWhaleSeeds(rows){
 const seen=new Set();return rows.filter(r=>{if(!pure(r)||!r.commandAudit?.checked)return false;
 const k=planId(r);if(seen.has(k))return false;seen.add(k);return true;});
}

// Clock-anchored and position-anchored tails use the actual observed start.
// Accept matching contiguous marks, including full-course -> first gate.
// Reconstructed geometry is only a command hint until physically audited.
export function liveWhaleSeeds(r,o){
 if(!pure(r)||!o.targets?.length)return [];
 const path=r.path,marks=path.map((p,i)=>p.finished?i:-1).filter(i=>i>0),t=o.departure,H=3600000,results=[],seen=new Set();
 for(let offset=0;offset+o.targets.length<=marks.length;offset++){
  if(o.targets.some((g,j)=>distance(path[marks[offset+j]],targetPosition(path[marks[offset+j]],g))>.01))continue;
  const first=offset?marks[offset-1]:0,last=marks[offset+o.targets.length-1],seg=path.slice(first,last+1),firstGate=marks[offset]-first;
  if(t>seg[firstGate].time||t<seg[0].time-6*H)continue;
  const clock=positionAt(seg,t),anchors=[];
  if(clock&&t<seg[firstGate].time&&t-seg[0].time<=6*H&&distance(clock,o.start)<=5)anchors.push({time:t,point:clock,kind:'clock'});
  let nearest=null;
  for(let i=1;i<=firstGate;i++){
   const a=seg[i-1],b=seg[i],c=Math.max(.02,Math.cos(o.start.lat*R)),ax=lonNorm(a.lon-o.start.lon)*c,ay=a.lat-o.start.lat,bx=ax+lonNorm(b.lon-a.lon)*c,by=b.lat-o.start.lat;
   const f=Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/Math.max(1e-20,(bx-ax)**2+(by-ay)**2))),time=a.time+(b.time-a.time)*f;
   if(Math.abs(time-t)>6*H||time>=seg[firstGate].time)continue;
   const p={lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f),total:(a.total??0)+((b.total??0)-(a.total??0))*f};
   const d=distance(p,o.start);if(d<=5&&(!nearest||d<nearest.d-1e-7||Math.abs(d-nearest.d)<=1e-7&&Math.abs(time-t)<Math.abs(nearest.time-t)))nearest={point:p,time,d,kind:'position'};
  }
  if(nearest)anchors.push(nearest);
  for(const a of anchors){
   const tail=seg.filter(p=>p.time>a.time).map(p=>({...p,leg:p.leg-offset,time:p.time+t-a.time,total:(p.total??0)-(a.point.total??0)}));
   if(!tail.length||tail[0].leg!==0||tail.filter(p=>p.finished).length!==o.targets.length)continue;
   const candidate={path:[{...o.start,time:t,total:0},...tail],partial:false,completedLegs:o.targets.length,remaining:0,iso:[],liveAnchor:a.kind,originalEta:path[marks[offset+o.targets.length-1]].time};
   const key=displayedGroups(candidate.path).map(g=>g.leg+':'+g.key+':'+g.end.time).join('|');
   if(!seen.has(key)){seen.add(key);results.push(candidate);}
  }
 }
 return results;
}

// A previous ETA is not a result at a new position. Independently sail
// the previous locked commands under the current forecast, then compare
// only fully audited candidates with the same requested finish/gate.
import {distance} from './core-71750.js';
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
 const rows=sources.filter(r=>complete(r,o));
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
 return JSON.stringify(['whale-71828',forecast,calibration,opts]);
}
export function cachedWhaleRoute(r,key){
 return !!key&&r?.whaleInputKey===key&&pure(r)&&!r.partial&&r.commandAudit?.checked&&r.whalePureTwa?.status==='verified'?r:null;
}

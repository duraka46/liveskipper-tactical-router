// Reuse independently verified geometries already calculated in this browser.
// Only compatible class/marks and a nearby actual start are eligible. No
// rival's coordinates, historical ETA or displayed route are substituted.
import {archivedSeeds,protectBestHistory} from './stable-peer-history-71780.js';
import {displayedGroups} from './commands-71750-rank71754.js';
import {distance,gateFraction} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {routeHistoryKey} from './route-continuity-71742.js';
const eta=r=>r.path.at(-1).time, key=r=>[r.boat,r.path[0].time,r.path[0].lat,r.path[0].lon,eta(r),displayedGroups(r.path).map(g=>g.key+':'+Math.round(g.end.time)).join('|')].join('|');
export const peerHistoryLimit=4;
export function exactStart(record,o){
 const p=record?.path?.[0];return !!p&&p.time===o.departure&&p.lat===o.start?.lat&&p.lon===o.start?.lon&&record.marks?.length===o.targets?.length;
}
export function readPeerCurveHistory(storage,currentKey,own,opts){
 if(!storage||!opts?.start||!opts?.boat||!opts?.targets?.length||!Number.isFinite(opts.departure))return [];
 const seen=new Set(),rows=[];
 for(const r of own??[])try{seen.add(key(r));}catch{}
 try {
  const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k===currentKey||k===routeHistoryKey||k?.startsWith('lsrace:')&&k.endsWith(':'+routeHistoryKey))keys.push(k);}
  const sources=keys.sort().slice(0,128);
  for(const source of sources)try{
   const arr=JSON.parse(storage.getItem(source)||'[]');if(!Array.isArray(arr))continue;
   for(const record of arr.slice(0,6))try{
    if(record?.boat!==opts.boat.name||!archivedSeeds(record,opts).length)continue;
    const k=key(record);if(seen.has(k))continue;seen.add(k);
    const age=Math.abs(opts.departure-record.path[0].time),lockMinutes=displayedGroups(record.path).filter(g=>g.mode==='TWA').reduce((n,g)=>n+(g.end.time-g.start.time)/60000,0);
    rows.push({source,record,age,lockMinutes,exact:exactStart(record,opts)});
   }catch{}
  }catch{}
 }catch{return [];}
 // Recent geometry and a long locked hold are valuable, not an old ETA
 // from a different forecast. Recheck every selected plan under current wind.
 rows.sort((a,b)=>Number(b.exact)-Number(a.exact)||(a.exact&&b.exact?eta(a.record)-eta(b.record):0)||Math.floor(a.age/3600000)-Math.floor(b.age/3600000)||Number(b.lockMinutes>=90)-Number(a.lockMinutes>=90)||eta(a.record)-eta(b.record)||a.age-b.age||a.source.localeCompare(b.source));
 const out=[],used=new Set();
 for(const x of rows){if(used.has(x.source))continue;used.add(x.source);out.push(x.record);if(out.length>=peerHistoryLimit)return out;}
 for(const x of rows){if(out.includes(x.record))continue;out.push(x.record);if(out.length>=peerHistoryLimit)break;}
 return out;
}
function margin(p,g){const f=gateFraction(p,g);return Math.min(f,1-f)*distance(g.a,g.b);}
export async function protectPeerCurveHistory(base,o,config={}){
 if(!base?.commandAudit?.checked||base.partial||o.cancel?.()||!o.targets?.length||!config.peerRouteHistory?.length)return base;
 const begun=performance.now(),prior=base.path.filter(p=>p.finished);
 if(prior.length!==o.targets.length)return base;
 const report={status:'retained',baselineEta:eta(base),selectedEta:eta(base),savedMs:0,records:0,verified:0,trials:[],elapsedMs:0};
 let best=base;
 for(const record of config.peerRouteHistory.slice(0,peerHistoryLimit)){
  if(o.cancel?.())return base;
  if(!archivedSeeds(record,o).length)continue;
  report.records++;
  try{
   const exact=exactStart(record,o);
   const acceptCandidate=r=>{const crossed=r.path.filter(p=>p.finished);return crossed.length===o.targets.length&&o.targets.every((g,i)=>g.type!=='gate'||margin(crossed[i],g)+1e-8>=Math.max(Math.min(.01,distance(g.a,g.b)*.05),exact?0:Math.min(.10,distance(g.a,g.b)*.05,Math.max(0,margin(prior[i],g)))));};
   const r=await protectBestHistory(best,{...o,etaFirst:true},{...config,routeHistory:[record],acceptCandidate,progress:p=>config.progress?.({...p,phase:'peer-curve-history'})});
   const detail=r.stableHistory;report.trials.push({referenceDeparture:record.path[0].time,referenceEta:eta(record),status:detail?.status??'retained',tested:detail?.tested??0,verified:detail?.verified??0,eta:eta(r)});
   if(r.partial||!r.commandAudit?.checked||eta(r)>=eta(best)-1)continue;
   // Maintain the existing joint-search clearance floor without constraining
   // the original incumbent. Point marks use the original exact audit.
   if(!acceptCandidate(r))continue;
   const audit=await verifyFinal(r,o);if(!audit.checked)continue;
   report.verified++;best={...r,commandAudit:{...r.commandAudit,...audit,scheduleVerified:true},stableHistory:base.stableHistory};
   if(detail?.scenarios)report.scenarios=detail.scenarios;
  }catch{}
 }
 report.selectedEta=eta(best);report.savedMs=eta(base)-eta(best);report.status=best===base?'retained':'adopted';report.elapsedMs=Math.round(performance.now()-begun);
 return o.cancel?.()?base:{...best,peerCurveHistory:report};
}

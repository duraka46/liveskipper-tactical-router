// Same immutable inputs share a winner across race cards; other positions,
// forecasts and sailing modes can only contribute replayed historical seeds.
import {stableHistoryRecord,archivedSeeds,replayArchived} from './stable-history-71761.js';
import {exactStart,readPeerCurveHistory} from './peer-curve-history-71780.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {distance,gateFraction,routeRisk} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
const PREFIX='ls-shared-best-71780:',eta=r=>r?.path?.at(-1)?.time??Infinity;
// Strict ETA first. On an exactly equal ETA prefer fewer mode changes, then
// fewer orders, then keep the already stored route (no cosmetic churn).
const complexity=r=>{const g=displayedGroups(r.path);return [g.slice(1).filter((x,i)=>x.leg===g[i].leg&&x.mode!==g[i].mode).length,g.length];};
export function compareSchedule(a,b){if(!b)return -1;if(!a)return 1;const d=eta(a)-eta(b);if(d!==0)return d;const A=complexity(a),B=complexity(b);return A[0]-B[0]||A[1]-B[1];}
const signature=r=>displayedGroups(r.path).map(g=>g.key+':'+g.leg+':'+Math.round(g.end.time)).join('|');
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
function canonicalTargets(targets){
 return targets.map(g=>{
  if(g.type!=='gate')return g;
  if(JSON.stringify(sorted(g.a))<=JSON.stringify(sorted(g.b)))return g;
  return {...g,a:g.b,b:g.a,...(g.approachSide?{approachSide:-g.approachSide}:{})};
 });
}
export function sharedKey(o,manifest,calibration){
 if(!o?.start||!o.targets?.length||!Number.isFinite(o.departure)||!manifest)return null;
 const {markSettings,positionSource,observationTick,wind,land,cancel,onProgress,...physics}=o;
 return JSON.stringify(sorted({options:{...physics,targets:canonicalTargets(o.targets)},forecast:{run_id:manifest.run_id,published_at:manifest.published_at,init_time:manifest.init_time,grid:manifest.grid,encoding:manifest.encoding,steps:manifest.steps?.map(s=>s.valid_time)},calibration}));
}
export const isSharedEvent=k=>typeof k==='string'&&k.startsWith(PREFIX);
const storePrefix=k=>PREFIX+k+'|';
export function readShared(storage,k){
 if(!k)return null;
 let best=null;
 try{for(let i=0;i<storage.length;i++){
  const name=storage.key(i);if(!name?.startsWith(storePrefix(k)))continue;
  const r=JSON.parse(storage.getItem(name)||'null');
  if(r?.version===1&&Number.isFinite(eta(r))&&compareSchedule(r,best)<0)best=r;
 }}catch{}
 return best;
}
export function writeShared(storage,k,result,o){
 if(!k||result?.partial||!result?.commandAudit?.checked)return false;
 try{
  const record=stableHistoryRecord(result,o.targets,o.boat);
  const prior=readShared(storage,k);
  if(!record||!exactStart(record,o)||(o.boat?.name==='Xmas Whale'?eta(record)>=eta(prior)-1:compareSchedule(record,prior)>=0))return false;
  // Immutable per-ETA keys prevent concurrent slower writes from
  // overwriting a faster winner from another tab.
  storage.setItem(storePrefix(k)+eta(record)+':'+complexity(record).join(':'),JSON.stringify(record));
  const rows=[];for(let i=0;i<storage.length;i++){
   const name=storage.key(i);if(!isSharedEvent(name))continue;
   try{const r=JSON.parse(storage.getItem(name));rows.push({name,departure:r.path[0].time,eta:eta(r),complexity:complexity(r)});}catch{}
  }
  rows.sort((a,b)=>b.departure-a.departure||a.eta-b.eta||a.complexity[0]-b.complexity[0]||a.complexity[1]-b.complexity[1]);
  // Bounded cache, retain best entry of each recent immutable input.
  const seen=new Set(),keep=new Set();
  for(const row of rows){const key=row.name.slice(0,row.name.lastIndexOf('|'));if(!seen.has(key)&&keep.size<12){seen.add(key);keep.add(row.name);}}
  for(const row of rows)if(!keep.has(row.name))storage.removeItem(row.name);
  return true;
 }catch{return false;}
}
export async function reconcileShared(base,o,records=[]){
 if(!base?.path?.length||o.cancel?.())return base;
 // A failed new calculation must not suppress a confirmed older route.
 const baseVerified=!base.partial&&base.commandAudit?.checked&&(await verifyFinal(base,o)).checked;
 let winner=base,verified=!!baseVerified,archiveSelected=false;const stableTie=o.boat?.name!=='Xmas Whale';
 for(const record of records.filter(Boolean).sort(compareSchedule)){
  if(o.cancel?.())return base;
  if(!exactStart(record,o)||verified&&(stableTie?compareSchedule(record,winner)>0:eta(record)>=eta(winner)-1))continue;
  for(const {seed} of archivedSeeds(record,o)){
   if(o.cancel?.())return base;
   try{
    const r=await replayArchived(seed,o,true);
    if(!r||verified&&(stableTie?(compareSchedule(r,winner)>0||compareSchedule(r,winner)===0&&(archiveSelected||signature(r)===signature(winner))):eta(r)>=eta(winner)-1))continue;
    const crosses=r.path.filter(p=>p.finished);
    if(crosses.length!==o.targets.length||o.targets.some((g,i)=>{if(g.type!=='gate')return false;const f=gateFraction(crosses[i],g),width=distance(g.a,g.b);return Math.min(f,1-f)*width+1e-8<Math.min(.01,width*.05);}))continue;
    const audit=await verifyFinal(r,o);if(!audit.checked)continue;
    winner={...r,color:base.color,iso:[],risk:routeRisk(r.path,o.wind,o.boat),gateAudit:audit.gateAudit,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(base)-eta(r)},sharedBest:{status:'adopted',baselineEta:eta(base),selectedEta:eta(r),savedMs:eta(base)-eta(r),recoveredUnverified:!baseVerified,equalEta:eta(r)===eta(base)}};verified=true;archiveSelected=true;
    // Only keep diagnostics for the newly verified path.
   }catch{}
  }
 }
 return o.cancel?.()?base:winner;
}
export function exactRecords(storage,k,currentKey,opts,own=[]){
 const records=[readShared(storage,k),...own,...readPeerCurveHistory(storage,currentKey,[],opts)];
 return records.filter(r=>r&&exactStart(r,opts));
}

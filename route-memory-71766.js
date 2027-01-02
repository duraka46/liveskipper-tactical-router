// A separate bounded archive for proven background plans. The foreground
// history remains intact; neither archiving nor displaying an alert changes
// the boat position, displayed route, reference plan, or active forecast.
import {retainStableHistory,stableHistoryRecord,protectBestHistory,archivedSeeds} from './stable-history-71761.js';
const eta=r=>r.path.at(-1).time;
export const ALERT_HISTORY_KEY='ls-confirmed-alert-plans-71766';
export const ALERT_HISTORY_LIMIT=2;
const key=r=>JSON.stringify([r.boat,r.marks,r.path.map(p=>[p.lat,p.lon,p.time,p.mode,p.hdg,p.signed,p.leg,p.finished])]);
export function readAlertHistory(storage){try{const rows=JSON.parse(storage.getItem(ALERT_HISTORY_KEY)||'[]');return Array.isArray(rows)?rows.filter(r=>r?.version===1&&r.boat&&Array.isArray(r.marks)&&r.path?.length>1&&Number.isFinite(eta(r))).slice(0,ALERT_HISTORY_LIMIT):[];}catch{return [];}}
export function retainAlertHistory(history,record){
 if(!record)return history;
 const rows=retainStableHistory(history,record),newest=rows[0];
 const fastest=rows.slice(1).sort((a,b)=>eta(a)-eta(b))[0];
 return [newest,fastest].filter(Boolean).slice(0,ALERT_HISTORY_LIMIT);
}
export function saveAlertHistory(storage,history,result,options){
 let record;try{record=stableHistoryRecord(result,options.targets,options.boat);}catch{return {history,saved:false};}
 if(!record)return {history,saved:false};
 const next=retainAlertHistory(history,record);
 try{storage.setItem(ALERT_HISTORY_KEY,JSON.stringify(next));return {history:next,saved:true};}catch{return {history:next,saved:false};}
}
// Do NOT replace any of the established six foreground history trials with
// background candidates. Only run the additional audit when a distinct plan
// can actually be rejoined; under the current forecast it can win only by ETA.
export async function protectAlertHistory(base,o,config={}){
 const known=new Set();for(const r of config.routeHistory??[]){try{known.add(key(r));}catch{}}
 const extra=(config.alertHistory??[]).filter(r=>{try{return !known.has(key(r))&&archivedSeeds(r,o).length>0;}catch{return false;}}).slice(0,ALERT_HISTORY_LIMIT);
 if(!extra.length||o.cancel?.())return base;
 try{
  const winner=await protectBestHistory(base,{...o,etaFirst:true},{...config,routeHistory:extra});
  if(winner.stableHistory?.status!=='adopted'||!winner.commandAudit?.checked||winner.partial||o.cancel?.())return base;
  if(base?.commandAudit?.checked&&!base.partial&&eta(winner)>=eta(base)-1)return base;
  return {...winner,alertHistoryAudit:winner.stableHistory,stableHistory:base.stableHistory};
 }catch{return base;}
}

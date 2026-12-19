// Notification policy only. The solver, route verification and forecast are unchanged.
export const RACE_START_KEY='ls-alert-race-start-71756';
export const EARLY_WINDOW_MS=6*60*60*1000;
export const EARLY_GAIN_MS=30000;
export const NORMAL_GAIN_MS=60000;
const validTime=t=>Number.isFinite(t)&&t>0&&t<8640000000000000;
export function readRaceStart(value){
 if(!value||!validTime(value.time)||!['estimated','manual'].includes(value.source))return null;
 return {time:value.time,source:value.source};
}
// Keep the first known departure across recalculations, even after passing gates.
// Existing workspaces migrate from their earliest retained route; it is only an estimate.
export function initialRaceStart(saved,plans=[],departure){
 const current=readRaceStart(saved);if(current)return current;
 const times=plans.map(p=>p?.path?.[0]?.time).filter(validTime);
 if(validTime(departure))times.push(departure);
 return times.length?{time:Math.min(...times),source:'estimated'}:null;
}
export function alertGainThreshold(start,now=Date.now()){
 const value=readRaceStart(start);
 return value&&validTime(now)&&now<value.time+EARLY_WINDOW_MS?EARLY_GAIN_MS:NORMAL_GAIN_MS;
}
export function qualifiesAlert(result,threshold){
 return !!result?.ok&&Number.isFinite(result.deltaMs)&&result.deltaMs>=threshold;
}
// Preserve the existing desktop deduplication (15 min; meaningful additional gain).
// The always-visible dock uses qualifiesAlert on each completed check.
export function shouldNotifyAlert(result,last,forecast,planId,now,threshold,repeatMs=15*60*1000){
 if(!qualifiesAlert(result,threshold))return false;
 if(!last||last.forecast!==forecast||last.planId!==planId)return true;
 return now-last.time>=repeatMs&&result.deltaMs>=last.delta+2*threshold;
}

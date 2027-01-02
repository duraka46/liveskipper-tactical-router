// Only for a locally detailed Sardinia/Corsica course when ordinary search
// cannot produce a complete route. Existing normal candidates stay intact.
import {makeCoastalGuide} from './coastal-guide-71823.js';
import {route} from './core-coastal-71823.js';
import {gatePoint,routeRisk} from './core-71750.js';
import {verifyAndSelectPlan} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
export async function recoverSardiniaRoute(o,{progress=()=>{}}={}){
 if(!o.avoid||!o.land?.sardinia||o.boat?.name==='Xmas Whale'||o.cancel?.())return null;
 for(const config of [{spacing:4,smart:true},{spacing:5,smart:false}]){
  try{
   const guides=[];let start=o.start;
   for(const g of o.targets){
    if(o.cancel?.())return null;
    progress({phase:'sardinia-recovery',stage:'grid',leg:guides.length});
    guides.push(await makeCoastalGuide(start,g,o.land,{spacing:config.spacing,padding:70,cancel:o.cancel}));
    start=g.type==='gate'?gatePoint(g,.5):g;
   }
   if(!guides.some(Boolean)||o.cancel?.())continue;
   const candidate=await route({...o,quality:'adaptive',race:false,smart:config.smart,variant:0,collect:1,coastalGuides:guides,recordIso:false,onProgress:p=>progress({...p,phase:'sardinia-recovery'})});
   if(o.cancel?.()||candidate.partial||candidate.completedLegs!==o.targets.length)continue;
   const checked=await verifyAndSelectPlan(candidate,{...o,etaFirst:true});
   const audit=await verifyFinal(checked,o);
   if(o.cancel?.())return null;
   if(!audit.checked)continue;
   return {...checked,commandAudit:{...checked.commandAudit,...audit,scheduleVerified:true},risk:routeRisk(checked.path,o.wind,o.boat),sardiniaRecovery:{status:'verified',...config}};
  }catch(e){if(o.cancel?.())return null;}
 }
 return null;
}

import {pureWhale,onlyTwa} from './whale-pure-twa-71831.js';
import {whaleAlertSeedPack} from './whale-alert-seeds-71833.js';
// Background orchestration with the foreground history and final audit.
// Return the verified candidate to the caller, without applying it.
import {validWhaleCommands} from './whale-alert-compare-71796.js';
import {collectRoutes} from './route-candidates-71750.js';
import {choosePrecisionBaseline} from './precision-716.js';
import {fastestStrategic} from './strategic-search-71714.js';
import {firstRouteStall} from './stall-rescue-71718.js';
const eta=r=>r.path.at(-1).time,complete=r=>!r.partial&&r.path?.length>1;
const strip=({iso,...r})=>r;
export async function evaluateOpportunity(request,{reference,options,config,manifest,frames,calibration,referenceBytes,previous,history=[],routeHistory=[],alertHistory=[],peerRouteHistory=[]},onProgress=()=>{}){
 const notify=phase=>onProgress(phase);
 await request({type:'setup',context:{manifest,frames,calibration,referenceBytes,options},avoid:options.avoid},'ready');
 // Avoid an expensive optimization when the old geometry cannot be fairly
 // replayed from the estimated position on the same forecast/horizon.
 const old=await request({type:'monitor-replay',reference},'monitor-replay-result');
 const whale=options.whaleNextGate===true&&options.boat?.name==='Xmas Whale'&&options.boat.referenceOnly===true&&options.targets?.length===1&&options.targets[0].type==='gate';
 if(!old.ok&&!whale)return old;
 if(whale&&validWhaleCommands(reference,reference.whaleCommands)&&!routeHistory.some(r=>r.path?.[0]?.time===reference.whaleCommands.path[0].time&&r.path?.at(-1)?.time===reference.whaleCommands.path.at(-1).time))routeHistory=[reference.whaleCommands,...routeHistory];
 if(pureWhale(options)){
  notify('Kitovi · isključivo zaključani TWA');
  const alertPack=whaleAlertSeedPack(alertHistory,options);
  const audited=await request({type:'whale-pure',history:routeHistory,seeds:alertPack.seeds},'whale-pure-result');
  if(!complete(audited??{})||!onlyTwa(audited)||!audited.commandAudit?.checked)return {ok:false,reason:'Nema potvrđene zaključane TWA rute.'};
  const comparison=await request({type:'monitor-compare',reference,result:audited},'monitor-compare-result');
  return {...comparison,candidate:{path:audited.path,partial:false,completedLegs:audited.completedLegs,commandAudit:audited.commandAudit}};
 }
 const variants=[{variant:0,quality:config.quality,smart:true,race:config.race,global:options.targets.slice(0,-1).some(g=>g.type==='gate')},{variant:0,quality:config.quality,smart:false,race:false,global:false}];
 const useEndurance=['endurance','adaptive'].includes(options.routeStrategy),adaptive=options.routeStrategy==='adaptive';
 const results=[];
 notify('Osnovna pretraga');
 let pair=null;
 try{const x=await request({type:'run-pair',configs:variants},'run-pair-result');if(Array.isArray(x)&&x.length===variants.length)pair=x;}catch{}
 for(const [i,v] of variants.entries()){
  try{
   if(pair&&!pair[i].ok)continue;
   const r=pair?pair[i].result:await request({type:'run',config:v},'result');
   const {rawRoute,optimizationCandidates=[],...optimized}=r;
   for(const a of whale?collectRoutes(r):[optimized,rawRoute,...optimizationCandidates].filter(Boolean)){
    const {searchAlternatives:drop,optimizationCandidates:drop2,...candidate}=a;
    results.push({...candidate,smart:!!v.smart,race:!!v.race,preview:!!v.preview,searchQuality:v.quality});
   }
  }catch{}
 }
 if(!results.length)return {ok:false,reason:'Nije pronađena nova putanja.'};
 let best={...choosePrecisionBaseline(results),color:'#65e6bc',stable:true};
 notify('Preciziranje kurseva');
 try{const r=await request({type:'precision',result:best},'precision-result');if(r?.path?.length)best=r;}catch{}
 if(!options.whaleNextGate&&options.tacticalOptimizer&&complete(best)){
  const candidates=results.filter(r=>complete(r)&&eta(r)<eta(best)-1000).sort((a,b)=>eta(a)-eta(b)).slice(0,4).map(strip);
  notify('Taktička optimizacija');
  try{const r=await request({type:'tactical',result:best,candidates},'tactical-result');if(complete(r??{})&&eta(r)<=eta(best))best={...r,color:'#65e6bc'};}catch{}
 }
 let strategicScan=null,strategicRace=null,strategicOriginal=null,rescuePrevious=null,confirmedStrategy="race";
 if(!options.whaleNextGate&&complete(best)){
  strategicOriginal=best;notify('Strateška pretraga');
  try{
   strategicScan=await request({type:'strategic',result:best},'strategic-result');
   strategicRace=fastestStrategic(best,strategicScan);
   if(strategicRace!==best&&(!useEndurance||strategicScan.budgeted)){if(useEndurance)results.push(best);best={...strategicRace,color:'#65e6bc'};}
  }catch{}
 }
 if(useEndurance&&complete(best)){
  rescuePrevious=previous??null;
  if(previous||!adaptive){
   notify(adaptive?'Adaptive · usporedba GFS':'Endurance · usporedba GFS');
   try{
    const candidates=results.filter(complete).sort((a,b)=>eta(a)-eta(b)).slice(0,6).map(strip);
    const selected=await request({type:'endurance',result:best,candidates,previous,adaptive,strategicScan,legacyBase:strategicOriginal},'endurance-result');
    if(selected?.ok&&selected.result?.path?.length){confirmedStrategy=selected.metadata?.mode??"endurance";best={...selected.result,color:'#65e6bc'};}
   }catch{}
  }
 }
 if(useEndurance&&!best.endurance&&strategicRace&&strategicRace!==best)best={...strategicRace,color:'#65e6bc'};
 if(!options.whaleNextGate&&complete(best)&&firstRouteStall(best,options.boat)){
  notify('Provjera zastoja');
  try{const r=await request({type:'stall-rescue',result:best,previous:rescuePrevious},'stall-rescue-result');if(r?.stallRescue?.status==='adopted')best={...r,color:'#65e6bc'};}catch{}
 }
 if(!complete(best)&&!options.whaleNextGate&&options.avoid&&options.boat?.name!=='Xmas Whale'){
  notify('Obilazak kopna');
  try{const r=await request({type:'coastal-recovery',result:best,alternatives:results.filter(complete).map(strip)},'coastal-recovery-result');if(complete(r??{})&&r.commandAudit?.checked)best=r;}catch{}
 }
 if(!complete(best)&&!options.whaleNextGate)return {ok:false,reason:'Nova ruta nije dovršena do cilja.'};
 notify('Završna provjera naredbi');
 const alternatives=collectRoutes(...results,strategicRace,strategicOriginal,...(strategicScan?.candidates??[]).map(c=>c.result),...(strategicScan?.directCandidates??[]).map(c=>c.result)).filter(r=>r.path!==best.path).map(strip);
 let audited=best.coastalRecovery?.status==='adopted'?best:await request({type:'command-audit',result:best,alternatives,previous:rescuePrevious,history,routeHistory,alertHistory,peerRouteHistory},'command-audit-result');
 if(audited?.path?.length&&options.avoid&&options.boat?.name!=='Xmas Whale'&&audited.coastalRecovery?.status!=='adopted')try{
  const r=await request({type:'coastal-recovery',result:audited,alternatives},'coastal-recovery-result');if(r?.coastalRecovery?.status==='adopted'&&r.commandAudit?.checked)audited=r;
 }catch{}
 if(!complete(audited??{})||!audited.commandAudit?.checked)return {ok:false,reason:'Nova ruta nije prošla završnu provjeru naredbi.'};
 const comparison=await request({type:'monitor-compare',reference,result:audited},'monitor-compare-result');
 return {...comparison,...((comparison.ok||whale)?{candidate:{path:audited.path,partial:false,commandAudit:audited.commandAudit,completedLegs:audited.completedLegs}}:{}),...(useEndurance&&confirmedStrategy!==options.routeStrategy?{strategyFallback:adaptive?'Adaptive nije potvrđen; provjeri odabranu strategiju.':'Endurance nije potvrđen; provjeri odabranu strategiju.'}:{})};
}

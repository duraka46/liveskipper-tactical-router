import {applyGate2Challenger,quickGate2Route,gate2Eligible} from './friday-gate2-71859.js';
let gate2Requested=false;
import {nightBudgetRoute} from './friday-night-budget-71858.js';
let nightBudgetRequested=false;
import {recoverSardiniaRoute} from './sardinia-recovery-71851.js';
import {verifyFinal as verifySardiniaFinal} from './fastest-eta-rank71804.js';
import {manifestWhaleKey} from './whale-release-seed-71835.js';
import {whaleInputKey,cachedWhaleRoute,retainWhaleHistory,whaleHistoryLimit,whalePlanScope,identifyWhalePlan,pinWhalePlan,compactWhalePins,uniqueWhaleSeeds} from './whale-incumbent-71829.js';
const whaleCache=new Map();
import {whaleHorizon} from './whale-ocean-71826.js';
import {coastalFailure,recoverCoastalRoute} from './coastal-recovery-71823.js';
import {solvePureWhaleRoute,pureWhale,onlyTwa} from './whale-pure-twa-71850.js';
import {mountOwnPosition} from './own-position-ui-71781.js';
let ownPosition=null,positionPreparing=false;
import {mountSafeFinish} from './safe-finish-ui-71773.js';
let safeFinishUI=null;
import {collectRoutes} from './route-candidates-71750.js';
import {makeCalibratedWind} from './weather-71745.js';
import {previousManifest} from './gfs-manifest-71799.js';
import {whaleCourseTargets,galapagosSide,northQuality} from './whale-north-gate-71813.js';
import {directedTargets,checkGateDirections} from './gate-direction-71740.js';
import {avgoProtection} from './land-protection-71739.js';
import {loadRegionalLand} from './land-galicia-71749.js';
import {loadNorwayLand,norwayRelevant} from './land-north-71771.js';
import {loadSvalbardLand,svalbardRelevant} from './land-svalbard-71785.js';
import {createPolarCoastPainter} from './map-coast-render-71851.js';
import {loadJakartaLand,jakartaRelevant} from './land-jakarta-71824.js';
import {loadGalapagosLand,galapagosRelevant} from './land-galapagos-71830.js';
import {loadSardiniaContextLand,sardiniaRelevant} from './land-sardinia-71851.js';
const workerFile=o=>{if(sardiniaRelevant(o.start,o.targets))return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true?'./router-worker-sardinia-whale-71851.js':isNewReferenceClass(o.boat)?'./router-worker-sardinia-new-71853.js':'./router-worker-sardinia-coastal-71853.js';if(galapagosRelevant(o.start,o.targets))return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true?'./router-worker-galapagos-whale-71850.js':isNewReferenceClass(o.boat)?'./router-worker-galapagos-new-71853.js':'./router-worker-galapagos-coastal-71853.js';if(jakartaRelevant(o.start,o.targets))return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true?'./router-worker-jakarta-whale-71850.js':isNewReferenceClass(o.boat)?'./router-worker-jakarta-new-71853.js':'./router-worker-jakarta-71853.js';if(isNewReferenceClass(o.boat))return svalbardRelevant(o.start,o.targets)?'./router-worker-new-coastal-71853-svalbard.js':norwayRelevant(o.start,o.targets)?'./router-worker-new-coastal-71853-norway.js':'./router-worker-new-coastal-71853.js';const whale=o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true;return svalbardRelevant(o.start,o.targets)?(whale?'./router-worker-71850-svalbard.js':'./router-worker-coastal-71853-svalbard.js'):norwayRelevant(o.start,o.targets)?(whale?'./router-worker-71850-norway.js':'./router-worker-coastal-71853-norway.js'):(whale?'./router-worker-71850.js':'./router-worker-coastal-71857.js');};
import {gatePositionActive,selectWhaleGatePosition} from './whale-gate-eta-71820.js';
import {evaluateOpportunity} from './route-alert-71833.js';
import {whaleAlertSeedPack} from './whale-alert-seeds-71833.js';
import {ALERT_OFFER_KEY,alertScope,recoverReferenceForecast,compareAlertEta,readOffer,writeOffer,isNewOffer} from './alert-policy-71789.js';
import {finalizeExecutablePlan as finalizeUniversal} from './final-tactics-71853-regional.js';
import {finalizeExecutablePlan as finalizeWhaleFallback} from './final-tactics-71810.js';
const finalizeExecutablePlan=(seed,o,c)=>(o.boat?.name==='Xmas Whale'?finalizeWhaleFallback:finalizeUniversal)(seed,o,c);
import {whaleFullMode,firstGateOptions,firstGatePrefix,sameFirstGate,continueWhaleRoute} from './whale-unified-71811.js';
import {readAlertHistory,saveAlertHistory} from './route-memory-71766.js';
import {olderForecast} from './forecast-order-71766.js';
import {routeHistoryKey} from './route-continuity-71742.js';
import {readPeerCurveHistory} from './peer-curve-history-71780.js';
import {sharedKey,readShared,writeShared,reconcileShared,exactRecords,isSharedEvent,compareSchedule} from './shared-best-71844.js';
import {stableHistoryRecord as routeHistoryRecord,retainStableHistory as retainRouteHistory,stableHistoryLimit} from './stable-history-71761.js';
import {continuityKey,continuityRecord,retainRecord} from './mod70-continuity-71731.js';
import {weather} from './weather-7177.js';
import {compareBoatObservation,sameDisplayedCommand} from './commands-71715.js';
import {searchStrategicRoutes,fastestStrategic} from './strategic-search-71714.js';
import {sourceAt} from './forecast-stability-7172.js';
import {selectEnduranceRoute} from './endurance-select-71718.js';
import {archiveSnapshots,previousSnapshot} from './forecast-cache-7171.js';
import {attachWhaleCommands,recoverWhaleCommands,whaleCheckAfterPlan} from './whale-alert-compare-71796.js';
import {makeRouteReference,readRouteReference} from './route-compare-71714.js';
import {estimatedContinuation} from './route-alert-7170.js';
import {RACE_START_KEY,readRaceStart,initialRaceStart,alertGainThreshold,qualifiesAlert} from './alert-threshold-71778.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {sailAdviceText} from './sail-advice-7179.js';
import {firstRouteStall,rescueStall} from './stall-rescue-71718.js';
import {drawWindBarb} from './wind-barbs-7162.js';
import {loadReference,hasReference} from './reference-714.js';
import {createReferenceQueue} from './reference-guard-7175.js';
import {xmasWhale,newReferenceBoats,isNewReferenceClass,sailAvailable,referenceAvailable,requireReference,canCalculate} from './reference-classes-71798.js';
let referenceBytes=null,referenceState='loading';
import {simplifyModeHolds} from './mode-holds-71841.js';
import {simplifyAngleHolds} from './angle-holds-71843.js';
import {simplifyCoherentHolds} from './coherent-holds-71844.js';
import {safeMicroTactics,microAlreadyChecked,microEligible} from './micro-tactics-71853.js';
import {challengeOpeningTactics} from './opening-tactics-71848.js';
import {routeDiagnostic} from './debug-7165.js';
import {refineTwaHolds} from './twa-holds-716.js';
import {refineSteering,choosePrecisionBaseline} from './precision-716.js';
import {pointValue,target,routingTarget,newGate,gatePassMode,freeAllGates,markSettings} from './gate-settings-78.js';
import {stabilizeRoute,chooseStableRoute} from './stability-716.js';
import {allSailPolars} from './sail-polars-70.js';
import {correctedWind,nightSearch,opponentEstimate} from './performance-716.js';
import {tacticalPerformance} from './tactical-716.js';
import {MIN_SCALE,MAX_SCALE,zoomView,visibleGrid,gridLabel,scaleBar} from './map-view-73.js';
import {routeStats,speedColor,profileIndex,commandChange,commandEnd,commandLabel,headingLabel} from './analytics-7177.js';
import {nearestSegment} from './route-ui-70.js';
import {routeReadout,routeReadoutSource} from './route-readout-71716.js';
import {boats,R,norm,lonNorm,diff,clamp,speed,bestVMG,decodeUV,makeLand,route,distance,bearing,gatePoint,gateFraction,targetPosition,validateManifest,routingConfigs,positionAt,compareSteering,routeRisk,routeAcrossGates,move,compareRoutes,forecastHorizon,signedTWA} from './core-71750.js';
boats.xmaswhale=xmasWhale;
Object.assign(boats,newReferenceBoats);
const fmtCommand=t=>new Date(t).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const $=id=>document.getElementById(id), base='https://storage.googleapis.com/liveskipper-data/forecast/', fmt=t=>new Date(t).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}), num=(x,d=1)=>Number(x).toFixed(d), coord=(p)=>num(p.lat,4)+', '+num(p.lon,4);
const raceId=new URLSearchParams(location.search).get('race')||'default';
const alertSchedule=globalThis.LSAlertDock,alertStorage=(()=>{try{return localStorage}catch{return null}})();let monitorMinutes=alertSchedule.read(alertStorage);
const monitorIntervalLabel=()=>{const el=$('monitorIntervalText');if(el)el.textContent=monitorMinutes+' min';};
const whaleGateActive=()=>selectedBoat().name==='Xmas Whale'&&selectedBoat().referenceOnly===true&&$('whaleNextGate').checked&&points.map(routingTarget)[0]?.type==='gate';
const activeRoutingTargets=()=>{const a=whaleCourseTargets(points.map(routingTarget),selectedBoat());return whaleGateActive()?a.slice(0,1):a;};
const whaleFollow=()=>{const a=whaleCourseTargets(points.map(routingTarget),selectedBoat()),m=markSettings(points);return whaleFirstScope()&&a.length>1&&m[0]?.passMode==='line'&&(!a[0].approachSide||galapagosSide(a[0]))?{target:a[1],setting:m[1]}:undefined;};
const whaleFirstScope=()=>selectedBoat().name==='Xmas Whale'&&selectedBoat().referenceOnly===true&&activeRoutingTargets()[0]?.type==='gate';
const enduranceEnabled=()=> !whaleGateActive()&&['endurance','adaptive'].includes($('routeStrategy').value);
const racePrefix=raceId==='default'?'':'lsrace:'+raceId+':';
const raceStorage={getItem:k=>localStorage.getItem(racePrefix+k),setItem:(k,v)=>localStorage.setItem(racePrefix+k,v),removeItem:k=>localStorage.removeItem(racePrefix+k)};
let savedRace=null;try{savedRace=JSON.parse(raceStorage.getItem('ls-snapshot-51')||'null')}catch{}
const whalePinKey='ls-whale-pinned-71829';
let whalePinned=[];try{const a=JSON.parse(raceStorage.getItem(whalePinKey)||'[]');if(Array.isArray(a))whalePinned=a.filter(r=>identifyWhalePlan(r)).slice(0,4);}catch{}
for(const r of savedRace?.routeOptions??[])whalePinned=pinWhalePlan(whalePinned,r);
function preserveWhale(r){
 if(!identifyWhalePlan(r))return;
 whalePinned=pinWhalePlan(whalePinned,r);
 try{raceStorage.setItem(whalePinKey,JSON.stringify(compactWhalePins(whalePinned)));}catch{}
}
let routeDebugContext=null,manualTiming=null,sharedSyncBusy=false,sharedSyncPending=false;
let continuityHistory=[];try{const h=JSON.parse(raceStorage.getItem(continuityKey)||'[]');if(Array.isArray(h))continuityHistory=h.slice(0,3);}catch{}
function addContinuityRecord(record){
 if(!record)return false;
 continuityHistory=retainRecord(continuityHistory,record);
 try{raceStorage.setItem(continuityKey,JSON.stringify(continuityHistory));}catch{}
 return true;
}
let alertHistory=readAlertHistory(raceStorage);
let routeHistory=[];try{const h=JSON.parse(raceStorage.getItem(routeHistoryKey)||'[]');if(Array.isArray(h))routeHistory=h.slice(0,h[0]?.boat==='Xmas Whale'?whaleHistoryLimit:stableHistoryLimit);}catch{}
function compatiblePeerHistory(opts){try{return readPeerCurveHistory(localStorage,racePrefix+routeHistoryKey,routeHistory,opts);}catch{return [];}}
// A finished calculation on another card may arrive while ours is running.
async function reconcileCurrentShared(){
 if(sharedSyncBusy){sharedSyncPending=true;return;}
 const ctx=routeDebugContext,b=routeOptions[0];
 if(routing||positionPreparing||loading||!ctx||b?.nightBudget||b?.gate2Challenger?.status==='adopted'||!b?.commandAudit?.checked||b.partial||activeRoute!==0||routeStale||routeForecast!==forecastKey(manifest)||path!==b.path||!referenceRoutingReady())return;
 const o=ctx.options;if(pureWhale(o)||gatePositionActive(o)||o.avoid&&!land)return;const k=sharedKey(o,ctx.manifest,ctx.calibration),record=readShared(localStorage,k);
 if(!record||compareSchedule(record,b)>=0)return;
 sharedSyncBusy=true;
 const unchanged=()=>!routing&&!positionPreparing&&!loading&&routeDebugContext===ctx&&routeOptions[0]===b&&activeRoute===0&&path===b.path&&!routeStale&&routeForecast===forecastKey(manifest);
 try{
  const candidate=await reconcileShared(b,{...o,wind:makeCalibratedWind(ctx.manifest,ctx.frames,ctx.calibration),land:o.avoid?land:null,cancel:()=>!unchanged()},[record]);
  if(candidate===b||!unchanged()||o.avoid&&!land||whaleFullMode(o)&&!sameFirstGate(candidate,firstGatePrefix(b,o)))return;
  safeFinishUI?.clear();routeOptions=[{...candidate,...(o.whaleNextGate?{whaleNextGate:candidate.whaleNextGate??b.whaleNextGate??{status:'verified'}}:{}),color:altColors[0]}];selectRoute(0);
  rememberAlertPlan(routeOptions[0],o.targets);saveRaceSnapshot();
  $('progress').textContent=candidate.sharedBest.equalEta?'Isti ETA · ujednačeni raspored iz zajedničke memorije.':'Brža potvrđena ruta iz zajedničke memorije · −'+comparisonDuration(candidate.sharedBest.savedMs)+' ETA.';
  writeShared(localStorage,k,candidate,o);setTimeout(()=>safeFinishUI?.start(),0);
 }catch{}finally{sharedSyncBusy=false;if(sharedSyncPending){sharedSyncPending=false;setTimeout(reconcileCurrentShared,0);}}
}
window.addEventListener('storage',e=>{if(isSharedEvent(e.key)&&e.newValue)setTimeout(reconcileCurrentShared,0);});
function retainPriorWhaleGate(result,targets,boat){
 if(boat?.name!=='Xmas Whale'||!result?.commandAudit?.checked||targets[0]?.type!=='gate')return;
 const ix=result.path.findIndex(p=>p.finished&&p.leg===0);if(ix<1)return;
 const path=result.path.slice(0,ix+1),candidate={...result,path,partial:false,completedLegs:1,remaining:0};
 try{if(makeRouteReference(candidate,targets.slice(0,1)))addRouteHistory(routeHistoryRecord(candidate,targets.slice(0,1),boat));}catch{}
}
function addRouteHistory(record){
 if(!record)return false;
 routeHistory=record.boat==='Xmas Whale'?retainWhaleHistory(routeHistory,record):retainRouteHistory(routeHistory,record);
 try{raceStorage.setItem(routeHistoryKey,JSON.stringify(routeHistory));}catch{}
 return true;
}
// Separate, per-race fixed-path reference. It survives invalidating the
// displayed route when position, time, boat or forecast inputs change.
const compareKey='ls-route-reference-7168';
let comparisonReference=null,comparisonStorageOK=true,monitorReady=false,monitorPending=false,monitorWorker=null,monitorCancel=null,lastMonitorCheck=null,lastMonitorAlert=null,lastDockAlertGain=null,manualElsewhere=false;
const alertDismissKey='ls-route-alert-dismissed-71759';
let dismissedAlert=null,lastOffer=readOffer(raceStorage);
try{dismissedAlert=globalThis.LSAlertDock.readDismissal(raceStorage,alertDismissKey)}catch{}
const planModelKey='ls-route-alert-model-7170';
let planModel=null;try{planModel=raceStorage.getItem(planModelKey)}catch{}
function readStoredComparison(){
 try{const raw=JSON.parse(raceStorage.getItem(compareKey)||'null'),ref=readRouteReference(raw);
  if(!ref)return null;
  const forecast=recoverReferenceForecast({...ref,alertForecast:raw.alertForecast},savedRace);
  const whaleCommands=recoverWhaleCommands(ref,raw,savedRace,[...routeHistory,...alertHistory]);
  return {...ref,...(whaleCommands?{whaleCommands}:{}),alertForecast:forecast,alertIdentity:typeof raw.alertIdentity==='string'?raw.alertIdentity:null,alertModel:typeof raw.alertModel==='string'?raw.alertModel:null};
 }catch{return null;}
}
comparisonReference=readStoredComparison();
if(comparisonReference?.alertModel)planModel=comparisonReference.alertModel;
function saveComparisonReference(reference){
 if(!reference)return false;
 comparisonReference=reference;
 try{raceStorage.setItem(compareKey,JSON.stringify(reference));comparisonStorageOK=true}catch{comparisonStorageOK=false}
 return true;
}
if(!comparisonReference&&savedRace?.points?.length&&savedRace.physicsVersion===716){
 try{const saved=savedRace.routeOptions?.[savedRace.activeRoute??0]||savedRace.routeOptions?.[0];
  const migrated=makeRouteReference(saved,savedRace.points.map(routingTarget));
  if(migrated)saveComparisonReference({...migrated,alertForecast:recoverReferenceForecast(migrated,savedRace)});
 }catch{}
}
// This clock is separate from route departure, which is updated on every refresh.
let raceAlertStart=null;try{raceAlertStart=readRaceStart(JSON.parse(raceStorage.getItem(RACE_START_KEY)||'null'));}catch{}
function rememberAlertRaceStart(departure){
 const next=initialRaceStart(raceAlertStart,[comparisonReference,...routeHistory,...continuityHistory,...(Array.isArray(savedRace?.routeOptions)?savedRace.routeOptions:[])],departure);
 if(!next||raceAlertStart)return;
 raceAlertStart=next;try{raceStorage.setItem(RACE_START_KEY,JSON.stringify(next));}catch{}
 renderAlertRaceStart();
}
function renderAlertRaceStart(){
 const input=$('alertRaceStart'),hint=$('alertRaceStartHint');
 if(!input||!hint)return;
 if(raceAlertStart){
  const d=new Date(raceAlertStart.time);input.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19);
  hint.textContent=raceAlertStart.source==='manual'?'Spremljen službeni start regate.':'Procjena iz prvog dostupnog plana. Ispravi ako se razlikuje od službenog starta.';
 }else{input.value='';hint.textContent='Ako ne uneseš start, sprema se vrijeme prvog izračuna.';}
}
const currentAlertThreshold=()=>alertGainThreshold(raceAlertStart);
function syncAlertThreshold(){
 const threshold=currentAlertThreshold(),el=$('alertCurrentThreshold');
 if(el)el.textContent=threshold/1000+' s';
 if(lastDockAlertGain!==null&&lastDockAlertGain<threshold){clearRouteAlert();lastMonitorAlert=null;alertStatus('Prag obavijesti '+threshold/1000+' s · prethodna ušteda ispod praga.');}
 return threshold;
}
const comparisonDuration=ms=>{const s=Math.round(Math.abs(ms)/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+' h ':'')+(m?m+' min ':'')+(s%60)+' s'};
const alertStatus=s=>{const el=$('alertMonitorStatus');if(el.textContent===s)return;el.textContent=s;if(parent!==window)parent.postMessage({type:'ls-monitor-status',race:raceId,status:s},location.origin)};
function physicsSignature(){
 return JSON.stringify([$('boat').value,$('sailChoice').value,Number($('simulationSpeed').value),settings.windFactor,settings.windOffset,settings.speedFactor,!!referenceBytes]);
}
function clearRouteAlert(){
 lastDockAlertGain=null;
 $('routeAlert').hidden=true;
 if(parent!==window)parent.postMessage({type:'ls-route-alert',race:raceId,active:false},location.origin);
}
function dismissRouteAlert(){
 if(manifest&&comparisonReference)dismissedAlert=globalThis.LSAlertDock.writeDismissal(raceStorage,alertDismissKey,forecastKey(manifest),comparisonReference.createdAt);
 clearRouteAlert();
 alertStatus('Obavijest zatvorena · praćenje se nastavlja.');
}
function cancelMonitor(){
 const cancel=monitorCancel;if(cancel)cancel();
}
function rememberAlertPlan(result,targets){
 if(whaleFirstScope()&&targets.length>1){
  const first=firstGatePrefix(result,{targets});
  if(!first)return;
  result=first;targets=targets.slice(0,1);
 }
 let reference=makeRouteReference(result,targets);
 if(!reference)return;
 const previousReference=comparisonReference;
 if(whaleFirstScope())reference=attachWhaleCommands(reference,result,targets,selectedBoat());
 const identity=ownPosition?.identity();
 reference.alertForecast=forecastKey(manifest);
 reference.alertIdentity=identity?JSON.stringify([identity.race,identity.nick]):null;
 try{addContinuityRecord(continuityRecord(result,targets,selectedBoat()));if(result.alternativeHistoryRecord)addRouteHistory(result.alternativeHistoryRecord);addRouteHistory(routeHistoryRecord(result,targets,selectedBoat()));}catch{}
 planModel=physicsSignature();reference.alertModel=planModel;cancelMonitor();saveComparisonReference(reference);
 try{raceStorage.setItem(planModelKey,planModel)}catch{}
 lastMonitorCheck=whaleFirstScope()?whaleCheckAfterPlan(lastMonitorCheck,previousReference,reference,Date.now()):{forecast:forecastKey(manifest),planId:reference.createdAt,time:Date.now()};
 lastMonitorAlert=null;clearRouteAlert();alertStatus('Plan spremljen · automatska provjera svakih '+monitorMinutes+' min.');
}
function showRouteAlert(result,estimate,forecast,reference){
 const now=Date.now(),delta=result.deltaMs,threshold=alertGainThreshold(raceAlertStart,now),scope=alertScope(reference,planModel);
 if(!qualifiesAlert(result,threshold))return false;
 // Re-read storage in case another window already reported this exact offer.
 const stored=readOffer(raceStorage);if(stored)lastOffer=stored;
 if(!isNewOffer(result,lastOffer,forecast,scope,threshold))return false;
 const legacyDismissal=!lastOffer&&globalThis.LSAlertDock.isDismissed(dismissedAlert,forecast,reference.createdAt);
 lastOffer=writeOffer(raceStorage,result,forecast,scope,now);
 if(legacyDismissal)return false;
 lastDockAlertGain=delta;
 lastMonitorAlert={forecast,planId:reference.createdAt,time:now,delta};
 const title=whaleFirstScope()?'Moguća brža ruta do gatea':'Moguća brža ruta',message=(whaleFirstScope()?'Do sljedećeg gatea · ':'')+'Ušteda: '+comparisonDuration(delta)+' · prethodna '+fmtCommand(result.oldEta)+' → nova '+fmtCommand(result.newEta)+'.'+(result.strategyFallback?' '+result.strategyFallback:'');
 $('routeAlertTitle').textContent=title;
 $('routeAlertGain').textContent=message;
 $('routeAlertNote').textContent=estimate.estimated?'Pozicija procijenjena prema spremljenom planu ('+fmt(estimate.departure)+'). Unesi stvarne koordinate i ponovno izračunaj.':'Planirani polazak '+fmt(estimate.departure)+'. Provjeri koordinate i ponovno izračunaj.';
 $('routeAlert').hidden=false;
 if(parent!==window)parent.postMessage({type:'ls-route-alert',race:raceId,active:true,gain:message,time:now},location.origin);
 try{
   if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
    const n=new Notification('LiveSkipper · '+title,{body:message+' Provjeri stvarnu poziciju broda.',tag:'liveskipper-route-'+raceId});
    n.onclick=()=>{window.focus();n.close()};
   }
 }catch{}
 return true;
}
function workerOpportunity(payload){
 return new Promise(resolve=>{
  let worker,finished=false,rejectPending=null,sequence=0;
  const cancel=()=>finish({cancelled:true});
  const finish=r=>{
   if(finished)return;finished=true;
   const reject=rejectPending;rejectPending=null;reject?.(Error('Pozadinska provjera zaustavljena.'));
   worker?.terminate();if(monitorCancel===cancel){monitorWorker=null;monitorCancel=null;}resolve(r);
  };
  // Own the cancellation slot before fetching an archived forecast. No
  // stale background worker can begin after a manual calculation starts.
  monitorCancel=cancel;
  const request=(m,expected)=>new Promise((yes,no)=>{
   if(finished)return no(Error('Pozadinska provjera zaustavljena.'));
   const id=++sequence;rejectPending=no;
   worker.onmessage=({data:d})=>{
    if(d.type==='progress')return;
    if(d.type==='error'){rejectPending=null;no(Error(d.message));return;}
    if(d.type===expected){rejectPending=null;yes(d.result);}
   };
   worker.onerror=e=>finish({ok:false,reason:e.message||'Pozadinski radnik nije dostupan.'});
   worker.onmessageerror=()=>finish({ok:false,reason:'Nečitljiv odgovor pozadinskog radnika.'});
   try{worker.postMessage({...m,id});}catch(e){rejectPending=null;no(e);}
  });
  (async()=>{
   const previous=['endurance','adaptive'].includes(payload.options.routeStrategy)?await getEndurancePrevious(payload):null;
   if(finished)return;
   if(coastPreparing||routing||manualElsewhere||!$('monitorAlerts').checked||payload.forecast!==forecastKey(manifest)||payload.reference!==comparisonReference||payload.signature!==monitorSignature())return finish({cancelled:true});
   worker=new Worker(new URL(workerFile(payload.options),import.meta.url),{type:'module'});
   monitorWorker=worker;
   const result=await evaluateOpportunity(request,{...payload,previous},phase=>{if(!finished)alertStatus('Pozadinska provjera · '+phase+'…');});
   finish(result);
  })().catch(e=>finish({ok:false,reason:e.message}));
 });
}
function monitorSignature(){
 return JSON.stringify([physicsSignature(),...['routeStrategy','quality','step','horizon','steeringMode'].map(id=>$(id).value),...['avoid','tacticalOptimizer','raceOptimizer'].map(id=>$(id).checked),activeRoutingTargets(),whaleGateActive(),whaleFollow()]);
}
function monitorContext(){
 if(!monitorReady||!referenceRoutingReady()||!$('monitorAlerts').checked||routing||positionPreparing||manualElsewhere||loading||!manifest||$('weatherStatus').classList.contains('error')||!comparisonReference||typeof Worker==='undefined')return null;
 const forecast=forecastKey(manifest),reference=comparisonReference,now=Date.now();
 const identity=ownPosition?.identity();
 if(reference.alertIdentity&&(!identity||reference.alertIdentity!==JSON.stringify([identity.race,identity.nick]))){alertStatus('Odabran je drugi brod · izračunaj novu rutu.');return null;}
 if(planModel&&planModel!==physicsSignature()){alertStatus('Brod ili postavke su promijenjeni · izračunaj novu rutu.');return null}
 const currentTargets=whaleFirstScope()?activeRoutingTargets().slice(0,1):activeRoutingTargets(),estimate=estimatedContinuation(reference,now,currentTargets);
 if(!estimate){alertStatus(now>=reference.path.at(-1).time?'Planirano vrijeme dolaska je prošlo. Izračunaj novu rutu.':'Oznake nisu usklađene sa spremljenim planom.');return null}
 if(!alertSchedule.due(lastMonitorCheck,now,forecast,reference.createdAt,monitorMinutes))return null;
 const avoid=$('avoid').checked,departure=estimate.departure,limit=Date.parse(manifest.steps.at(-1).valid_time);
 if(departure<Date.parse(manifest.steps[0].valid_time)||departure>=limit||avoid&&!land)return null;
 const options={start:estimate.start,targets:whaleFirstScope()?currentTargets:directedTargets(estimate.targets),...(whaleFirstScope()?{markSettings:markSettings(points.slice(0,1))}:{}),departure,routeStrategy:whaleFirstScope()?'race':$('routeStrategy').value,...(whaleFirstScope()?{whaleNextGate:true,whaleFollow:whaleFollow()}:{}),quality:$('quality').value,boat:selectedBoat(),steeringMode:pureWhale({boat:selectedBoat()})?'twa':$('steeringMode').value,step:Number($('step').value),tacticalOptimizer:$('tacticalOptimizer').checked,avoid,maxTime:whaleHorizon(departure,limit,Number($('horizon').value),selectedBoat())};
 const config={quality:$('quality').value,race:$('raceOptimizer').checked};
 return {reference,forecast,estimate,options,config,manifest,frames,calibration:{...settings},referenceBytes,history:options.boat.name==='MOD70'?continuityHistory:[],routeHistory,alertHistory,peerRouteHistory:compatiblePeerHistory(options),signature:monitorSignature()};
}
async function runMonitor(){
 const context=monitorContext();if(!context)return;
 const {reference,forecast,estimate}=context,whale=context.options.whaleNextGate===true;
 const check={forecast,planId:reference.createdAt,time:Date.now()};
 if(!whale)lastMonitorCheck=check;
 alertStatus('Provjeravam moguću bržu rutu u pozadini…');
 const result=await workerOpportunity(context);
 if(result.cancelled)return;
 if(!$('monitorAlerts').checked||routing||reference!==comparisonReference||forecast!==forecastKey(manifest)||context.signature!==monitorSignature()){if(!whale)lastMonitorCheck=null;return;}
 if(whale)lastMonitorCheck=check;
 if(result.ok){
   // Commit only a verified candidate from the still-current background job.
   // Storage is independent of the displayed/manual reference route and of
   // dismissing the notification; an alert can never silently steer the boat.
   if(result.deltaMs>0&&result.candidate){const saved=saveAlertHistory(raceStorage,alertHistory,result.candidate,context.options);alertHistory=saved.history;}
   const compared=compareAlertEta(result,reference,forecast),threshold=syncAlertThreshold(),qualifies=qualifiesAlert(compared,threshold);
   if(!qualifies){clearRouteAlert();lastMonitorAlert=null;}
   else if(!showRouteAlert(compared,estimate,forecast,reference)){alertStatus('Zadnja provjera '+fmt(Date.now())+' · ista ili nedovoljno bolja već prijavljena ruta; praćenje se nastavlja.');return;}
   alertStatus('Zadnja provjera '+fmt(Date.now())+' · '+(qualifies?'pronađena moguća brža ruta.':'nema potvrđene uštede ≥ '+threshold/1000+' s.'));
 }else{
   clearRouteAlert();
   if(whale&&result.candidate){const saved=saveAlertHistory(raceStorage,alertHistory,result.candidate,context.options);alertHistory=saved.history;}
   alertStatus('Zadnja provjera '+fmt(Date.now())+' · '+(whale&&result.reason?result.reason:'usporedba nije potvrđena.'));
 }
}
async function maybeMonitor(){
 syncAlertThreshold();
 if(monitorPending||!monitorContext())return;
 monitorPending=true;
 try{
   if(navigator.locks?.request)await navigator.locks.request('liveskipper-route-alert-7170',{ifAvailable:true},async lock=>{if(lock)await runMonitor()});
   else if(parent!==window&&typeof parent.lsMonitorLease==='function'){
     if(parent.lsMonitorLease(raceId,window,false)){try{await runMonitor()}finally{parent.lsMonitorLease(raceId,window,true)}}
   }else await runMonitor();
 }catch(e){console.warn('Provjera brže rute:',e)}
 finally{monitorPending=false}
}
// A second browser window may recalculate the same race. Cancel any job
// still comparing against the superseded reference; do not change its map.
window.addEventListener('storage',e=>{
 if(e.key===racePrefix+ALERT_OFFER_KEY){lastOffer=readOffer(raceStorage);return;}
 if(e.key===racePrefix+planModelKey){if(!comparisonReference?.alertModel)planModel=e.newValue;return;}
 if(e.key!==racePrefix+compareKey)return;
 const next=readStoredComparison();
 if(next?.createdAt===comparisonReference?.createdAt)return;
 cancelMonitor();clearRouteAlert();lastMonitorCheck=whaleFirstScope()?whaleCheckAfterPlan(lastMonitorCheck,comparisonReference,next,Date.now()):null;comparisonReference=next;lastMonitorAlert=null;
 try{planModel=next?.alertModel??raceStorage.getItem(planModelKey)}catch{}
 alertStatus(next?'Plan za usporedbu ažuriran u drugom prozoru.':'Nema spremljenog plana za usporedbu.');
});
function refreshNotificationButton(){
 const b=$('desktopAlerts');
 if(typeof Notification==='undefined'){b.disabled=true;b.textContent='Obavijesti preglednika nisu dostupne';return}
 b.disabled=Notification.permission==='granted';b.textContent=Notification.permission==='granted'?'Obavijesti na računalu uključene':'Uključi obavijesti na računalu';
 if(Notification.permission==='denied')b.title='Dopusti obavijesti za ovu stranicu u postavkama preglednika.';
}

let manifest=null,frames=[],land=null,loading=false,routing=false,stop=false,path=[],iso=[],mode=null,points=[{lat:'',lon:''}],center={lat:38,lon:14},scale=44,drag=null,viewTime=0,liveTime=true,routeForecast=null,hover=null,lastChecked=0,nextCheck=0,routeStale=false,playTimer=null,routeQuality="standard",profileHover=null,routeOptions=[],activeRoute=-1,places=[];
let previousForecast=null,previousLoading=false,routeWorker=null,workerReject=null,recalcPending=false,measurePoints=[],probe=null,lastRunConfig=null;
let settings={windFactor:1,windOffset:0,speedFactor:1},opponents={};try{Object.assign(settings,JSON.parse(raceStorage.getItem('ls-calibration')||'{}'));opponents=JSON.parse(raceStorage.getItem('ls-opponents')||'{}')}catch{}
const map=$('map'), ctx=map.getContext('2d'), polarCanvas=$('polar'),pc=polarCanvas.getContext('2d');let W=0,H=0;
function valid(p){return Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180}
function read(id){let q=$(id).value;return q.trim()===''?NaN:Number(q)}
function start(){return ownPosition?.activeStart()??{lat:read('sLat'),lon:read('sLon')}}
function validTarget(p){return p.type==='gate'?valid(p.a)&&valid(p.b)&&distance(p.a,p.b)>.001:valid(p)}
function routePoints(){return points.map(target).flatMap(p=>p.type==='gate'?[p.a,p.b]:[p]).filter(valid)}

function referenceRoutingReady(){return referenceState==='ready'&&!!referenceBytes&&referenceAvailable(selectedBoat())}
function updateRoutingAvailability(){
 const gate2=$('gate2Quick');if(gate2){gate2.hidden=manifest?.run_id!=='2027010200'||selectedBoat().name!=='VOR65';gate2.disabled=routing||loading||coastPreparing||positionPreparing||!referenceRoutingReady();}
 const budget=$('nightBudget');if(budget){budget.hidden=Date.now()>=Date.parse('2027-01-02T07:30:00Z')||manifest?.run_id!=='2027010118';budget.disabled=routing||loading||coastPreparing||positionPreparing||!referenceRoutingReady();}
 $('calculate').disabled=!canCalculate({forecast:manifest,loading,routing:routing||positionPreparing,referenceState,referenceBytes,boat:selectedBoat()});
 $('nightRun').disabled=!referenceRoutingReady();
}
function selectedBoat(){let key=$("boat").value,b=boats[key]||boats.class40,tables=allSailPolars[key]||{},sail=$("sailChoice").value;return {...b,polar:tables[sail]||b.polar,sail:sailAvailable(b,tables,sail)?sail:"auto",speedFactor:settings.speedFactor,simulationSpeed:Number($("simulationSpeed").value)||1}}
function updatePolarMeta(){const b=selectedBoat();const notice=$('manualSailNotice');if(notice){notice.hidden=b.sail==='auto';notice.textContent=b.sail==='auto'?'':'Ručno jedro: '+b.sail+' · postavke';}$('boatMeta').textContent=(referenceRoutingReady()?'WASM · ':'WASM potreban · ')+(b.sail==='auto'?'Auto Sail':b.sail)+(b.speedFactor!==1?' · faktor brzine '+b.speedFactor:'');}
function updateBoat(preferred=$('sailChoice').value){
 const key=$('boat').value, base=boats[key]||boats.class40, select=$('sailChoice'), tables=allSailPolars[key]||{};
 document.querySelector('label[for="sailChoice"]').textContent=base.name+' · jedro i način vožnje';
 select.replaceChildren(new Option('Auto Sail · globalna polara','auto'));
 for(const name of base.sails){const available=sailAvailable(base,tables,name), option=new Option(name+(available?'':' · nema polare'),name);option.disabled=!available;select.add(option)}
 select.value=sailAvailable(base,tables,preferred)?preferred:'auto';
 let b=selectedBoat();$('whaleGatePanel').hidden=b.name!=='Xmas Whale';const steer=$('steeringMode');steer.value=pureWhale({boat:b})?'twa':'auto';const whale=pureWhale({boat:b}),steerLabel=document.querySelector('label[for=routeStrategy]'),strategy=$('routeStrategy');if(steerLabel)steerLabel.title=whale?'Xmas Whale: isključivo zaključani TWA · najraniji potvrđeni ETA.':'Smart Steering (automatski HDG/TWA) ostaje aktivan u svim načinima';strategy.disabled=whale;if(whale)strategy.value='race';$('boatTag').textContent=b.name+(whale?' · TWA LOCK':'');updatePolarMeta();$('sails').textContent='Jedra: '+b.sails.join(' · ')+'';
}
function persist(){try{raceStorage.setItem('lsrouter',JSON.stringify({start:{lat:$('sLat').value,lon:$('sLon').value},points,boat:$("boat").value,quality:$("quality").value,steeringMode:$('steeringMode').value,step:$('step').value,horizon:$('horizon').value,avoid:$('avoid').checked,alternatives:$('alternatives').checked,monitorAlerts:$('monitorAlerts').checked}))}catch{}}
if(raceId!=='default'&&!savedRace&&!raceStorage.getItem('lsrouter')){ $('sLat').value=''; $('sLon').value=''; $('monitorAlerts').checked=true; points=[{lat:'',lon:''}]; }
try{let s=JSON.parse(raceStorage.getItem('lsrouter'));if(s){$('sLat').value=s.start.lat;$('sLon').value=s.start.lon;points=s.points.length?s.points:points;$('step').value=s.step;if(['0','24','48','72','168','384'].includes(String(s.horizon)))$('horizon').value=String(s.horizon)==='0'?'384':String(s.horizon);if(boats[s.boat])$('boat').value=s.boat;$('steeringMode').value='auto';if(['adaptive','fast','standard','fine','max'].includes(s.quality))$('quality').value=s.quality;$('avoid').checked=s.avoid;if(typeof s.alternatives==='boolean')$('alternatives').checked=s.alternatives;if(typeof s.monitorAlerts==='boolean')$('monitorAlerts').checked=s.monitorAlerts;let a=start();if(valid(a))center=a}}catch{}
try{if(!raceStorage.getItem('lsrouter-precision-v6')){$('quality').value='max';$('step').value='15';raceStorage.setItem('lsrouter-precision-v6','1');persist()}}catch{}
try{if(!raceStorage.getItem('lsrouter-adaptive-v10')){$('quality').value='adaptive';raceStorage.setItem('lsrouter-adaptive-v10','1');persist()}}catch{}
function qualityLabel(){let q=$('quality').value;let n=routingConfigs[q].beam;$('qualityHint').textContent=q==='adaptive'?'Turbo: 2–30 min / 6–12° automatski; kraći koraci uz kopno i gateove; do 3 područja prolaza, 5 kad je iduća oznaka blizu. Zanemaruje ručni korak.': 'Do '+n+' kandidata po izokroni'+(q==='max'?' · prvo brza ruta, zatim preciziranje (može dugo trajati)':'')};$('quality').onchange=()=>{qualityLabel();invalidate()};qualityLabel();
$('steeringMode').onchange=()=>{invalidate();persist()};
$('boat').onchange=()=>{updateBoat('auto');invalidate();drawPolar()};updateBoat();
function invalidate(){preserveWhale(routeOptions[0]);safeFinishUI?.clear();if($('finishReturnFastest'))$('finishReturnFastest').hidden=true;cancelMonitor();clearRouteAlert();if(routing)cancelRouting();recalcPending=false;lastRunConfig=null;profileHover=null;path=[];iso=[];routeOptions=[];activeRoute=-1;renderRouteOptions();routeForecast=null;routeStale=false;hideRouteTip();showResults();persist();draw()}
function renderPoints(){const p=$('points');p.replaceChildren();points.forEach((v,i)=>{
 let isGate=v.type==='gate',isFinish=i===points.length-1,el=document.createElement('div');el.className='point'+(isGate?' gate-point':'');
 let title=isFinish?(isGate?'Ciljni gate':'Cilj'):v.role==='start'?'Startni gate':isGate?'Gate '+(i+1):'Waypoint '+(i+1);
 el.innerHTML='<div class="point-head"><b>'+title+'</b><div class="point-tools"><button data-act="up" aria-label="Pomakni ranije">↑</button><button data-act="down" aria-label="Pomakni kasnije">↓</button><button data-act="delete" aria-label="Izbriši oznaku">✕</button></div></div>';
 if(typeof v.name==='string'&&v.name.trim())el.querySelector('.point-head b').textContent=title+' · '+v.name;
 let controls=el.querySelector('.point-tools');controls.children[0].disabled=i===0||isFinish||points[i-1]?.role==='start';controls.children[1].disabled=isFinish||v.role==='start'||i===points.length-2;controls.children[2].onclick=()=>{points.splice(i,1);if(isFinish||!points.length)points.push({lat:'',lon:''});setMode(null);renderPoints();invalidate()};controls.children[0].onclick=()=>{[points[i-1],points[i]]=[points[i],points[i-1]];renderPoints();invalidate()};controls.children[1].onclick=()=>{[points[i+1],points[i]]=[points[i],points[i+1]];renderPoints();invalidate()};
 function coordsRow(obj,end){let row=document.createElement('div');row.className='coord-row';if(end)row.innerHTML='<div class="gate-coordinate-label">'+end.toUpperCase()+' · kraj linije</div>';let inputs=document.createElement('div');inputs.className='coords';for(let key of ['lat','lon']){let input=document.createElement('input');input.type='number';input.step='any';input.min=key==='lat'?-89:-180;input.max=key==='lat'?89:180;input.placeholder=key==='lat'?'Latituda':'Longituda';input.setAttribute('aria-label',(end?end.toUpperCase()+' ':'')+(key==='lat'?'Latituda':'Longituda')+' '+title);input.value=obj[key]??'';input.oninput=()=>{obj[key]=input.value;invalidate()};inputs.append(input)}row.append(inputs);let mapButton=document.createElement('button');mapButton.className='secondary full';mapButton.textContent=end?'⌖ Postavi kraj '+end.toUpperCase():'⌖ Odaberi na karti';mapButton.onclick=()=>setMode(end?{i,end}:i);row.append(mapButton);el.append(row)}
 if(isGate){coordsRow(v.a,'a');coordsRow(v.b,'b');let sel=document.createElement('select');sel.setAttribute('aria-label','Način prolaska gatea');for(let [value,label] of [['line','Slobodan prolaz A–B (najbrža ruta)'],['a','Točno do bove A (fiksna točka)'],['b','Točno do bove B (fiksna točka)']])sel.add(new Option(label,value));sel.value=gatePassMode(v);let note=document.createElement('div');note.className='hint';let update=()=>{note.textContent=gatePassMode(v)==='line'?'Cijela linija dostupna za prolaz.':'Fiksna bova: ruter ne može birati drugi dio linije.';};update();sel.onchange=()=>{v.passMode=sel.value;update();updateFreeGateButton();invalidate()};el.append(sel,note)}else coordsRow(v,null);p.append(el);
 });updateFreeGateButton();$('goalType').textContent=points.at(-1)?.type==='gate'?'Promijeni cilj u točku':'Postavi cilj kao gate';
}
function updateFreeGateButton(){const gates=points.filter(p=>p.type==='gate'),fixed=gates.filter(p=>gatePassMode(p)!=='line').length;const btn=$('allFreeGates');btn.disabled=!fixed;btn.textContent=fixed?'Svi gateovi: slobodan prolaz ('+fixed+' fiksnih)':'Svi gateovi: slobodan prolaz';btn.hidden=!gates.length;}
$('allFreeGates').onclick=()=>{if(freeAllGates(points)){renderPoints();invalidate();$('progress').textContent='Svi gateovi koriste cijelu liniju A–B. Izračunaj novu rutu.';}};
function setMode(m){hideRouteTip();mode=m;$('mapMode').hidden=m===null;$('mapMode').textContent=m==='measure'?'Klikni dvije točke za mjerenje':m==='vmg'?'Klikni lokaciju za najbolji VMG':m==='start'?'Klikni na poziciju broda':m&&typeof m==='object'?'Klikni kraj '+m.end.toUpperCase()+' gatea':'Klikni na waypoint';map.style.cursor=m===null?'grab':'crosshair'}
$('add').onclick=()=>{let i=Math.max(0,points.length-1);points.splice(i,0,{lat:'',lon:''});renderPoints();setMode(i);invalidate()};
$('addStartGate').onclick=()=>{if(points[0]?.role==='start'){setMode({i:0,end:'a'});return}points.unshift(newGate('start'));renderPoints();setMode({i:0,end:'a'});invalidate()};
$('addGate').onclick=()=>{let i=Math.max(0,points.length-1);points.splice(i,0,newGate('via'));renderPoints();setMode({i,end:'a'});invalidate()};
$('goalType').onclick=()=>{let i=points.length-1,v=points[i];if(v.type==='gate')points[i]={lat:v.a.lat,lon:v.a.lon};else{let g=newGate('finish');g.a={lat:v.lat,lon:v.lon};points[i]=g}setMode(null);renderPoints();invalidate()};
document.querySelector('[data-mode=start]').onclick=()=>setMode('start');['sLat','sLon','step','horizon','avoid','alternatives','departure','simulationSpeed'].forEach(id=>$(id).addEventListener('change',()=>{invalidate();drawPolar()}));
let instantDeparture=true;function setDeparture(t){let d=new Date(t),local=new Date(t-d.getTimezoneOffset()*60000);$('departure').value=local.toISOString().slice(0,19)}
$('departure').addEventListener('input',()=>{instantDeparture=false});$('now').onclick=()=>{instantDeparture=true;setDeparture(Date.now());invalidate()};setDeparture(Date.now());renderPoints();
function setStatus(s,error=false,ok=false){$('weatherStatus').textContent=s;$('weatherStatus').className='status'+(error?' error':ok?' ok':'')}
const getJSON=async url=>{let r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
async function getFrame(m,s){let r=await fetch(new URL(s.path,base),{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status+' '+s.path);let b=new Uint8Array(await r.arrayBuffer());if(b[0]===31&&b[1]===139){if(!window.DecompressionStream)throw Error('Preglednik ne podržava GZIP. Koristi Chrome ili Edge.');b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}return decodeUV(b,m.grid,m.encoding)}
const checkInterval=60000;
function forecastKey(m){return m?m.run_id+'@'+m.published_at+'#'+(m.steps?.length??m.steps_count):null}
function refreshInfo(){let time=t=>new Date(t).toLocaleTimeString('hr-HR',{hour:'2-digit',minute:'2-digit'});$('refreshInfo').textContent=loading?'Provjera i učitavanje…':(lastChecked?'Provjera '+time(lastChecked)+' · sljedeća '+(nextCheck?time(nextCheck):'—'):'Čekam provjeru prognoze…')}
async function loadWeather(force=false){if(loading)return;loading=true;$('refresh').disabled=true;$('calculate').disabled=true;refreshInfo();try{let latest=await getJSON(base+'latest.json');lastChecked=Date.now();if(olderForecast(latest,manifest)){setStatus('GFS '+manifest.run_id+' · izvor nudi stariji ciklus; zadržavam učitani GFS',false,true);return}if(manifest&&forecastKey(manifest)===forecastKey(latest)&&!force){setStatus('GFS '+latest.run_id+' · '+latest.steps_count+' koraka · '+fmt(Date.parse(latest.published_at))+' · ažurno',false,true);return}setStatus('Učitavam '+latest.run_id+'…');let m=await getJSON(new URL(latest.manifest_url,base));validateManifest(m);if(olderForecast(m,manifest)){setStatus('GFS '+manifest.run_id+' · starija prognoza odbijena',false,true);return}if(forecastKey(m)!==forecastKey(latest))throw Error('Prognoza se upravo mijenja. Osvježi ponovno.');let f=new Array(m.steps.length),done=0;for(let i=0;i<m.steps.length;i+=5){await Promise.all(m.steps.slice(i,i+5).map(async(s,j)=>{f[i+j]=await getFrame(m,s);setStatus('Učitavam GFS '+(++done)+'/'+m.steps.length)}))}
let newest=await getJSON(base+'latest.json');if(olderForecast(m,manifest)){setStatus('GFS '+manifest.run_id+' · novija prognoza zadržana',false,true);return}if(forecastKey(newest)!==forecastKey(m))throw Error('Objavljena je novija prognoza tijekom preuzimanja; slijedi ponovna provjera.');
hideRouteTip();if(manifest&&forecastKey(manifest)!==forecastKey(m)){previousForecast={manifest,frames};safeFinishUI?.clear();cancelMonitor();clearRouteAlert()}manifest=m;frames=f;if(enduranceEnabled())void keepEnduranceWeather();setStatus('● GFS '+m.run_id+' · '+m.steps.length+' koraka · '+fmt(Date.parse(m.published_at)),false,true);$('forecastRange').textContent='Do '+fmt(Date.parse(m.steps.at(-1).valid_time));$('time').max=m.steps.at(-1).hour;let now=Date.now();viewTime=clamp(liveTime||!viewTime?now:viewTime,Date.parse(m.steps[0].valid_time),Date.parse(m.steps.at(-1).valid_time));if((path.length||routing)&&routeForecast!==forecastKey(m)){routeStale=true;$('progress').textContent='Nova GFS prognoza · spremljeni plan nije promijenjen.';showResults()}else if(path.length>1)renderTactics();updateTime()}catch(e){setStatus('Greška prognoze: '+e.message,true);$('progress').textContent='Provjeri vezu ili osvježi GFS. '+(manifest?'Prethodna prognoza je zadržana.':'Nema stvarnih podataka; izračun je onemogućen.')}finally{loading=false;nextCheck=Date.now()+checkInterval;$('refresh').disabled=false;updateRoutingAvailability();refreshInfo();maybeMonitor()}}
async function loadPreviousCycle(){
 if(previousForecast||previousLoading||!manifest)return;let current=manifest,run=current.steps.find(s=>s.carried_over_from)?.carried_over_from;if(!run||!/^\d{10}$/.test(run)){$('mapBadge').textContent='GFS · prethodni ciklus nije naveden';return}
 previousLoading=true;$('mapBadge').textContent='Učitavam prethodni GFS…';try{let m=await previousManifest(run,current,path=>getJSON(base+path),validateManifest);let f=new Array(m.steps.length);for(let i=0;i<f.length;i+=5)await Promise.all(m.steps.slice(i,i+5).map(async(s,j)=>{f[i+j]=await getFrame(m,s)}));if(!previousForecast&&forecastKey(current)===forecastKey(manifest))previousForecast={manifest:m,frames:f};$('mapBadge').textContent=previousForecast?'GFS '+manifest.run_id+' / '+previousForecast.manifest.run_id:'GFS';draw()}catch(e){$('mapBadge').textContent='Prethodni GFS nije dostupan'}finally{previousLoading=false}
}
async function keepEnduranceWeather(){
 if(!manifest)return null;
 const current={manifest,frames},history=await archiveSnapshots(current,previousForecast);
 const prior=previousSnapshot(current,[previousForecast,...history]);
 if(prior&&forecastKey(manifest)===forecastKey(current.manifest))previousForecast=prior;
 return prior;
}
async function getEndurancePrevious(snap){
 const fromMemory=previousSnapshot(snap,[previousForecast]);
 if(fromMemory)return fromMemory;
 const history=await archiveSnapshots(snap,previousForecast);
 const fromCache=previousSnapshot(snap,history);
 if(fromCache)return fromCache;
 if(forecastKey(manifest)===forecastKey(snap.manifest)){
  await Promise.race([loadPreviousCycle(),new Promise(resolve=>setTimeout(resolve,15000))]);
  const prior=previousSnapshot(snap,[previousForecast]);
  if(prior)void archiveSnapshots(snap,prior);
  return prior;
 }
 return null;
}
function checkDue(){if(!loading&&Date.now()>=nextCheck)loadWeather()}
$('refresh').onclick=()=>loadWeather(true);setInterval(checkDue,15000);window.addEventListener('focus',checkDue);document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!loading)loadWeather();syncLiveTime()}});window.addEventListener('online',()=>loadWeather());
$('calculate').disabled=true;loadWeather();
let baseCoastJob=null,norwayCoastJob=null,svalbardCoastJobs=new Map(),jakartaCoastJobs=new Map(),galapagosCoastJobs=new Map(),sardiniaCoastJobs=new Map(),coastPreparing=false;
const baseCoast=()=>baseCoastJob??(baseCoastJob=loadRegionalLand().catch(e=>{baseCoastJob=null;throw e;}));
function installCoast(data){
 if(land===data)return;land=data;landCacheKey='';polarCoastPainter.clear();$('norwayCredit').hidden=!data.norway;$('svalbardCredit').hidden=!data.svalbard;$('jakartaCredit').hidden=!data.jakarta;$('galapagosCredit').hidden=!data.galapagos;$('sardiniaCredit').hidden=!data.sardinia;
 const avgo=makeLand({type:'FeatureCollection',features:[avgoProtection]});
 const hits=p=>p?.some((q,i)=>i>0&&(land.regionalHit(p[i-1],q)||avgo.segment(p[i-1],q)));
 const pathHit=hits(path),referenceHit=(data.norway||data.svalbard||data.jakarta||data.galapagos||data.sardinia)&&hits(comparisonReference?.path);
 if(pathHit){invalidate();saveRaceSnapshot();$('progress').textContent='Stara ruta presijeca obalu ili prolazi unutar sigurnosne zone od kopna. Izračunaj novu rutu uz izbjegavanje kopna.';}
 if((data.norway||data.svalbard||data.jakarta||data.galapagos||data.sardinia)&&(pathHit||referenceHit)){cancelMonitor();comparisonReference=null;lastMonitorCheck=null;try{raceStorage.removeItem(compareKey);}catch{}alertStatus('Stari plan prolazi preblizu detaljnoj obali · izračunaj novu rutu.');}
 draw();
}
async function ensureCoast(s,targets){
 const north=norwayRelevant(s,targets),polar=svalbardRelevant(s,targets),jakarta=jakartaRelevant(s,targets),galapagos=galapagosRelevant(s,targets);
 if(sardiniaRelevant(s,targets)){const key=[north,polar,jakarta,galapagos].join(',');if(!sardiniaCoastJobs.has(key))sardiniaCoastJobs.set(key,loadSardiniaContextLand(fetch,{start:s,targets},true).catch(e=>{sardiniaCoastJobs.delete(key);throw e;}));installCoast(await sardiniaCoastJobs.get(key));return;}
 const norway=()=>norwayCoastJob??(norwayCoastJob=loadNorwayLand(fetch,baseCoast()).catch(e=>{norwayCoastJob=null;throw e;}));
 const polarKey=north?'both':'svalbard';
 const polarJob=()=>{if(!svalbardCoastJobs.has(polarKey))svalbardCoastJobs.set(polarKey,loadSvalbardLand(fetch,north?norway():baseCoast()).catch(e=>{svalbardCoastJobs.delete(polarKey);throw e;}));return svalbardCoastJobs.get(polarKey);};
 const regionalBase=()=>polar?polarJob():north?norway():baseCoast();
 const regionalKey=polar?polarKey:north?'norway':'base';
 const galapagosJob=()=>{if(!galapagosCoastJobs.has(regionalKey))galapagosCoastJobs.set(regionalKey,loadGalapagosLand(fetch,regionalBase()).catch(e=>{galapagosCoastJobs.delete(regionalKey);throw e;}));return galapagosCoastJobs.get(regionalKey);};
 if(jakarta){
  const key=regionalKey+(galapagos?'-galapagos':'');
  if(!jakartaCoastJobs.has(key))jakartaCoastJobs.set(key,loadJakartaLand(fetch,galapagos?galapagosJob():regionalBase()).catch(e=>{jakartaCoastJobs.delete(key);throw e;}));
  installCoast(await jakartaCoastJobs.get(key));return;
 }
 if(galapagos){installCoast(await galapagosJob());return;}
 if(polar){if(land?.svalbard&&!land.jakarta&&!land.galapagos&&!land.sardinia&&(!north||land.norway))return;installCoast(await polarJob());return;}
 if(!north){if(!land||land.svalbard||land.jakarta||land.galapagos||land.sardinia)installCoast(await baseCoast());return;}
 if(land?.norway&&!land.svalbard&&!land.jakarta&&!land.galapagos&&!land.sardinia)return;
 installCoast(await norway());
}
// After saved race state is restored, load only the regional mask it needs.
Promise.resolve().then(()=>ensureCoast(start(),points.map(routingTarget))).catch(e=>{$('progress').textContent='Maska kopna nije učitana: '+e.message;});
fetch('places.json').then(r=>r.json()).then(data=>{places=data;draw()}).catch(()=>{});
function wind(lat,lon,t=viewTime){return manifest?correctedWind(weather(manifest,frames,lat,lon,t),settings):null}
function updateTime(){if(!manifest)return;let init=Date.parse(manifest.init_time);let d=new Date(viewTime);$('windExactTime').value=new Date(viewTime-d.getTimezoneOffset()*60000).toISOString().slice(0,19);$('time').value=(viewTime-init)/3600000;$('validTime').textContent=fmt(viewTime);$('forecastHour').textContent='GFS +'+num((viewTime-init)/3600000,2)+' h';draw();drawPolar();drawProfile()}
function setLiveTime(on){if(on)stopPlayback();liveTime=on;$('liveTime').classList.toggle('active',on);$('liveTime').setAttribute('aria-pressed',String(on));if(on)syncLiveTime()}
function syncLiveTime(){if(!liveTime||!manifest)return;viewTime=clamp(Date.now(),Date.parse(manifest.steps[0].valid_time),Date.parse(manifest.steps.at(-1).valid_time));updateTime()}
function stopPlayback(){if(playTimer){clearInterval(playTimer);playTimer=null}$('play').textContent='▶︎';$('play').setAttribute('aria-label','Pokreni animaciju prognoze')}
$('play').onclick=()=>{if(playTimer){stopPlayback();return}if(!manifest)return;setLiveTime(false);$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Zaustavi animaciju prognoze');playTimer=setInterval(()=>{let end=Date.parse(manifest.steps.at(-1).valid_time);if(viewTime>=end){stopPlayback();return}viewTime=Math.min(end,viewTime+3600000);updateTime()},650)};
$('liveTime').onclick=()=>setLiveTime(!liveTime);setInterval(syncLiveTime,60000);
$('windExactTime').onchange=()=>{let t=Date.parse($('windExactTime').value);if(manifest&&Number.isFinite(t)){stopPlayback();setLiveTime(false);viewTime=clamp(t,Date.parse(manifest.steps[0].valid_time),Date.parse(manifest.steps.at(-1).valid_time));updateTime()}};$('time').oninput=()=>{if(manifest){stopPlayback();setLiveTime(false);viewTime=Date.parse(manifest.init_time)+Number($('time').value)*3600000;updateTime()}};for(let [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{if(manifest){stopPlayback();setLiveTime(false);viewTime=clamp(viewTime+d*3600000,Date.parse(manifest.steps[0].valid_time),Date.parse(manifest.steps.at(-1).valid_time));updateTime()}};
function project(p){return [W/2+lonNorm(p.lon-center.lon)*scale*Math.cos(center.lat*R),H/2-(p.lat-center.lat)*scale]}
function invert(x,y){return {lat:clamp(center.lat+(H/2-y)/scale,-89,89),lon:lonNorm(center.lon+(x-W/2)/(scale*Math.cos(center.lat*R)))}}
function resize(){let r=map.getBoundingClientRect();W=r.width;H=r.height;let dpi=Math.min(devicePixelRatio||1,2);map.width=W*dpi;map.height=H*dpi;ctx.setTransform(dpi,0,0,dpi,0,0);draw()}new ResizeObserver(resize).observe(map);
const colors=[[24,70,100],[30,113,142],[37,159,163],[119,171,93],[218,176,77],[204,107,80],[180,70,109]];
let weatherCanvas=document.createElement('canvas'),weatherCacheKey='';
function windColor(tws){let n=clamp(tws/7,0,colors.length-1),i=Math.min(colors.length-2,Math.floor(n)),f=n-i;return colors[i].map((v,j)=>Math.round(v+(colors[i+1][j]-v)*f))}
function layerValue(p){let w=wind(p.lat,p.lon);if(!w)return null;let mode=$('windLayer').value;if(mode==='speed')return w.tws;if(mode==='trend'){let f=wind(p.lat,p.lon,viewTime+21600000);return f?f.tws-w.tws:null}let old=previousForecast&&weather(previousForecast.manifest,previousForecast.frames,p.lat,p.lon,viewTime);return old?w.tws-old.tws:null}
function diffColor(v){let f=clamp(Math.abs(v)/10,0,1),base=[28,59,76],target=v>=0?[239,156,62]:[49,160,228];return base.map((x,i)=>Math.round(x+(target[i]-x)*f))}
let contourGrid=null;
function paintWeather(){let mode=$('windLayer').value,key=[forecastKey(manifest),forecastKey(previousForecast?.manifest),W,H,center.lat,center.lon,scale,viewTime,mode].join('|');if(weatherCacheKey!==key){weatherCacheKey=key;weatherCanvas.width=Math.max(2,Math.ceil(W/14));weatherCanvas.height=Math.max(2,Math.ceil(H/14));let c=weatherCanvas.getContext('2d'),im=c.createImageData(weatherCanvas.width,weatherCanvas.height);contourGrid=[];for(let y=0;y<weatherCanvas.height;y++)for(let x=0;x<weatherCanvas.width;x++){let p=invert(x/(weatherCanvas.width-1)*W,y/(weatherCanvas.height-1)*H),v=layerValue(p),w=wind(p.lat,p.lon);contourGrid.push(w?.tws??NaN);if(v===null)continue;let color=mode==='speed'?windColor(v):diffColor(v),k=(y*weatherCanvas.width+x)*4;im.data[k]=color[0];im.data[k+1]=color[1];im.data[k+2]=color[2];im.data[k+3]=207}c.putImageData(im,0,0)}ctx.imageSmoothingEnabled=true;ctx.drawImage(weatherCanvas,0,0,W,H);
 let legend=document.querySelector('.legend');legend.firstElementChild.textContent=mode==='speed'?'Vjetar (kn)':mode==='trend'?'Promjena TWS za 6 h (kn)':previousForecast?'Razlika TWS ciklusa (kn)':'Čeka se prethodni ciklus';legend.querySelector('.gradient').style.background=mode==='speed'?'':'linear-gradient(90deg,#31a0e4,#1c3b4c,#ef9c3e)';let labels=legend.querySelector('.legend-num');labels.innerHTML=mode==='speed'?'<span>0</span><span>15</span><span>30</span><span>45+</span>':'<span>−10</span><span>−5</span><span>0</span><span>+10</span>';
 if($('contours').checked&&contourGrid){let nx=weatherCanvas.width,ny=weatherCanvas.height,dx=W/(nx-1),dy=H/(ny-1);ctx.strokeStyle='#e5faf3aa';ctx.lineWidth=.85;ctx.font='10px system-ui';for(let level=5;level<=50;level+=5){ctx.beginPath();let label=null;for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let vs=[contourGrid[y*nx+x],contourGrid[y*nx+x+1],contourGrid[(y+1)*nx+x+1],contourGrid[(y+1)*nx+x]],ps=[[x*dx,y*dy],[(x+1)*dx,y*dy],[(x+1)*dx,(y+1)*dy],[x*dx,(y+1)*dy]],cross=[];for(let i=0;i<4;i++){let j=(i+1)%4;if((vs[i]<level)!==(vs[j]<level)&&Number.isFinite(vs[i]+vs[j])){let f=(level-vs[i])/(vs[j]-vs[i]);cross.push([ps[i][0]+(ps[j][0]-ps[i][0])*f,ps[i][1]+(ps[j][1]-ps[i][1])*f])}}for(let i=0;i+1<cross.length;i+=2){ctx.moveTo(...cross[i]);ctx.lineTo(...cross[i+1]);if(!label&&x>3&&y>3)label=cross[i]}}ctx.stroke();if(label){ctx.fillStyle='#e7faf4';ctx.fillText(level+' kn',label[0]+4,label[1]-3)}}}
}
const landLayer=document.createElement('canvas'),landCtx=landLayer.getContext('2d');let landCacheKey='';
const polarCoastPainter=createPolarCoastPainter();
function paintLand(){
 const key=[W,H,center.lat,center.lon,scale].join('|');if(key===landCacheKey)return;landCacheKey=key;landLayer.width=Math.ceil(W);landLayer.height=Math.ceil(H);
 const c=landCtx,pxPer=scale*Math.cos(center.lat*R),patches=land.patches??[{bounds:land.patchBounds,polygons:land.detailPolygons}];
 const patchRect=([west,south,east,north])=>{const mid=(west+east)/2,xmid=project({lat:center.lat,lon:mid})[0];return [xmid-(east-west)*pxPer/2,project({lat:north,lon:mid})[1],(east-west)*pxPer,(north-south)*scale];};
 c.fillStyle='#35464a';c.strokeStyle='#819994';c.lineWidth=.65;
 function paint(polygons,detailBounds=null){for(const poly of polygons){
  const b=poly.box,y1=project({lat:b[3],lon:0})[1],y2=project({lat:b[1],lon:0})[1];if(y2<0||y1>H)continue;
  const m=(b[0]+b[2])/2,xm=project({lat:center.lat,lon:m})[0],half=(b[2]-b[0])*pxPer/2;if(xm+half<0||xm-half>W)continue;
  // Subpixel features are retained in route physics; avoid spending canvas
  // time stroking invisible geometry when zoomed far out.
  if(poly.tileBounds&&half<.16&&y2-y1<.32)continue;
  const xy=p=>[xm+(p[0]-m)*pxPer,H/2-(p[1]-center.lat)*scale];
  c.beginPath();for(const ring of poly.rings){for(let i=0;i<ring.length;i++){const [x,y]=xy(ring[i]);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();}c.fill('evenodd');
  if(!detailBounds){c.stroke();continue;}
  // Suppress artificial regional and tile seams. Tile polygons use filled
  // land only; no clipping line is drawn as a coastline.
  const [west,south,east,north]=poly.tileBounds??detailBounds;
  c.beginPath();for(const ring of poly.rings)for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if([west,east].some(v=>a[0]===v&&b[0]===v)||[south,north].some(v=>a[1]===v&&b[1]===v))continue;c.moveTo(...xy(a));c.lineTo(...xy(b));}c.stroke();
 }}
 c.save();c.beginPath();c.rect(0,0,W,H);for(const patch of patches)c.rect(...patchRect(patch.bounds));c.clip('evenodd');paint(land.polygons);c.restore();
 for(const patch of patches){const r=patchRect(patch.bounds);if(r[0]>W||r[1]>H||r[0]+r[2]<0||r[1]+r[3]<0)continue;c.save();c.beginPath();c.rect(...r);c.clip();paint(patch.polygons,patch.bounds);c.restore();}
}
const particleCanvas=$('particles'),particleCtx=particleCanvas.getContext('2d');let particleKey='',particleList=[],vectors=[],vCols=0,vRows=0,lastFrame=0,particleFrame=null;
function resetParticles(key){particleKey=key;particleCanvas.width=Math.ceil(W);particleCanvas.height=Math.ceil(H);vCols=Math.ceil(W/32)+1;vRows=Math.ceil(H/32)+1;vectors=[];for(let j=0;j<vRows;j++)for(let i=0;i<vCols;i++){let p=invert(i*32,j*32),w=wind(p.lat,p.lon);vectors.push(w?[w.u/Math.max(.15,Math.cos(p.lat*R)),-w.v]:[0,0])}let count=Math.min(900,Math.max(120,Math.floor(W*H/1300)));particleList=Array.from({length:count},()=>({x:Math.random()*W,y:Math.random()*H,life:Math.random()*90}));}
function velocity(x,y){let i=clamp(Math.floor(x/32),0,vCols-2),j=clamp(Math.floor(y/32),0,vRows-2),a=clamp(x/32-i,0,1),b=clamp(y/32-j,0,1),p=vectors[j*vCols+i],q=vectors[j*vCols+i+1],r=vectors[(j+1)*vCols+i],s=vectors[(j+1)*vCols+i+1];return [(p[0]*(1-a)+q[0]*a)*(1-b)+(r[0]*(1-a)+s[0]*a)*b,(p[1]*(1-a)+q[1]*a)*(1-b)+(r[1]*(1-a)+s[1]*a)*b]}
function particlesEnabled(){return $('windToggle').checked&&!$('barbsToggle').checked}
function clearParticles(){particleKey='';particleCtx.clearRect(0,0,particleCanvas.width,particleCanvas.height)}
function syncParticleAnimation(){const enabled=particlesEnabled();particleCanvas.hidden=!enabled;if(enabled){if(particleFrame===null)particleFrame=requestAnimationFrame(animateParticles)}else{if(particleFrame!==null)cancelAnimationFrame(particleFrame);particleFrame=null;clearParticles()}}
function animateParticles(t){particleFrame=null;if(!particlesEnabled()){clearParticles();return}particleFrame=requestAnimationFrame(animateParticles);if(document.hidden||t-lastFrame<33)return;lastFrame=t;const pc=particleCtx;if(!W||!H||!manifest){if(particleKey)clearParticles();return}
const key=[W,H,center.lat,center.lon,scale,viewTime,manifest.run_id,manifest.published_at].join('|');if(key!==particleKey)resetParticles(key);
pc.globalCompositeOperation='destination-in';pc.fillStyle='rgba(0,0,0,.84)';pc.fillRect(0,0,W,H);pc.globalCompositeOperation='source-over';pc.strokeStyle='rgba(221,250,247,.58)';pc.lineWidth=1;pc.beginPath();
for(let p of particleList){let [u,v]=velocity(p.x,p.y),factor=.18, x=p.x+u*factor,y=p.y+v*factor;p.life--;if(p.life<=0||x<0||x>=W||y<0||y>=H){p.x=Math.random()*W;p.y=Math.random()*H;p.life=40+Math.random()*80;continue}if(Math.hypot(u,v)>.18){pc.moveTo(p.x,p.y);pc.lineTo(x,y)}p.x=x;p.y=y}pc.stroke();
if(land&&landLayer.width){pc.globalCompositeOperation='destination-out';pc.drawImage(landLayer,0,0,W,H);pc.globalCompositeOperation='source-over'}}
// Colour each executable segment by its destination point's command, exactly
// as the on-hover instructions and CSV do. This is display-only.
const routeModeColors={HDG:'#50b6ff',TWA:'#ffa64a'};
function routeModeColor(point){return point?.mode==='TWA'?routeModeColors.TWA:routeModeColors.HDG}
function drawSteeringRoute(points,stroke){
 if(points.length<2)return;
 let first=0,color=routeModeColor(points[1]);
 for(let i=2;i<points.length;i++){
  const next=routeModeColor(points[i]);
  if(next!==color){stroke(points.slice(first,i),color,2.9);first=i-1;color=next;}
 }
 stroke(points.slice(first),color,2.9);
}
function draw(){if(!W||!H)return;ctx.clearRect(0,0,W,H);ctx.fillStyle='#15394b';ctx.fillRect(0,0,W,H);const xstep=48,ystep=44;
let bar=scaleBar(scale);$('mapScale').textContent=bar.label;$('scaleLine').style.width=bar.width+'px';
if(manifest&&$('windToggle').checked){paintWeather();if($('barbsToggle').checked)for(let y=ystep/2;y<H;y+=ystep)for(let x=xstep/2;x<W;x+=xstep){let p=invert(x,y),w=wind(p.lat,p.lon);if(w)drawWindBarb(ctx,x,y,w.tws,w.twd,p.lat<0)}}
let grid=visibleGrid(center,scale,W,H);ctx.strokeStyle='#bad8e323';ctx.fillStyle='#c1d5dfaa';ctx.font='11px system-ui';for(let lon of grid.lons){let x=project({lat:center.lat,lon})[0];if(x<0||x>W)continue;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();ctx.fillText(gridLabel(lon,grid.step,false),x+3,13)}for(let lat of grid.lats){let y=project({lat,lon:center.lon})[1];if(y<0||y>H)continue;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();ctx.fillText(gridLabel(lat,grid.step,true),4,y-4)}
if(land&&(!(land.svalbard||land.jakarta||land.galapagos||land.sardinia)||!polarCoastPainter.paint(ctx,land,center,scale,W,H))){paintLand();ctx.drawImage(landLayer,0,0,W,H)}
if($('placeToggle').checked&&places.length){ctx.font='11px system-ui';let used=[];let threshold=scale>500?10:scale>180?8:scale>55?6:scale>18?4:scale>6?2:0;for(let item of places){let [name,lon,lat,rank,pop]=item;if(rank>threshold)continue;if(pop<0&&land?.point({lat,lon}))continue;let [x,y]=project({lat,lon});if(x<12||x>W-45||y<20||y>H-25)continue;ctx.font=pop<0?'italic 12px system-ui':rank<=2?'600 11px system-ui':'11px system-ui';let tw=ctx.measureText(name).width,rect=[x-3,y-11,x+tw+9,y+6];if(used.some(r=>rect[0]<r[2]&&rect[2]>r[0]&&rect[1]<r[3]&&rect[3]>r[1]))continue;used.push(rect);if(pop>=0){ctx.fillStyle='#b8c5c6';ctx.fillRect(x-4,y-4,2,2)}ctx.lineWidth=2.5;ctx.strokeStyle='#16313bdd';ctx.strokeText(name,x,y);ctx.fillStyle=pop<0?'#99ced9':'#d7e0df';ctx.fillText(name,x,y);if(used.length>140)break}}
function line(ps,color,width,dash=[]){if(ps.length<2)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();let prev;for(let p of ps){let [x,y]=project(p);if(!prev||Math.abs(x-prev[0])>180*scale*Math.cos(center.lat*R))ctx.moveTo(x,y);else ctx.lineTo(x,y);prev=[x,y]}ctx.stroke();ctx.setLineDash([])}
let sp=start(),goals=points.map(target).filter(validTarget),aims=goals.map(g=>g.type==='gate'?gatePoint(g,.5):g);if(!path.length&&valid(sp)&&aims.length)line([sp,...aims],'#c4e3ecbb',1.8,[7,6]);for(let g of goals)if(g.type==='gate'){line([g.a,g.b],'#121420',5.5);line([g.a,g.b],'#ffca65',2.7,[6,3])}if($('isoToggle').checked){ctx.fillStyle='#96e8f166';for(let group of iso)for(let p of group){let [x,y]=project(p);ctx.fillRect(x,y,2,2)}}line(path,'#061b23',4.8);let speedMode=$('routeSpeedColors').checked&&path.length>1&&!routeStale;let spds=path.slice(1).map(p=>p.bsp),legendMin=spds.length?Math.max(0,Math.floor(Math.min(...spds))):0,legendMax=spds.length?Math.max(legendMin+1,Math.ceil(Math.max(...spds))):5;$('routeLegend').hidden=path.length<2;$('speedLegend').hidden=!speedMode;$('steeringLegend').hidden=speedMode;$('speedLegendMin').textContent=legendMin;$('speedLegendMid').textContent=(legendMin+legendMax)/2;$('speedLegendMax').textContent=legendMax;if(speedMode){for(let i=1;i<path.length;i++)line([path[i-1],path[i]],speedColor(path[i].bsp-legendMin,legendMax-legendMin),2.9)}else drawSteeringRoute(path,line);
if($('routeLabels').checked&&path.length>1){let last=null,shown=false,command=null;ctx.font='bold 11px system-ui';for(let i=1;i<path.length;i++){let p=path[i];if(!sameDisplayedCommand(command,p)){command=p;shown=false;}if(shown)continue;let [ax,ay]=project(path[i-1]),[bx,by]=project(p);if(Math.abs(bx-ax)>180*scale*Math.cos(center.lat*R))continue;let x=(ax+bx)/2,y=(ay+by)/2;if(x<45||x>W-45||y<25||y>H-25||last&&Math.hypot(x-last[0],y-last[1])<110)continue;last=[x,y];let text=p.mode==='TWA'?'TWA '+(p.signed>0?'+':'')+Math.round(p.signed)+'° · '+Math.round(p.actualHdg??p.hdg)+'° HDG (prog.) · Ø '+num(p.bsp)+' kn':Math.round(p.hdg)+'° HDG'+(p.pointIntercept?' (prilaz)':'')+' · '+Math.round(p.twa)+'° TWA (prog.) · Ø '+num(p.bsp)+' kn';let width=ctx.measureText(text).width+14,left=x-width-16;if(left<6)left=x+16;if(left+width>W-6)continue;ctx.strokeStyle='#9acbc88a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left<x?left+width:left,y);ctx.stroke();ctx.fillStyle='#0c2434ed';ctx.fillRect(left,y-9,width,18);ctx.fillStyle=routeModeColor(p);ctx.fillText(text,left+7,y+4);shown=true}}
if(hover&&path[hover.index]===hover.to){let h=hover;line([h.from,h.to],'#f6fff9',5.5);line([h.from,h.to],routeModeColor(h.to),3.5);ctx.beginPath();ctx.arc(h.x,h.y,5,0,Math.PI*2);ctx.fillStyle='#f6fff9';ctx.fill()}
function marker(p,label,color){let [x,y]=project(p);ctx.beginPath();ctx.arc(x,y,4.8,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#0c2433';ctx.lineWidth=2;ctx.stroke();ctx.font='bold 12px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#0b1c28';ctx.strokeText(label,x+10,y-9);ctx.fillStyle='#f0f9fc';ctx.fillText(label,x+10,y-9)}
for(let [name,history] of Object.entries(opponents)){let p=history.at(-1);if(p){marker(p,name,'#ffb05c');let e=opponentEstimate(history);if(e&&e.speed<100)line([p,move(p,e.heading,e.speed)],'#ffb05c',1.5,[4,4])}}
if(measurePoints.length){for(let [i,p] of measurePoints.entries())marker(p,'MJER '+(i+1),'#f4d36c');if(measurePoints.length===2){let [a,b]=measurePoints,d=distance(a,b),w=wind(a.lat,a.lon),v=w&&referenceRoutingReady()?speed(w.tws,diff(bearing(a,b),w.twd),selectedBoat())*selectedBoat().simulationSpeed:0;line([a,b],'#f4d36c',2,[5,3]);let [x,y]=project(b);ctx.fillStyle='#fff0b0';ctx.font='bold 12px system-ui';ctx.fillText(num(d,2)+' NM · '+num(bearing(a,b),0)+'°'+(v>.05?' · '+num(d/v,2)+' h pri početnom vjetru':''),x+10,y+12)}}
if(probe&&referenceRoutingReady()){let w=wind(probe.lat,probe.lon);if(w){marker(probe,'VMG','#a3e4ff');let opt=bestVMG(w.tws,selectedBoat());for(let [a,v,c] of [[opt.up.a,opt.up.v,'#4de5c3'],[opt.down.a,opt.down.v,'#f1cb6e']])for(let sign of [-1,1]){let h=norm(w.twd+sign*a),q=move(probe,h,Math.max(.005,60/scale*85));line([probe,q],c,2,[5,3]);marker(q,num(h,0)+'° · VMG '+num(v,1),c)}}}
if($('routeMarks').checked&&path.length>1)for(let h of [1,3,6,12,24]){let p=positionAt(path,path[0].time+h*3600000);if(p)marker(p,'+'+h+' h','#9cd8ff')}
if(path.length>1&&routeOptions[activeRoute]?.partial)marker(path.at(-1),'KRAJ PROGNOZIRANE RUTE','#ffcc76');if(valid(sp))marker(sp,'BROD','#48d4ef');goals.forEach((p,i)=>{let label=i===goals.length-1?'CILJ':p.role==='start'?'START':'WP '+(i+1);if(p.type==='gate'){marker(p.a,label+' A','#f8be68');marker(p.b,label+' B','#f8be68')}else marker(p,label,'#f8be68')});for(let p of path)if(p.gateCrossed)marker(p,'PROLAZ','#58eac1');if(path.length){let i=path.findIndex(p=>p.time>=viewTime);if(i>0&&viewTime>path[0].time&&viewTime<path.at(-1).time){let a=path[i-1],b=path[i],f=(viewTime-a.time)/(b.time-a.time);marker({lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)},'RUTA','#55f2ba')}}}
$('ruler').onclick=()=>{measurePoints=[];setMode(mode==='measure'?null:'measure');draw()};$('vmgProbe').onclick=()=>{probe=null;setMode(mode==='vmg'?null:'vmg');draw()};for(let id of ['windLayer','contours','routeMarks'])$(id).onchange=()=>{if(id==='windLayer'){if($('windLayer').value==='cycle'){if(previousForecast)$('mapBadge').textContent='GFS '+manifest?.run_id+' / '+previousForecast.manifest.run_id;else loadPreviousCycle()}else $('mapBadge').textContent='GFS'}draw()};
function drawPolar(){let p=start(),w=valid(p)?wind(p.lat,p.lon):null,ws=w?.tws;for(let id of ['tws','twd','up','down'])$(id).textContent='—';pc.clearRect(0,0,300,180);let ox=150,oy=90,boat=selectedBoat(),r=76/Math.ceil(boat.max*boat.simulationSpeed/5)/5;pc.strokeStyle='#284255';pc.fillStyle='#8da6b9';pc.font='10px system-ui';for(let v=Math.max(5,Math.ceil(boat.max*boat.simulationSpeed/25)*5);v<=Math.ceil(boat.max*boat.simulationSpeed/5)*5;v+=Math.max(5,Math.ceil(boat.max*boat.simulationSpeed/25)*5)){pc.beginPath();pc.arc(ox,oy,v*r,0,2*Math.PI);pc.stroke();pc.fillText(v,ox+3,oy-v*r+10)}for(let a of [0,45,90,135,180,225,270,315]){pc.beginPath();pc.moveTo(ox,oy);pc.lineTo(ox+80*Math.sin(a*R),oy-80*Math.cos(a*R));pc.stroke()}if(!w)return;$('tws').textContent=num(ws,2)+' kn';$('twd').textContent=num(w.twd,1)+'°';if(!referenceRoutingReady())return;let b=bestVMG(ws,boat);$('up').textContent=b.up.a+'° / '+num(b.up.v*boat.simulationSpeed)+' kn';$('down').textContent=b.down.a+'° / '+num(b.down.v*boat.simulationSpeed)+' kn';pc.beginPath();for(let a=0;a<=360;a++){let n=speed(ws,a,boat)*boat.simulationSpeed,x=ox+n*r*Math.sin(a*R),y=oy-n*r*Math.cos(a*R);if(a===0)pc.moveTo(x,y);else pc.lineTo(x,y)}pc.fillStyle='#42d7d625';pc.fill();pc.strokeStyle='#51d2e7';pc.lineWidth=2;pc.stroke();pc.lineWidth=1}
const tip=$('routeTooltip');
function hideRouteTip(){if(!tip)return;let had=hover;hover=null;tip.hidden=true;if(had)draw()}
// Keep the plan's own forecast and calibration, including when a newer GFS is on screen.
function readRoutePoint(a,p,f){
 const snap=routeReadoutSource(routeForecast,[routeDebugContext,{manifest,frames},previousForecast],forecastKey);
 if(!snap||!referenceRoutingReady())return null;
 const b=snap.options?.boat||selectedBoat(),cal=snap.calibration||settings;
 try{return routeReadout(a,p,f,(lat,lon,t)=>correctedWind(weather(snap.manifest,snap.frames,lat,lon,t),cal),b)}catch{return null}
}
function displayedPointSail(q,b){return !q?'—':b.sail&&b.sail!=='auto'?b.sail+' · '+num(q.bsp)+' kn':sailAdviceText(q,b,num)}
// Friendly game-facing instructions; the routing/executable commands are unchanged.
function routeCommandInstruction(p){
 const locked=p.mode==='TWA',angle=locked?Math.abs(Math.round(p.signed)):((Math.round(p.hdg)%360)+360)%360;
 const value=Number.isFinite(angle)?(locked?String(angle):String(angle).padStart(3,'0'))+'°':'—';
 const side=locked?(p.signed<0?'PORT · lijevi bok':'STARBOARD · desni bok'):'';
 return {mode:locked?'TWA':'HDG',toggle:locked?'UKLJUČEN':'ISKLJUČEN',title:locked?'Kut vjetra':'Fiksni kurs',value:value+(locked?' TWA':' HDG'),side,
 action:locked?'U igri uključi TWA. Brod prati kut vjetra.':'U igri isključi TWA. Brod drži kurs kompasa.'};
}
function showRouteTip(x,y){if(!referenceRoutingReady()||mode!==null||drag||path.length<2){hideRouteTip();return false}let h=nearestSegment(path,project,x,y,13,180*scale*Math.cos(center.lat*R));if(!h){hideRouteTip();return false}hover=h;let p=h.to,q=readRoutePoint(h.from,p,h.fraction);$('tipTime').textContent=fmt(h.time);const instruction=routeCommandInstruction(p),locked=instruction.mode==='TWA';$('tipCommand').dataset.mode=instruction.mode;$('tipToggle').textContent=instruction.toggle;$('tipMode').textContent=instruction.title;$('tipOrder').textContent=instruction.value;$('tipSide').textContent=instruction.side;$('tipAction').textContent=instruction.action;$('tipHdgLabel').textContent='Kurs (HDG)';$('tipTwaLabel').textContent='Kut (TWA)';$('tipHdg').textContent=q?q.hdg+'°':locked?'—':Math.round(p.hdg)%360+'°';$('tipTwa').textContent=q?Math.round(q.twa)+'°':'—';$('tipBsp').textContent=q?num(q.bsp)+' kn':'—';$('tipWind').textContent=q?num(q.tws)+' kn / '+Math.round(q.twd)%360+'°':'—';$('tipVmg').textContent=q?num(q.vmg)+' kn':'—';$('tipSail').textContent=displayedPointSail(q,selectedBoat());$('tipAverage').textContent=num(p.bsp)+' kn';$('tipMissing').hidden=!!q;let until=commandEnd(path,h.index);$('tipLeg').textContent=fmtCommand(path[until].time);$('tipOld').hidden=!routeStale;tip.hidden=false;let tw=tip.offsetWidth,th=tip.offsetHeight;tip.style.left=clamp(x+18+tw>W?x-tw-18:x+18,5,Math.max(5,W-tw-5))+'px';tip.style.top=clamp(y+18+th>H?y-th-18:y+18,5,Math.max(5,H-th-5))+'px';draw();return true}
let polarViewFrame=null;
function drawMapView(){if(!land?.svalbard&&!land?.jakarta&&!land?.sardinia){draw();return;}if(polarViewFrame===null)polarViewFrame=requestAnimationFrame(()=>{polarViewFrame=null;draw();});}
function zoom(f,x=W/2,y=H/2){let v=zoomView(center,scale,f,W,H,x,y);if(v.scale===scale)return;hideRouteTip();center=v.center;scale=v.scale;drawMapView()}$('zoomIn').onclick=()=>zoom(1.4);$('zoomOut').onclick=()=>zoom(1/1.4);map.onwheel=e=>{e.preventDefault();let r=map.getBoundingClientRect();if(e.deltaY)zoom(e.deltaY<0?1.25:1/1.25,e.clientX-r.left,e.clientY-r.top)};map.onpointerdown=e=>{hideRouteTip();map.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,center:{...center},moved:false};};map.onpointermove=e=>{let r=map.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=invert(x,y),w=wind(p.lat,p.lon);$('cursor').textContent=coord(p)+(w?' · '+num(w.tws)+' kn / '+Math.round(w.twd)+'°':'');if(drag&&mode===null){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4){drag.moved=true;center={lat:clamp(drag.center.lat+dy/scale,-85,85),lon:lonNorm(drag.center.lon-dx/(scale*Math.cos(drag.center.lat*R)))};drawMapView()}}else if(!drag)showRouteTip(x,y)};map.onpointerup=e=>{let r=map.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,moved=drag?.moved;if(mode!==null&&drag&&!moved){let p=invert(x,y);if(mode==='measure'){if(measurePoints.length===2)measurePoints=[];measurePoints.push(p);if(measurePoints.length===2)setMode(null);draw();drag=null;return}else if(mode==='vmg'){probe=p;setMode(null);draw();drag=null;return}else if(mode==='start'){ownPosition?.selectMode('manual',{silent:true});$('sLat').value=num(p.lat,5);$('sLon').value=num(p.lon,5)}else if(typeof mode==='object'){let {i,end}=mode;points[i][end]={lat:num(p.lat,5),lon:num(p.lon,5)};if(end==='a'&&!valid(pointValue(points[i].b))){renderPoints();setMode({i,end:'b'});invalidate();drag=null;return}renderPoints()}else{points[mode]={lat:num(p.lat,5),lon:num(p.lon,5)};renderPoints()}setMode(null);invalidate();drawPolar()}drag=null;if(!moved&&mode===null)showRouteTip(x,y)};map.onpointerleave=hideRouteTip;map.onpointercancel=()=>{drag=null;hideRouteTip()};document.addEventListener('keydown',e=>{if(e.key==='Escape')setMode(null)});$('windToggle').onchange=()=>{syncParticleAnimation();draw();saveRaceSnapshot()};$('isoToggle').onchange=draw;$('routeLabels').onchange=draw;$('routeSpeedColors').onchange=draw;$('barbsToggle').onchange=()=>{syncParticleAnimation();draw();saveRaceSnapshot()};$('placeToggle').onchange=draw;$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.map-panel').requestFullscreen()}catch(e){$('cursor').textContent='Cijeli zaslon nije dostupan u ovom pregledniku.'}};
$('fit').onclick=()=>{hideRouteTip();let ps=[start(),...routePoints(),...path].filter(valid);if(!ps.length)return;let first=ps[0].lon,xs=ps.map(p=>first+lonNorm(p.lon-first)),ys=ps.map(p=>p.lat),lo=Math.min(...xs),hi=Math.max(...xs),bot=Math.min(...ys),top=Math.max(...ys);center={lon:lonNorm((lo+hi)/2),lat:(bot+top)/2};scale=clamp(Math.min((W-100)/Math.max(.005,(hi-lo)*Math.cos(center.lat*R)),(H-100)/Math.max(.005,top-bot)),MIN_SCALE,MAX_SCALE);draw()};
function renderGatePassages(){let wrap=$('gatePassages'),crossings=path.filter(p=>p.gateCrossed);wrap.replaceChildren();wrap.hidden=!crossings.length;if(!crossings.length)return;let title=document.createElement('h2');title.textContent='Prolasci kroz gateove';wrap.append(title);for(let p of crossings){let target=points[p.leg],row=document.createElement('div'),label=document.createElement('b'),info=document.createElement('span');label.textContent=p.buoy?'Bova '+(p.leg+1):p.leg===points.length-1?'Ciljni gate':target?.role==='start'?'Startni gate':'Gate '+(p.leg+1);let fraction=target?.type==='gate'?Math.round(clamp(gateFraction(p,{a:pointValue(target.a),b:pointValue(target.b)}),0,1)*100):null;info.textContent=fmtCommand(p.time)+' · '+coord(p)+(fraction===null?'':' · '+fraction+'% od A prema B');row.append(label,info);row.onclick=()=>jumpTo(p.time);wrap.append(row)}}
function renderForecastStability(selected){
 const el=$('forecastStability'),e=selected?.endurance??selected?.launchPreviousEndurance;
 if(e?.finishPolicy?.mode==='current-gfs-first'){
  el.hidden=false;$('forecastStabilitySummary').textContent='Endurance · aktualni GFS ima prioritet';
  const rows=$('forecastStabilityRows');rows.replaceChildren();
  const actual=selected.alertHistoryAudit?.status==='adopted'&&selected.alertHistoryAudit.scenarios?.length?selected.alertHistoryAudit.scenarios:selected.wholeTacks?.status==='adopted'&&selected.wholeTacks.scenarios?.length?selected.wholeTacks.scenarios:selected.stableHistory?.status==='adopted'&&selected.stableHistory.scenarios?.length?selected.stableHistory.scenarios:selected.longTacks?.status==='adopted'&&selected.longTacks.scenarios?.length?selected.longTacks.scenarios:selected.macroOcean?.status==='adopted'&&selected.macroOcean.scenarios?.length?selected.macroOcean.scenarios:selected.macroEnsemble?.status==='adopted'&&selected.macroEnsemble.scenarios?.length?selected.macroEnsemble.scenarios:selected.macroSearch?.status==='adopted'&&selected.macroSearch.scenarios?.length?selected.macroSearch.scenarios:selected.oceanTail?.status==='adopted'&&selected.oceanTail.scenarios?.length?selected.oceanTail.scenarios:selected.residualTactics?.status==='adopted'&&selected.residualTactics.scenarios?.length?selected.residualTactics.scenarios:selected.stormAngleTactics?.status==='adopted'&&selected.stormAngleTactics.scenarios?.length?selected.stormAngleTactics.scenarios:selected.stormTactics?.status==='adopted'&&selected.stormTactics.scenarios?.length?selected.stormTactics.scenarios:selected.reachRejoin?.status==='adopted'&&selected.reachRejoin.scenarios?.length?selected.reachRejoin.scenarios:selected.continuity?.status==='adopted'&&selected.continuity.scenarios?.length?selected.continuity.scenarios:selected.initialRejoin?.status==='adopted'&&selected.initialRejoin.scenarios?.length?selected.initialRejoin.scenarios:selected.zigzagRepair?.status==='adopted'&&selected.zigzagRepair.scenarios?.length?selected.zigzagRepair.scenarios:selected.mod70VMG?.status==='adopted'&&selected.mod70VMG.scenarios?.length?selected.mod70VMG.scenarios:selected.launchCheck?.status==='adopted'?selected.launchCheck.scenarios:selected.currentGuard?.status==='adopted'?selected.currentGuard.scenarios:(e.executionCorrection?.scenarioComparison??e.rows?.find(x=>x.id===e.selectedId)?.scenarios);
  const info=document.createElement('div');info.textContent='Stariji GFS: procjena rizika, ne ravnopravan scenarij. Pri odabiru geometrije tolerancija ETA-a prema aktualnom GFS-u: najviše 1 min.';rows.append(info);
  for(const s of actual??[]){const row=document.createElement('div');row.textContent=s.id+(s.id===e.finishPolicy.currentScenarioId?' · aktualni':' · prethodni')+' · '+(Number.isFinite(s.eta)?fmt(s.eta):'nije potvrđen do cilja');rows.append(row);}
  return;
 }
 el.hidden=!e?.stability&&!('adaptiveConfirmed' in (e||{}));
 $('forecastStabilitySummary').textContent=e?.adaptiveConfirmed?'Stabilnost prognoze · usporedba GFS':'Adaptive · obični Endurance';
 const rows=$('forecastStabilityRows');rows.replaceChildren();
 if(!e?.stability){if(!el.hidden)rows.textContent='Nema dovoljno neovisno ažuriranih GFS podataka za dinamičke težine.';return;}
 const end=selected.path.at(-1).time;
 for(const b of e.stability.bands){
  if(e.stability.initTime+b.start*3600000>=end||e.stability.initTime+b.end*3600000<=selected.path[0].time)continue;
  const row=document.createElement('div');row.style.cssText='display:flex;justify-content:space-between;gap:6px;padding:4px 0';
  const label=document.createElement('span'),value=document.createElement('b');
  label.textContent=b.start+'–'+b.end+' h · '+b.status;value.textContent=b.weight+'%';
  row.append(label,value);rows.append(row);
 }
}
function renderCommandAudit(selected){
 const el=$('commandAudit'),a=selected?.commandAudit;
 el.hidden=!selected?.path?.length;if(el.hidden)return;
 el.classList.toggle('warning-text',!a?.checked||routeStale||(a.scheduleMaxDriftNM??0)>.1||(!a.adopted&&(Math.abs(a.deltaMs??0)>60000||a.maxDriftNM>.1||(a.maxGateTimeErrorMs??0)>60000)));
 if(!a){el.textContent='Naredbe: za provjeru cijelih stupnjeva izračunaj novu rutu.';return;}
 if(!a.checked){el.textContent='Naredbe nisu potvrđene: '+(a.reason||'Provjera nije dovršena.')+(a.failedGroup?' Naredba '+a.failedGroup+' · oznaka '+a.failedLeg+' · '+fmtCommand(a.failedTime)+'.':'')+' Ne slijedi nepotvrđeni segment bez provjere u igri.';return;}
 const shift=(a.deltaMs<0?'−':'+')+Math.round(Math.abs(a.deltaMs)/1000)+' s';
 el.textContent=(a.fallback?'Potvrđena zamjenska ruta':a.repaired?'Ispravljene i potvrđene naredbe':'Potvrđene naredbe · cijeli stupnjevi')+' · '+a.marks+'/'+a.expectedMarks+' oznaka · '+a.groups+' držanja · '+(a.adopted?'promjena ETA '+shift+' · ':'')+(Number.isFinite(a.maxGateTimeErrorMs)?'odstupanje vremena gatea '+Math.round(a.maxGateTimeErrorMs/1000)+' s · ':'')+'najviše '+num(a.adopted?(a.scheduleMaxDriftNM??a.maxDriftNM):a.maxDriftNM,3)+' NM odstupanja ponovljenog rasporeda'+(a.landChecked===false?' · provjera kopna isključena':'')+(routeStale?' · prethodni GFS':'')+'.';
}
function showResults(){renderGatePassages();renderTactics();let selected=routeOptions[activeRoute];const gain=$('etaGain'),saved=selected?.alertHistoryAudit?.status==='adopted'?0:selected?.turnPairs?.savedMs;gain.hidden=!(saved>0&&!selected?.partial&&!routeStale);gain.textContent=gain.hidden?'':'Taktički okreti: −'+comparisonDuration(saved)+' ETA';gain.title='';const position=selected?.whaleGatePosition;if(position?.status==='adopted'&&!routeStale){gain.hidden=false;gain.textContent='Pozicioniranje: '+(position.gateCostMs>0?'+'+comparisonDuration(position.gateCostMs)+' do gatea · ':'')+(position.progressGainNM>0?num(position.progressGainNM,2)+' NM bliže nakon '+num((position.deadline-position.baselineEta)/3600000,1)+' h':'raniji sljedeći gate');gain.title='Najbrži ispitani prvi gate '+fmtCommand(position.baselineEta)+'; usporedba nastavka na istom GFS-u, ne potvrđena ušteda do cilja.';}else if(selected?.whaleApproach&&!routeStale){const ap=selected.whaleApproach;gain.hidden=false;gain.textContent=ap.finalSafe?'Prilaz gateu: '+num(ap.finalMarginNM,2)+' NM od bove'+(ap.finalEta<ap.baselineEta?' · −'+comparisonDuration(ap.baselineEta-ap.finalEta):ap.finalEta>ap.baselineEta?' · +'+comparisonDuration(ap.finalEta-ap.baselineEta):''):'OPREZ: prolaz vrlo blizu bove';gain.title='Usporedba s prvotnom najbržom putanjom, bez promjene stvarnih pravila gatea.';}renderForecastStability(selected);renderCommandAudit(selected);$('etaLabel').textContent=selected?.partial?'Kraj prognozirane rute':(selected?.whaleNextGate?'ETA sljedećeg gatea (lokalno)':'ETA (lokalno)');let end=path.at(-1),first=path[1];updateAnalytics();for(let id of ['eta','duration','distance','heading','angle','vmg'])$(id).textContent='—';$('export').disabled=!first;$('debugExport').disabled=!first;$('maneuvers').replaceChildren();if(!first){$('resultNote').classList.remove('warning-text');$('resultNote').textContent='Unesi cilj i pokreni izračun.';$('maneuvers').innerHTML='<tr><td colspan="9">Nema izračunate rute.</td></tr>';return}let min=Math.round((end.time-path[0].time)/60000);$('eta').textContent=new Date(end.time).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});$('duration').textContent=Math.floor(min/60)+' h '+min%60+' min';$('distance').textContent=num(end.total)+' NM';const firstReadout=readRoutePoint(path[0],first,0);$('heading').textContent=firstReadout?firstReadout.hdg+'°':headingLabel(first);$('angle').textContent=firstReadout?num(firstReadout.twa,1)+'°':'—';$('vmg').textContent=firstReadout?num(firstReadout.vmg,2)+' kn':'—';$('resultNote').textContent=(selected?.whaleNextGate?'Kitovi · ruta do sljedećeg gatea; nakon prolaska odaberi iduću oznaku. ':'')+(selected?.partial?(selected.stopReason==='horizon'?'Djelomična ruta do horizonta. ':'Djelomična ruta: nema daljnjih izvedivih segmenata. ')+selected.completedLegs+'/'+points.length+' oznaka dosegnuto; '+num(selected.remaining,1)+' NM do iduće. ETA cilja nije izračunat. ':'')+(routeStale?'Nova prognoza dostupna · ruta je iz prethodnog ciklusa. Ponovno izračunaj. ':'')+(selected?.stability?selected.stability.commands+' naredbi'+(selected.stability.extraMs>1000?' · ETA +'+Math.round(selected.stability.extraMs/1000)+' s za stabilniji kurs':'')+' · ':'')+(selected?.stabilityProgress?' · '+selected.stabilityProgress.commands+' naredbi'+(selected.stabilityProgress.extraNM>.001?' · '+num(selected.stabilityProgress.extraNM,2)+' NM manje napretka za stabilniji kurs':'')+' · ':'')+(selected?.launchCheck?.status==='adopted'?'Početna taktika: −'+comparisonDuration(selected.launchCheck.savedMs)+' ETA · '+selected.launchCheck.scenarios.length+' GFS. ':'')+(selected?.coastalRecovery?.status==='adopted'?'Potvrđen obilazak kopna. ':selected?.coastalRecovery?.status==='not-resolved'?'Zastoj uz obalu: nema potvrđenog obilaska. ':'')+(selected?.stallRescue?'Provjera zastoja: −'+comparisonDuration(selected.stallRescue.savedMs)+' ETA, '+num(selected.stallRescue.remainingStationaryMinutes,0)+' min stajanja nakon optimizacije. ':'')+'Pređi mišem preko rute za HDG, TWA i BSP.';$('resultNote').classList.toggle('warning-text',routeStale||!!selected?.partial);let prev=null,quickSails=0;for(let i=1;i<path.length;i++){let p=path[i],a=path[i-1],man=commandChange(prev,p),hold=man==='Drži naredbu';let tr=document.createElement('tr');tr.dataset.segment=i;tr.dataset.mode=p.mode==='TWA'?'TWA':'HDG';tr.dataset.kind=p.gateCrossed?'gate':['Tack','Gybe'].includes(man)?'turn':'';tr.dataset.command=commandLabel(p);tr.dataset.action=hold&&p.finished?'Prolaz oznake':man;if((!hold||p.finished)&&quickSails<4){quickSails++;tr.dataset.sail=sailAdviceText(p,selectedBoat(),num);}if(p.gateCrossed)tr.classList.add('gate-arrival');if($('changesOnly').checked&&hold&&!p.finished){prev=p;continue;}const until=hold?i:commandEnd(path,i);tr.onclick=()=>jumpTo(a.time);for(let v of [fmtCommand(hold&&p.finished?p.time:a.time),(hold&&p.finished?'Prolaz oznake':man)+' · '+commandLabel(p)+(hold?'':' do '+fmtCommand(path[until].time))+(p.gateCrossed?' · presijeca gate':''),headingLabel(p),p.mode==='TWA'?(Math.abs(Math.round(p.signed))+'° '+(p.signed<0?'Port':'Starboard')):Math.round(p.twa)+'°',num(p.tws),num(p.bsp),num(p.vmg),num(p.total-a.total,2),coord(hold&&p.finished?p:a)]){let td=document.createElement('td');td.textContent=v;tr.append(td)}$('maneuvers').append(tr);prev=p}}
const profileCanvas=$('profile'),profileCtx=profileCanvas.getContext('2d');
const qualityNames={adaptive:'Turbo · adaptivni',fast:'Brzi · 15°',standard:'Standardni · 10°',fine:'Detaljni · 3°',max:'Maksimalni · 1°'};
function updateAnalytics(){let stats=routeStats(path);$('analytics').hidden=!stats;if(!stats)return;$('analyticsMode').textContent=qualityNames[routeOptions[activeRoute]?.searchQuality||routeQuality];$('avgBsp').textContent=num(stats.avgBsp)+' kn';$('maxBsp').textContent=num(stats.maxBsp)+' kn';$('avgTws').textContent=num(stats.avgTws)+' kn';$('rangeTws').textContent=num(stats.minTws)+'–'+num(stats.maxTws)+' kn';$('maneuverCount').textContent=stats.tacks+' / '+stats.gybes;$('courseCount').textContent=stats.changes;for(let key of ['up','reach','down']){$(key+'Share').textContent=Math.round(stats[key]*100)+'%';$(key+'Bar').style.width=(stats[key]*100)+'%'}requestAnimationFrame(drawProfile)}
function jumpTo(t){stopPlayback();setLiveTime(false);if(manifest){viewTime=clamp(t,Date.parse(manifest.steps[0].valid_time),Date.parse(manifest.steps.at(-1).valid_time));updateTime()}}
function profileBounds(){let r=profileCanvas.getBoundingClientRect();return {w:r.width,h:r.height,left:37,right:12,top:15,bottom:29}}
function drawProfile(){if(path.length<2||$('analytics').hidden)return;let {w,h,left,right,top,bottom}=profileBounds();if(!w||!h)return;let dpi=Math.min(devicePixelRatio||1,2);profileCanvas.width=w*dpi;profileCanvas.height=h*dpi;let c=profileCtx;c.setTransform(dpi,0,0,dpi,0,0);let t0=path[0].time,t1=path.at(-1).time,span=Math.max(1,t1-t0),angular=$('profileMode').value==='angle',a=angular?'twa':'bsp',b=angular?'hdg':'tws',max=angular?360:Math.max(5,Math.ceil(Math.max(...path.slice(1).map(p=>Math.max(p.bsp,p.tws)))/5)*5),X=t=>left+(t-t0)/span*(w-left-right),Y=v=>h-bottom-v/max*(h-bottom-top);c.font='11px system-ui';c.fillStyle='#9fb3c5';c.strokeStyle='#284153';for(let i=0;i<=4;i++){let v=max*i/4,y=Y(v);c.beginPath();c.moveTo(left,y);c.lineTo(w-right,y);c.stroke();c.fillText((Number.isInteger(v)?String(v):v.toFixed(1))+(angular?'°':''),4,y+4)}for(let i=0;i<=4;i++){let t=t0+span*i/4,x=X(t);c.fillText(new Date(t).toLocaleTimeString('hr-HR',{hour:'2-digit',minute:'2-digit'}),Math.min(w-33,Math.max(left-10,x-14)),h-8)}
function value(p,field){return field==='hdg'?(p.mode==='TWA'?(p.actualHdg??p.hdg):p.hdg):field==='twa'&&p.mode==='TWA'?Math.abs(p.signed):p[field]}
function plot(field,color){c.strokeStyle=color;c.lineWidth=2;c.beginPath();let last=null;for(let i=1;i<path.length;i++){let p=path[i],x=X(path[i-1].time),v=value(p,field),y=Y(v);if(i===1||field==='hdg'&&last!==null&&Math.abs(last-v)>180)c.moveTo(x,y);else c.lineTo(x,y);c.lineTo(X(p.time),y);last=v}c.stroke()}
plot(a,'#51e7b5');plot(b,'#65baff');let cursor=profileHover??viewTime;if(cursor>=t0&&cursor<=t1){let x=X(cursor),i=profileIndex(path,cursor),p=path[i];c.strokeStyle='#e8f4fd';c.lineWidth=1;c.setLineDash([3,3]);c.beginPath();c.moveTo(x,top);c.lineTo(x,h-bottom);c.stroke();c.setLineDash([]);for(let [f,color] of [[a,'#51e7b5'],[b,'#65baff']]){c.beginPath();c.arc(x,Y(value(p,f)),4,0,Math.PI*2);c.fillStyle=color;c.fill()}}
let i=profileIndex(path,viewTime);document.querySelectorAll('#maneuvers tr[data-segment]').forEach(tr=>tr.classList.toggle('active-row',viewTime>=t0&&viewTime<=t1&&Number(tr.dataset.segment)===i));}
function profileTime(e){let r=profileCanvas.getBoundingClientRect(),b=profileBounds(),f=clamp((e.clientX-r.left-b.left)/(b.w-b.left-b.right),0,1);return path[0].time+f*(path.at(-1).time-path[0].time)}
profileCanvas.onpointermove=e=>{if(path.length<2)return;profileHover=profileTime(e);let p=path[profileIndex(path,profileHover)];$('profileTip').textContent=fmt(profileHover)+' · BSP (prosjek) '+num(p.bsp)+' kn · TWS (korak) '+num(p.tws)+' kn · '+commandLabel(p)+' · HDG '+headingLabel(p);$('profileTip').hidden=false;drawProfile()};profileCanvas.onpointerleave=()=>{profileHover=null;$('profileTip').hidden=true;drawProfile()};profileCanvas.onclick=e=>{if(path.length>1)jumpTo(profileTime(e))};$('profileMode').onchange=()=>{$('profileLegend').innerHTML=$('profileMode').value==='angle'?'<span><i style="background:#51e7b5"></i> TWA · zadani/prog. kut</span><span><i style="background:#65baff"></i> HDG · zadani/prog. kurs</span>':'<span><i style="background:#51e7b5"></i> BSP · prosjek segmenta</span><span><i style="background:#65baff"></i> TWS · vjetar</span>';drawProfile()};$('changesOnly').onchange=showResults;new ResizeObserver(drawProfile).observe(profileCanvas);
function renderTactics(){let el=$('tactical');el.hidden=!referenceRoutingReady()||path.length<2;if(el.hidden)return;let a=path[0],p=path[1],b=selectedBoat(),q=readRoutePoint(a,p,0);$('firstSail').textContent=q?sailAdviceText(q,b,num):'—';let target=targetPosition(a,points.map(targetForAdvice).find(validTarget)||path.at(-1));$('tacticalStatus').textContent=(routeStale?'Prethodna prognoza · ':'')+'Plan od '+fmt(a.time)+' · '+num(a.lat,4)+'°, '+num(a.lon,4)+'°';$('adviceHdg').dataset.mode=p.mode==='TWA'?'TWA':'HDG';$('adviceHdg').textContent=p.mode==='TWA'?'TWA '+num(p.signed,1)+'°':num(p.hdg,0)+'°';$('adviceTwa').textContent=q?num(q.twa,1)+'°':'—';$('adviceBsp').textContent=q?num(q.bsp,2)+' kn':'—';$('adviceVmg').textContent=q?num(q.vmg,2)+' kn':'—';let maneuver=path.slice(2).find((q,i)=>{let a=path[i+1];return q.mode!==a.mode||(q.mode==='TWA'?Math.abs(lonNorm(q.signed-a.signed))>=.25:diff(q.hdg,a.hdg)>=.25)});$('adviceNext').textContent=maneuver?fmt(path[path.indexOf(maneuver)-1].time)+' · '+(maneuver.mode==='TWA'?'TWA '+num(maneuver.signed,1):'HDG '+num(maneuver.hdg,0))+'°':'Drži plan';let pos=positionAt(path,Math.min(path.at(-1).time,a.time+21600000)),future=!routeStale&&pos&&wind(pos.lat,pos.lon,Math.min(path.at(-1).time,a.time+21600000));$('adviceWind').textContent=future?num(future.tws,1)+' kn'+(path.at(-1).time<a.time+21600000?' (na cilju)':''):'—';let steering=routeStale?null:compareSteering(a,p.actualHdg??p.hdg,wind,b,target);$('steeringAdvice').textContent=steering&&steering.every(q=>q.progress!==null)?'Usporedba držanja prvog kursa kroz 1 h (bez provjere kopna): '+steering.map(q=>q.mode+' '+num(q.progress,2)+' NM prema oznaci').join(' · '):'Usporedba HDG/TWA nije dostupna.';let perf=routeStale?null:tacticalPerformance(path,wind,b,target,land,60);let panel=$('performance21');panel.replaceChildren();if(perf){let line=t=>{let d=document.createElement('div');d.textContent=t;panel.append(d)};line('Drži početnu naredbu približno '+num(perf.hold,0)+' min do sljedeće promjene prema planu.');line('Simulacija '+num(perf.minutes,0)+' min · napredak prema sljedećoj oznaci:');for(let r of perf.results)line(r.mode+' · '+(r.reason?'neizvedivo: '+r.reason:num(r.progress,2)+' NM'));if(perf.best){let plan=perf.results.find(r=>r.mode==='PLAN');line('Najveći lokalni napredak: '+perf.best.mode+(plan.progress!==null?' · '+num(perf.best.progress-plan.progress,2)+' NM prema planu':'')+' (nije nova ETA niti potvrda prolaska gatea).')}for(let w of perf.shifts)line('+'+w.hours+' h · '+num(w.tws,1)+' kn / '+num(w.twd,0)+'° · promjena '+(w.shift>=0?'+':'')+num(w.shift,0)+'°');if(!land)line('Upozorenje: maska kopna nije učitana.')}else panel.textContent='Izračunaj novu rutu za taktičku simulaciju.';let risk=routeOptions[activeRoute]?.risk||[];$('riskAdvice').textContent=(routeOptions[activeRoute]?.partial?'Osjetljivost vremena do kraja djelomične rute':'Osjetljivost ETA')+' na promjenu vjetra uz istu putanju i ostvarene kurseve (nije ponovni TWA izračun):';$('riskRows').replaceChildren();for(let r of risk){let d=document.createElement('div');d.textContent=r.label+' · '+(r.delta===null?'izvan horizonta / nema napretka':(r.delta>=0?'+':'')+num(r.delta,0)+' min');$('riskRows').append(d)}}
function targetForAdvice(p){return routingTarget(p)}
const altColors=['#65e6bc','#e9b05d','#bb9bef'];
function riskScore(r){return r.risk?.length&&r.risk.every(x=>Number.isFinite(x.delta))?Math.max(0,...r.risk.map(x=>x.delta)):Infinity}
function chooseDisplayed(results,max){let r=choosePrecisionBaseline(results);return [{...r,color:altColors[0],stable:true}]}
function renderRouteOptions(){let wrap=$('routeOptions');if(!wrap)return;wrap.hidden=routeOptions.length<=1||!!routeOptions[1]?.safeFinishAlternative;wrap.replaceChildren();if(!routeOptions.length)return;for(let [i,r] of routeOptions.entries()){let end=r.path.at(-1),risk=(r.risk||[]).map(x=>x.delta).filter(Number.isFinite),worst=r.risk?.some(x=>x.delta===null)?'nepotpun':risk.length?('+'+num(Math.max(0,...risk),0)+' min'):'—',delta=Math.round((end.time-routeOptions[0].path.at(-1).time)/60000),btn=document.createElement('button');btn.className='route-option'+(i===activeRoute?' selected':'');btn.style.setProperty('--route-color',r.color);btn.setAttribute('aria-pressed',String(i===activeRoute));btn.innerHTML='<span class="route-swatch"></span><span><b>'+(i===0?r.partial?'Najbolji pronađeni nastavak':'Najbrža pronađena':'Alternativa '+i)+(r.race?' · Race Optimizer':r.smart?' · Smart 2.0':' · Klasična')+(r.preview?' · brza procjena':'')+(r.global?' · više gateova':'')+(r.stable?' · stabilnija':'')+'</b><small>'+(r.partial?'Do '+fmt(end.time)+' · '+r.completedLegs+'/'+points.length+' oznaka · '+num(r.remaining,1)+' NM do iduće':'ETA '+fmt(end.time)+' · '+num(end.total)+' NM · rizik '+worst)+'</small></span><strong>'+(r.partial?'Djelomična':delta===0?'Najbrža':'+'+delta+' min')+'</strong>';btn.onclick=()=>selectRoute(i);wrap.append(btn)}}
function selectRoute(i){hideRouteTip();activeRoute=i;if($('finishReturnFastest'))$('finishReturnFastest').hidden=!(i===1&&routeOptions[1]?.safeFinishAlternative);path=routeOptions[i].path;iso=[];renderRouteOptions();showResults();draw()}
function distinctRoute(a,b){if(!!a.partial!==!!b.partial||a.completedLegs!==b.completedLegs)return true;let ap=a.path,bp=b.path;if(Math.abs(ap.at(-1).time-bp.at(-1).time)>30000)return true;function at(path,f){let total=path.at(-1).total,t=total*f,i=1;while(i<path.length-1&&path[i].total<t)i++;let p=path[i-1],q=path[i],x=clamp((t-p.total)/Math.max(1e-10,q.total-p.total),0,1);return {lat:p.lat+(q.lat-p.lat)*x,lon:lonNorm(p.lon+lonNorm(q.lon-p.lon)*x)}}for(let i=0;i<=30;i++)if(distance(at(ap,i/30),at(bp,i/30))>.12)return true;return false}
function cancelRouting(){stop=true;if(routeWorker){routeWorker.terminate();routeWorker=null}if(workerReject){let reject=workerReject;workerReject=null;reject(Error('Izračun zaustavljen.'))}}
$('sailChoice').onchange=()=>{invalidate();updatePolarMeta();updateRoutingAvailability();drawPolar()};$('manualSailNotice').onclick=()=>{$('openAdvanced').click();$('sailSettings').open=true;$('sailChoice').focus()};$('monitorAlerts').onchange=()=>{persist();if(!$('monitorAlerts').checked){cancelMonitor();clearRouteAlert();alertStatus('Pozadinska provjera isključena.')}else{lastMonitorCheck=null;maybeMonitor()}};$('cancel').onclick=()=>{recalcPending=false;cancelRouting()};
function workerRequest(msg,kind,onProgress){
 const started=performance.now(),profile=manualTiming;
 let logged=false;
 const record=status=>{if(!logged&&profile){logged=true;profile.stages.push({phase:msg.type,elapsedMs:Math.round(performance.now()-started),status});}};
 return new Promise((resolve,reject)=>{
  workerReject=e=>{record('cancelled');reject(e);};
  routeWorker.onmessage=({data:d})=>{
   if(d.type==='progress'){onProgress?.(d.progress);return;}
   if(d.type==='error'){workerReject=null;record('error');reject(Error(d.message));}
   else if(d.type===kind){workerReject=null;record('complete');resolve(d.result);}
  };
  routeWorker.onerror=e=>{workerReject=null;record('error');routeWorker?.terminate();routeWorker=null;reject(Error(e.message||'Radnik se nije pokrenuo.'));};
  try{routeWorker.postMessage(msg);}catch(e){workerReject=null;record('error');reject(e);}
 });
}


$('nightBudget').onclick=()=>{if($('calculate').disabled)return;nightBudgetRequested=true;$('calculate').click();};
$('gate2Quick').onclick=()=>{if($('calculate').disabled)return;gate2Requested=true;$('calculate').click();};
$('calculate').onclick=async()=>{
 const requestGate2=gate2Requested;gate2Requested=false;
 const requestNightBudget=nightBudgetRequested;nightBudgetRequested=false;
 if(routing||loading||coastPreparing||positionPreparing||!manifest)return;
 if(!referenceRoutingReady()){$('progress').textContent='Pričekaj aktivaciju WASM-a ili učitaj lokalnu datoteku u Postavkama.';return;}
 requireReference(selectedBoat());
 // The fresh-fix callback may invalidate and clear routeOptions. Capture
 // the full last accepted route BEFORE it runs, not after.
 const priorBeforeFix=routeOptions[0];preserveWhale(priorBeforeFix);
 let fix;positionPreparing=true;updateRoutingAvailability();
 try{if(ownPosition?.mode()==='game')$('progress').textContent='Provjeravam svježu stvarnu poziciju broda…';fix=await ownPosition?.ensureFresh();}
 catch(e){$('progress').textContent=e.message;return;}
 finally{positionPreparing=false;updateRoutingAvailability();}
 if(routing||loading||coastPreparing||!manifest)return;
 if(whaleFirstScope())retainPriorWhaleGate(routeOptions[0],activeRoutingTargets(),selectedBoat());
 safeFinishUI?.clear();if(routeOptions[1]?.safeFinishAlternative){routeOptions=routeOptions.slice(0,1);selectRoute(0);}
 const positionIdentity=fix?ownPosition?.identity():null;let s=fix?.start??start(),targets=activeRoutingTargets(),departure=fix?.departure??(instantDeparture?Date.now():Date.parse($('departure').value)),avoid=$('avoid').checked;try{
if(!fix&&instantDeparture)setDeparture(departure);if(!valid(s)||points.map(target).some(p=>!validTarget(p))||targets.some(p=>!validTarget(p)))throw Error('Unesi valjane decimalne koordinate broda i svih oznaka. Gate mora imati dva različita kraja.');
if(!$('simulationSpeed').checkValidity()||!$('simulationSpeed').value)throw Error('Unesi faktor simulacije od 0,1 do 100.');
if(!Number.isFinite(departure)||departure<Date.parse(manifest.steps[0].valid_time)||departure>=Date.parse(manifest.steps.at(-1).valid_time))throw Error('Polazak mora biti unutar učitane prognoze.');
if(avoid){const signature=JSON.stringify([s,targets]);coastPreparing=true;try{await ensureCoast(s,targets);}finally{coastPreparing=false;}if(signature!==JSON.stringify([start(),activeRoutingTargets()]))throw Error('Pozicija ili oznake promijenjene su tijekom učitavanja obale. Ponovi izračun.');}
if(avoid&&!land)throw Error('Pričekaj učitavanje kopna.');
if(avoid&&[s,...targets.filter(p=>p.type!=='gate')].some(p=>land.point(p)))throw Error('Početak ili točkasta oznaka nalazi se na kopnu prema učitanoj maski obale.');
rememberAlertRaceStart(departure);syncAlertThreshold();cancelMonitor();clearRouteAlert();manualTiming={started:performance.now(),stages:[],logicalCores:navigator.hardwareConcurrency??null};routing=true;if(parent!==window)parent.postMessage({type:'ls-manual-routing',race:raceId,active:true},location.origin);stop=false;lastRunConfig=true;setMode(null);hideRouteTip();iso=[];routeQuality=$('quality').value;let snap={manifest,frames,calibration:{...settings},referenceBytes},routeKey=forecastKey(manifest),opts={start:s,targets,markSettings:markSettings(whaleGateActive()?points.slice(0,1):points),departure,positionSource:fix?'game':'manual',observationTick:fix?.tick??null,routeStrategy:whaleGateActive()?'race':$('routeStrategy').value,...(whaleFirstScope()?{whaleFollow:whaleFollow()}:{}),...(whaleGateActive()?{whaleNextGate:true}:{}),quality:routeQuality,boat:selectedBoat(),steeringMode:pureWhale({boat:selectedBoat()})?'twa':$('steeringMode').value,step:Number($('step').value),tacticalOptimizer:$('tacticalOptimizer').checked,avoid,maxTime:whaleHorizon(departure,Date.parse(manifest.steps.at(-1).valid_time),Number($('horizon').value),selectedBoat())};renderRouteOptions();showResults();$('calculate').disabled=true;$('cancel').hidden=false;$('cancel').textContent='Zaustavi izračun';
if(requestGate2){
 $('progress').textContent='Drugi gate · provjeravam brže varijante iz aktualne pozicije…';
 const q={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)};
 const r=await quickGate2Route(q,snap.manifest,snap.calibration);
 if(!r||stop||routeKey!==forecastKey(manifest))throw Error('Brža gate varijanta nije potvrđena na ovoj poziciji/prognozi. Redovni izračun je nepromijenjen.');
 routeOptions=[{...r,color:altColors[0]}];routeDebugContext={...snap,positionIdentity,performanceProfile:manualTiming?{totalMs:Math.round(performance.now()-manualTiming.started),logicalCores:manualTiming.logicalCores,stages:manualTiming.stages.slice()}:null,options:opts,quality:routeQuality,race:true};
 routeForecast=routeKey;routeStale=false;selectRoute(0);
 $('progress').textContent='Potvrđena brža ruta · drugi gate −'+Math.round(r.gate2Challenger.gateSavedMs/1000)+' s · cilj −'+Math.round(r.gate2Challenger.savedMs/1000)+' s u odnosu na ponovno simuliranu referencu.';
 saveRaceSnapshot();return;
}
if(requestNightBudget){
 $('progress').textContent='Noćna ruta · provjeravam aktualnu poziciju, GFS, kopno i svih 10 waypointova…';
 const q={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)};
 const r=await nightBudgetRoute(q,snap.manifest,snap.calibration);
 if(!r||stop||routeKey!==forecastKey(manifest))throw Error('Noćna ruta s 10 waypointova nije potvrđena na ovoj poziciji/prognozi. Redovni izračun je nepromijenjen.');
 routeOptions=[{...r,color:altColors[0]}];routeDebugContext={...snap,positionIdentity,performanceProfile:manualTiming?{totalMs:Math.round(performance.now()-manualTiming.started),logicalCores:manualTiming.logicalCores,stages:manualTiming.stages.slice()}:null,options:opts,quality:routeQuality,race:true};
 routeForecast=routeKey;routeStale=false;selectRoute(0);
 $('progress').textContent='Noćna ruta: '+r.nightBudget.count+' budućih HDG naredbi do 08:30 · Autosail · potvrđeni gate i cilj prema aktivnom GFS-u.';
 saveRaceSnapshot();return;
}
if(pureWhale(opts)){
 // A separate solver, not a cosmetic conversion of a mixed HDG route.
 opts={...opts,forecastRunKey:routeKey,steeringMode:'twa',routeStrategy:'race',race:true};
 const prior=routeOptions[0]??priorBeforeFix,history=[...routeHistory];
 const fingerprint=await Promise.resolve().then(()=>crypto.subtle.digest('SHA-256',snap.referenceBytes)).then(b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')).catch(()=>null);
 const calibrationKey={...snap.calibration,reference:fingerprint,...(land?.galapagos?{coast:'galapagos-71830'}:{}),...(land?.sardinia?{sardiniaCoast:'sardinia-71851'}:{})};
 const alertPack=whaleAlertSeedPack([...readAlertHistory(raceStorage),...alertHistory],opts);
 const inputKey=fingerprint?whaleInputKey({...opts,gateTailVersion:71831,microVersion:71850,...(land?.galapagos?{islandCorridorVersion:71847}:{}),...(alertPack.key?{alertSeedKey:alertPack.key}:{})},routeKey,calibrationKey):null;
 const scope=whalePlanScope(opts,routeKey,calibrationKey);
 const bestPast=[prior,...whalePinned,...whaleCache.values()].filter(r=>identifyWhalePlan(r)===scope).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time)[0];
 const cached=cachedWhaleRoute(prior,inputKey)??cachedWhaleRoute(whaleCache.get(inputKey),inputKey)??whalePinned.map(r=>cachedWhaleRoute(r,inputKey)).find(Boolean);
 try{const rec=routeHistoryRecord(prior,opts.targets,opts.boat);if(rec)history.unshift(rec);}catch{}
 const seeds=[...uniqueWhaleSeeds([prior,priorBeforeFix,...whalePinned,...whaleCache.values()]),...alertPack.seeds];
 const progress=p=>{$('progress').textContent=p.phase==='back-turn-cleanup'?'Provjera nepotrebnih okreta · '+p.tested+'/'+p.total:p.phase==='micro-tactics'?'Kitovi · preciziranje sekundi i kutova · '+p.tested+'/'+p.total:p.phase==='whale-joint-gate'?'Kitovi · uspoređujem točke presijecanja gatea':p.phase==='whale-joint-exit'?'Kitovi · provjeravam izlaz nakon gatea':p.phase==='whale-joint-reference'||p.phase==='whale-joint-finish'?'Kitovi · provjeravam nastavak do cilja':p.phase==='whale-fine-gate'?'Kitovi · precizna neovisna pretraga prilaza gateu'+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-island-corridor'?'Kitovi · ispitujem istočni koridor oko otoka'+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-gate-tail'?'Kitovi · ponovni prilaz gateu '+(p.branchIndex??'')+'/'+(p.branches??3)+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-maneuver-optimize'?'Kitovi · optimizacija udaljenih manevara · '+(p.tested??0)+' provjera'+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-early-corridor'?'Kitovi · alternativni TWA koridor '+(p.branchIndex??'')+'/'+(p.branches??3)+' · '+(p.branchMinutes||'preciziranje')+(p.branchMinutes?' min':'')+' · '+(p.tested??0)+' provjera'+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-simple-ocean'?'Kitovi · dulji zaključani TWA · '+p.tested+' provjera'+(Number.isFinite(p.eta)?' · najbolji ETA '+fmt(p.eta):''):p.phase==='whale-pure-polish'?'Kitovi · zaključani TWA · preciziranje okreta · '+p.tested+' provjera':'Kitovi · isključivo zaključani TWA · oznaka '+((p.leg??0)+1)+' · '+(Number.isFinite(p.remaining)?num(p.remaining,0)+' NM':'');};
 $('progress').textContent='Kitovi · tražim najbržu rutu isključivo zaključanim TWA…';
 if(!cached&&typeof Worker!=='undefined')try{routeWorker=new Worker(new URL(workerFile(opts),import.meta.url),{type:'module'});const ready=await workerRequest({type:'setup',context:{...snap,options:opts},avoid},'ready');if(!ready?.referenceActive)throw Error('Radnik nije potvrdio WASM');}catch(e){if(stop)throw e;routeWorker?.terminate();routeWorker=null;requireReference(opts.boat);}
 let r=cached??(routeWorker?await workerRequest({type:'whale-pure',id:50,history:history.slice(0,whaleHistoryLimit),seeds},'whale-pure-result',progress):await solvePureWhaleRoute({...opts,forecastRunKey:manifestWhaleKey(snap.manifest),wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop},{history:history.slice(0,whaleHistoryLimit),seeds,progress}));
 if(!stop&&routeKey===forecastKey(manifest)&&!microAlreadyChecked(r)&&microEligible(r,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null})){
  const microProgress=p=>{$('progress').textContent=(p.phase==='back-turn-cleanup'?'Provjera nepotrebnih okreta · ':'Kitovi · preciziranje sekundi i kutova · ')+p.tested+'/'+p.total;};
  try{const improved=routeWorker?await workerRequest({type:'micro-tactics',id:72,result:r},'micro-tactics-result',microProgress):await safeMicroTactics(r,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)},{progress:microProgress});
   if(!stop&&routeKey===forecastKey(manifest)&&improved?.commandAudit?.checked&&improved.path.at(-1).time<=r.path.at(-1).time)r=improved;
  }catch{}
 }
 if(stop)throw Error('Izračun zaustavljen.');
 if(!onlyTwa(r)||!r.commandAudit?.checked)throw Error('Kitovi: nije potvrđena isključivo zaključana TWA ruta.');
 if(Math.abs(r.path[0].time-opts.departure)>1||Math.abs(r.path[0].lat-opts.start.lat)>1e-8||Math.abs(r.path[0].lon-opts.start.lon)>1e-8)throw Error('Ruta ne počinje na odabranoj poziciji.');
 routeOptions=[{...r,whaleInputKey:inputKey,whalePlanScope:scope,color:altColors[0]}];
 preserveWhale(routeOptions[0]);
 if(inputKey&&!r.partial){whaleCache.set(inputKey,routeOptions[0]);while(whaleCache.size>3)whaleCache.delete(whaleCache.keys().next().value);}
 routeDebugContext={...snap,positionIdentity,performanceProfile:manualTiming?{totalMs:Math.round(performance.now()-manualTiming.started),logicalCores:manualTiming.logicalCores,stages:manualTiming.stages.slice()}:null,options:opts,quality:routeQuality,race:true};
 routeForecast=routeKey;routeStale=routeKey!==forecastKey(manifest);selectRoute(0);
 if(!r.partial&&!routeStale)try{addRouteHistory(routeHistoryRecord(r,opts.targets,opts.boat));rememberAlertPlan(r,opts.targets);}catch{}
 const oldEta=bestPast?.path?.at(-1)?.time,newEta=r.path.at(-1).time;
 const regression=!r.partial&&Number.isFinite(oldEta)&&newEta>oldEta+1000;
 const oldTick=bestPast?.path?.[0]?.time;
 const etaNote=regression?' · Prethodni ETA '+fmtCommand(oldEta)+'; sada '+fmtCommand(newEta)+' (+'+Math.round((newEta-oldEta)/1000)+' s). '+(oldTick!==opts.departure?'Novi polazni tick/vrijeme; stari plan ostaje u memoriji.':'Isti polazni trenutak; stari plan nije potvrđen s aktualnim ulazima i ostaje u memoriji.'):'';
 $('progress').textContent=(cached?'Isti ulazi · zadržana najbrža potvrđena ruta. ':r.partial?'Djelomična ruta · sljedeća oznaka još nije potvrđena. ':'Izračun završen. ')+(r.whalePureTwa.incumbent?.selected&&!cached?'Zadržana brža prethodna ruta nakon ponovne simulacije. ':'')+'Kitovi · 100% zaključani TWA · '+r.whalePureTwa.groups+' naredbi · 0 HDG · potvrđena putanja.'+etaNote;const gl=r.whalePureTwa.gateLookahead,jg=r.whalePureTwa.jointGate;if(gl?.status==='adopted')$('progress').textContent+=' · Najbrži sam gate '+fmtCommand(gl.fastestGateEta)+'; odabran '+fmtCommand(gl.selectedGateEta)+' (+'+Math.max(0,Math.round((gl.selectedGateEta-gl.fastestGateEta)/1000))+' s) radi boljeg izlaza; procjena cilja '+fmtCommand(gl.finishEta)+'.';else if(jg?.status==='adopted')$('progress').textContent+=' · Zajednički optimiziran gate i nastavak: '+Math.round(jg.savedMs/60000)+' min brže do cilja.';if(r.microTactics?.status==='adopted')$('progress').textContent+=' · Preciziranje: −'+comparisonDuration(r.microTactics.savedMs)+' ETA.';saveRaceSnapshot();return;
}
const fullWhaleOpts=whaleFullMode(opts)?{...opts,whaleNextGate:false,race:$('raceOptimizer').checked}:null;
if(fullWhaleOpts){opts=firstGateOptions(fullWhaleOpts);targets=opts.targets;}
else if(whaleFirstScope()&&!opts.whaleNextGate){opts=firstGateOptions(opts);targets=opts.targets;}
let variants=[{variant:0,quality:routeQuality,smart:true,race:$('raceOptimizer').checked,global:targets.slice(0,-1).some(g=>g.type==='gate')},{variant:0,quality:routeQuality,smart:false,race:false,global:false}];let results=[],failed=0,enduranceNote='';
const useEndurance=!opts.whaleNextGate&&enduranceEnabled(),useAdaptive=!opts.whaleNextGate&&$('routeStrategy').value==='adaptive';
if(typeof Worker!=='undefined'){try{routeWorker=new Worker(new URL(workerFile(opts),import.meta.url),{type:'module'});const ready=await workerRequest({type:'setup',context:{...snap,options:opts},avoid},'ready');if(!ready?.referenceActive)throw Error('Radnik nije potvrdio WASM')}catch(e){if(stop)throw e;routeWorker?.terminate();routeWorker=null;requireReference(opts.boat);$('progress').textContent='Radnik nije dostupan; računanje s WASM-om u glavnoj niti.'}}
let pair=null;
if(routeWorker&&!stop&&variants.length===2){try{
 const progress=p=>{$('progress').textContent='Optimizacija rute · varijanta '+((p.variantIndex??0)+1)+'/'+variants.length+' · oznaka '+(p.leg+1)+' · '+(!Number.isFinite(p.remaining)?'—':num(p.remaining)+' NM')+' · '+p.frontier+' kandidata';};
 $('progress').textContent='Računam postojeće varijante rute…';
 pair=await workerRequest({type:'run-pair',id:20,configs:variants},'run-pair-result',progress);
 if(!Array.isArray(pair)||pair.length!==variants.length)pair=null;
}catch(e){if(stop)throw e;pair=null;}}
for(let [j,config] of variants.entries()){let {variant,refine,quality}=config;
if(stop)break;$('progress').textContent='Računam jednu najbolju rutu…';
try{let onProgress=p=>{$('progress').textContent='Optimizacija rute'+(config.global?' · više gateova':'')+' · oznaka '+(p.leg+1)+(p.gateZone?' · dio gatea '+p.gateZone+'/'+(p.gateZones||5):'')+' · '+(!Number.isFinite(p.remaining)?'—':num(p.remaining)+' NM')+' · '+p.frontier+' kandidata'+(p.branch?' · grana '+p.branch+'/'+p.branches:'')};let snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);if(pair&&!pair[j].ok)throw Error(pair[j].error);let result=pair?pair[j].result:routeWorker?await workerRequest({type:'run',id:j,config},'result',onProgress):await (config.global?routeAcrossGates:route)({...opts,...config,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop,onProgress});if(!routeWorker&&!stop){const raw=result;if(opts.steeringMode!=='twa')result=await stabilizeRoute(raw,{...opts,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop});const [primary,...others]=collectRoutes(result,raw);result={...primary,optimizationCandidates:others}}for(const candidate of collectRoutes(result)){candidate.smart=!!config.smart;candidate.race=!!config.race;candidate.preview=!!config.preview;candidate.searchQuality=quality;results.push(candidate)}

}catch(e){if(stop)break;failed++;if(variants.length===1)throw e;console.warn('Varijanta '+variant+': '+e.message)}
}
let sardiniaSafeFallback=null,sardiniaRecoveryAttempted=false;
if(!stop&&avoid&&land?.sardinia&&opts.boat.name!=='Xmas Whale'&&!results.some(r=>!r.partial&&r.completedLegs===targets.length)){
 sardiniaRecoveryAttempted=true;
 const q={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land,cancel:()=>stop};
 const progress=p=>{$('progress').textContent='Detaljna obala Sardinije i Korzike · tražim plovni koridor…';};
 progress({});
 try{if(routeWorker)try{sardiniaSafeFallback=await workerRequest({type:'sardinia-recovery',id:75},'sardinia-recovery-result',progress);}catch(e){if(!stop)sardiniaSafeFallback=await recoverSardiniaRoute(q,{progress});}
 else sardiniaSafeFallback=await recoverSardiniaRoute(q,{progress});
 if(!stop&&sardiniaSafeFallback?.commandAudit?.checked)results.push(sardiniaSafeFallback);
 }catch(e){if(!stop)console.warn('Sardinia recovery:',e.message);}
}
if(stop&&!results.length)throw Error('Izračun zaustavljen.');if(!results.length)throw Error(stop?'Izračun zaustavljen.':'Ruta nije pronađena kroz sve zadane oznake. Provjeri gateove, kopno i vrijeme.');
routeOptions=chooseDisplayed(results,1);
if(!stop){
 const initial=routeOptions[0],precisionProgress=p=>{$('progress').textContent='Preciziranje kursa · '+p.windows+' provjera · '+p.accepted+' fizički potvrđenih poboljšanja';};
 $('progress').textContent='Preciziram kurs i provjeravam cik-cak manevre…';
 try{
  const snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);
  const updated=routeWorker?await workerRequest({type:'precision',id:variants.length,result:initial},'precision-result',precisionProgress):await (opts.steeringMode==='twa'?refineTwaHolds:refineSteering)(initial,{...opts,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop,onProgress:precisionProgress});
  if(updated?.path?.length&&!stop)routeOptions[0]=updated;
 }catch(e){if(!stop)console.warn('Preciziranje preskočeno: ',e.message);}
}
if(!stop&&!opts.whaleNextGate&&opts.tacticalOptimizer&&!routeOptions[0].partial){
 const initial=routeOptions[0],alternatives=results.filter(r=>!r.partial&&r.path?.length&&r.path.at(-1).time<initial.path.at(-1).time-1000).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time).slice(0,4).map(({iso,...r})=>r);
 const tacticalProgress=p=>{$('progress').textContent='Taktička optimizacija · '+p.tested+' provjera · '+(p.bestSavedMs>0?'ušteda '+Math.round(p.bestSavedMs/1000)+' s':'izvorna ruta ostaje brža');};
 $('progress').textContent='Taktička optimizacija · uspoređujem trenutke okreta i cik-cak putanje…';
 try{
  const snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);
  const updated=routeWorker?await workerRequest({type:'tactical',id:variants.length+1,result:initial,candidates:alternatives},'tactical-result',tacticalProgress):await refineTacticalETA(initial,{...opts,tacticalBudgetMs:Infinity,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop,onProgress:tacticalProgress},alternatives);
  if(updated?.path?.length&&!stop&&!updated.partial&&updated.path.at(-1).time<=initial.path.at(-1).time)routeOptions[0]={...updated,color:altColors[0]};
 }catch(e){if(!stop)console.warn('Taktička optimizacija preskočena:',e.message);}
}
let strategicScan=null,strategicRace=null,strategicOriginal=null,strategyNote='',stallNote='',rescuePrevious=null;
if(!stop&&!opts.whaleNextGate&&!routeOptions[0].partial){
 const original=routeOptions[0];strategicOriginal=original;
 const progress=p=>{$('progress').textContent='Strateška pretraga · dionica '+(p.leg+1)+' · '+p.tested+' višesatnih varijanti';};
 try{
  const snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);
  strategicScan=routeWorker?await workerRequest({type:'strategic',id:variants.length+3,result:original},'strategic-result',progress):await searchStrategicRoutes(original,{...opts,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop},{onProgress:progress});
  if(!stop){
   strategicRace=fastestStrategic(original,strategicScan);
   if(strategicScan.tested||strategicScan.candidates?.length)strategyNote=' · Strateška pretraga: '+strategicScan.tested+' varijanti'+(strategicRace!==original?' · potencijalna ušteda '+comparisonDuration(strategicRace.strategic.savedMs):'');
   if(strategicScan.budgetReached)strategyNote+=' · ograničena pretraga (najbolje potvrđeno)';
   if(strategicRace!==original&&(!useEndurance||strategicScan.budgeted)){if(useEndurance)results.push(original);routeOptions[0]={...strategicRace,color:altColors[0]};}
  }
 }catch(e){if(!stop){strategyNote=' · Strateška pretraga nije dovršena.';console.warn('Strateška pretraga:',e.message);}}
}
if(useEndurance&&!stop){
 const initial=routeOptions[0];
 if(initial.partial){enduranceNote=' · Endurance: cilj izvan horizonta; Race ruta.';}
 else{
  $('progress').textContent='Endurance · provjeravam prethodni GFS…';
  try{
   const previous=await getEndurancePrevious(snap);rescuePrevious=previous;
   if(stop)throw Error('Izračun zaustavljen.');
   if(!previous&&useAdaptive)enduranceNote=' · Adaptive: prethodni GFS nije dostupan; Race ruta.';
   else{
    const options={...opts,wind:(lat,lon,t)=>correctedWind(weather(snap.manifest,snap.frames,lat,lon,t),snap.calibration),land:avoid?land:null,cancel:()=>stop};
    const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:(lat,lon,t)=>correctedWind(weather(s.manifest,s.frames,lat,lon,t),snap.calibration)}));
    const alternatives=results.filter(r=>!r.partial&&r.path?.length).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time).slice(0,6).map(({iso,...r})=>r);
    const onProgress=p=>{$('progress').textContent=p.phase==='short-rejoin'?'Endurance · kratke taktičke varijante ('+p.tested+')':p.phase==='short-horizon'?'Endurance · puna provjera HDG '+p.heading+'°'+(Number.isFinite(p.leg)?' · oznaka '+(p.leg+1)+' · '+num(p.remaining)+' NM':'')+' · bez vremenskog prekida':p.phase==='direct'?'Endurance · dodatni prolazi kroz gateove ('+p.evaluations+' provjera)':p.phase==='neighborhood'?'Endurance · preciziranje kursa i okreta ('+p.tested+'/'+p.total+')':p.phase==='neighborhood-replay'?'Endurance · provjera novih putanja · GFS '+p.scenario:'Endurance · usporedba GFS '+p.scenario;};
    const selected=routeWorker?await workerRequest({type:'endurance',id:variants.length+2,result:initial,candidates:alternatives,previous,adaptive:useAdaptive,strategicScan,legacyBase:strategicOriginal},'endurance-result',onProgress):await selectEnduranceRoute(initial,alternatives,options,scenarios,{onProgress,adaptive:useAdaptive,strategicScan,legacyBase:strategicOriginal});
    if(!stop&&selected?.ok&&selected.result?.path?.length){routeOptions[0]={...selected.result,color:altColors[0]};const e=selected.metadata;enduranceNote=(e.legacyRetained?' · prethodna potvrđena taktika zadržana':'')+(useAdaptive?(e.adaptiveConfirmed?' · Adaptive potvrđen'+(e.finishPolicy?.mode==='adaptive-finish-guard'?' · zaštita ETA aktivna':''):' · Adaptive bez potvrde; obični Endurance'):'')+(e.finishPolicy?.mode==='current-gfs-first'?' · Prioritet aktualnog GFS-a':'')+' · Endurance: '+e.candidateCount+' ruta, '+e.scenarioIds.length+' GFS ciklusa · '+(e.selectedId==='race'?'Race ruta potvrđena':('razlika prema početnom ETA '+(e.currentEtaDeltaMs<0?'−':'+')+comparisonDuration(e.currentEtaDeltaMs)));}
    else enduranceNote=' · Endurance nije potvrđen; Race ruta. '+(selected?.reason||'');
    const sh=routeOptions[0].shortHorizon;if(sh)enduranceNote+=' · Početna taktika: '+(sh.status==='adopted'?'−'+comparisonDuration(sh.savedMs)+' ETA · '+sh.completed+'/'+sh.tested+' punih provjera':sh.status==='failed'?'provjera nije dovršena':sh.completed+'/'+sh.tested+' dovršenih pretraga · '+(sh.completed<sh.tested?'neke alternative nedovršene · ':'')+'izvorni plan zadržan');
   }
  }catch(e){if(!stop)enduranceNote=' · Endurance nije potvrđen; Race ruta.';}
 }
}
if(useEndurance&&!stop&&!routeOptions[0].endurance&&strategicRace&&strategicRace!==routeOptions[0])routeOptions[0]={...strategicRace,color:altColors[0]};
if(!stop&&!opts.whaleNextGate&&!routeOptions[0].partial&&firstRouteStall(routeOptions[0],opts.boat)){
 const seed=routeOptions[0];$('progress').textContent='Provjera zastoja · tražim brži izvedivi TWA/HDG plan…';
 try{
  const snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);
  const scenarios=[rescuePrevious,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:(lat,lon,t)=>correctedWind(weather(s.manifest,s.frames,lat,lon,t),snap.calibration)}));
  const progress=p=>{$('progress').textContent='Provjera zastoja · dionica '+(p.leg+1)+' · '+p.tested+' varijanti';};
  const checked=routeWorker?await workerRequest({type:'stall-rescue',id:variants.length+5,result:seed,previous:rescuePrevious},'stall-rescue-result',progress):await rescueStall(seed,{...opts,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop},scenarios,{onProgress:progress});
  if(!stop&&checked?.stallRescue?.status==='adopted'){routeOptions[0]={...checked,color:altColors[0]};stallNote=' · Provjera zastoja: −'+comparisonDuration(checked.stallRescue.savedMs)+' ETA';}
  else if(!stop)stallNote=opts.boat.name==='Naish Windsurf'&&seed.path[1]?.bsp<1?' · Naish: slab početni kurs; nema potvrđene brže alternative, provjeri ga u igri.':' · Provjera zastoja: nema potvrđene brže alternative';
 }catch(e){if(!stop)stallNote=' · Provjera zastoja nije dovršena; prethodni plan zadržan';}
}
if(!stop){
 const seed=routeOptions[0];$('progress').textContent='Završna provjera stvarnih naredbi · cijeli stupnjevi, gateovi i kopno…';
 try{
  const snapshotWind=makeCalibratedWind(snap.manifest,snap.frames,snap.calibration);
  const alternatives=collectRoutes(...results,strategicRace,strategicOriginal,...(strategicScan?.candidates??[]).map(c=>c.result),...(strategicScan?.directCandidates??[]).map(c=>c.result)).filter(r=>r.path!==seed.path).map(({iso,...r})=>r);
  const scenarios=[rescuePrevious,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:(lat,lon,t)=>correctedWind(weather(s.manifest,s.frames,lat,lon,t),snap.calibration)}));
  const progress=p=>{$('progress').textContent=p.phase==='back-turn-cleanup'?'Provjera nepotrebnih okreta · '+p.tested+'/'+p.total:p.phase==='micro-tactics'?'Preciziranje sekundi i kutova · '+p.tested+'/'+p.total:p.phase==='opening-tactics'?'Početne taktičke grane · '+p.tested+'/'+p.total:p.phase==='coherent-holds'?'Ujednačavanje HDG/TWA · '+p.tested+'/'+p.total:p.phase==='angle-holds'?'Ujednačavanje kutova · '+p.tested+'/'+p.total:p.phase==='universal-gate-tail'?'Neovisna pretraga prilaza gateu · '+p.tested+'/'+p.total:p.phase==='whale-turn-polish'?'Kitovi · preciziranje okreta · '+p.pass+'/'+p.totalPasses+' · '+p.tested+' simulacija':p.phase==='whale-search'?'Kitovi · vjetrovni koridori · dionica '+(p.leg+1)+' · '+num(p.remaining,0)+' NM · '+p.frontier+' kandidata':(p.phase==='strategic-front'||p.phase==='strategic-expansion')?'Neovisni vjetrovni koridori · '+(p.stage==='front'?'zone '+(p.bands??0)+' · '+(p.tested??0)+' koraka':'provjera cijele rute'):p.phase==='long-curves'?'Dugi TWA · '+(p.tested??0)+'/'+(p.total??0):p.phase==='peer-curve-history'?'Alternativne dionice · '+(p.tested??0)+'/'+(p.total??0):p.phase==='joint-rounds'?'Dublja provjera · plan '+(p.branch??1)+' · krug '+p.round+'/'+p.total:p.phase==='joint-maneuvers'?'Dublja pretraga · plan '+(p.branch??1)+' · krug '+(p.round??1)+'/'+(p.rounds??1)+' · '+({broad:'široka',refine:'precizna',joint:'manevri',polish:'završna'}[p.stage]??p.stage)+' · '+p.tested+'/'+p.total:p.phase==='whole-tack'?'Pretraga cijelog uzvjetrenog kraka':p.phase==='stable-history'?'Provjera najboljih spremljenih ruta · '+p.tested+'/'+p.total:p.phase==='long-tack'?'Dugi uzvjetreni okreti · '+p.tested+'/'+p.total:p.phase==='turn-pair'?'Taktički okreti · '+p.tested+'/'+p.total:p.phase==='strategic-position'?'Strateško pozicioniranje · '+p.tested+'/'+p.total:p.phase==='eta-first'?'Najbrži potvrđeni ETA · '+p.tested+'/'+p.total:p.phase==='mod70-coastal-vmg'?'MOD70 · VMG kroz obalne gateove':p.phase==='split-holds'?'Dugi kursovi · taktičke alternative · '+p.tested+'/'+p.total:p.phase==='mod70-short-coast'?'MOD70 · kratki obalni manevri · '+p.tested+'/'+p.total:p.phase==='strategic-rejoin'?'Neovisna pretraga manevara · '+p.tested+'/'+p.total:p.phase==='strategic-corridors'?'Strateški koridori · '+p.tested+'/'+p.total:p.phase==='route-continuity'?'Prethodni potvrđeni plan · '+p.tested+'/'+p.total:p.phase==='vor65-final-polish'?'VOR65 · završna optimizacija · '+p.tested+'/'+p.total:p.phase==='mod70-speed-angle'?'MOD70 · brži kutovi u jakom vjetru · '+p.tested+'/'+p.total:p.phase==='mod70-final-ocean-polish'?'MOD70 · završna oceanska taktika · '+(p.pass??p.tested)+'/'+(p.totalPasses??p.total):p.phase==='mod70-final-ocean'?'MOD70 · zadnja oceanska dionica · '+Math.round(p.remaining)+' NM':p.phase==='mod70-macro-polish'?'MOD70 · završna optimizacija nove rute · '+(p.pass??p.tested)+'/'+(p.totalPasses??p.total):p.phase==='mod70-macro-long'?'MOD70 · širi oceanski koridori · dionica '+p.leg+'/'+p.legs+' · '+p.branch+'/'+p.branches+' · '+Math.round(p.remaining)+' NM':p.phase==='mod70-macro'?'MOD70 · neovisna pretraga · dionica '+p.leg+'/'+p.legs+' · '+p.branch+'/'+p.branches+' · '+Math.round(p.remaining)+' NM':p.phase==='mod70-ocean-tail'?'MOD70 · neovisna oceanska dionica · '+p.tested+'/'+p.total:p.phase==='mod70-launch-corridor'?'MOD70 · neovisni početni koridori · '+p.tested+'/'+p.total:p.phase==='mod70-continuity'?'MOD70 · prethodni plan · '+p.tested+'/'+p.total:p.phase==='mod70-residual'?'MOD70 · završna provjera rute · '+p.tested+'/'+p.total:p.phase==='mod70-storm-angle'?'MOD70 · jaki vjetar i VMG · '+p.tested+'/'+p.total:p.phase==='mod70-storm'?'MOD70 · oluja i oštri okreti · '+p.tested+'/'+p.total:p.phase==='mod70-reach-rejoin'?'MOD70 · širina taktičkog okreta · '+p.tested+'/'+p.total:p.phase==='mod70-initial-rejoin'?'MOD70 · početni manevar · '+p.tested+'/'+p.total:p.phase==='zigzag-rejoin'?'MOD70 · cijeli taktički odsječak · '+p.tested+' pretraga':p.phase==='mod70-vmg'?'MOD70 · VMG i brzina okreta · '+p.tested+' provjera':p.phase==='extended-tactics'?'Proširena taktička provjera · '+p.tested+'/'+p.total:p.phase==='wind-corridor'?'Vjetrovni koridor · provjera '+p.tested+'/'+p.total:p.phase==='checkpoint-tactics'?'Budući okret · ponovna pretraga i provjera '+p.tested+'/'+p.total:p.phase==='launch-scan'?'Početna taktika · obje uzde · '+p.tested+' kratkih simulacija':p.phase==='current-verify'?'Aktualni GFS · provjera brže izvedive rute '+p.tested+'/'+p.total:p.phase==='launch-replay'?'Početna taktika · usporedba do cilja '+p.tested+'/'+p.total:'Početna taktika · provjera stvarnih naredbi '+p.tested+'/'+p.total;};
  const history=opts.boat.name==='MOD70'?continuityHistory:[];
  const peerRouteHistory=compatiblePeerHistory(opts);
  const checked=routeWorker?await workerRequest({type:'command-audit',id:variants.length+4,result:seed,alternatives,previous:rescuePrevious,history,routeHistory,alertHistory,peerRouteHistory},'command-audit-result',progress):await finalizeExecutablePlan(seed,{...opts,wind:snapshotWind,land:avoid?land:null,cancel:()=>stop},{alternatives,scenarios,progress,history,routeHistory,alertHistory,peerRouteHistory});
  if(!stop&&checked?.path?.length){routeOptions[0]={...checked,color:altColors[0]};if(checked.whaleSearch?.status==='adopted'){const w=checked.whaleSearch;enduranceNote+=' · Kitovi: '+(checked.partial?(w.progressGainNM>0?num(w.progressGainNM,1)+' NM bliže sljedećoj oznaci':'potvrđeni napredak kroz oznake'):'−'+comparisonDuration(w.savedMs)+' ETA');}if(checked.whaleVMG?.status==='adopted'){const v=checked.whaleVMG;enduranceNote+=' · Kitovi VMG: '+(checked.partial?(v.progressGainNM>0?num(v.progressGainNM,1)+' NM bliže sljedećoj oznaci':'potvrđeni napredak kroz oznake'):'−'+comparisonDuration(v.savedMs)+' ETA');}if(checked.whaleGate?.status==='adopted'){const v=checked.whaleGate;enduranceNote+=' · Kitovi gate: '+(checked.partial?(v.progressGainNM>0?num(v.progressGainNM,1)+' NM bliže sljedećoj oznaci':'potvrđeni napredak kroz oznake'):'−'+comparisonDuration(v.savedMs)+' ETA');}if(checked.twaMerge?.status==='adopted'&&checked.twaMerge.savedMs>=1000)enduranceNote+=' · Dodatni TWA: −'+comparisonDuration(checked.twaMerge.savedMs)+' ETA';if(checked.strategicFront?.status==='adopted')enduranceNote+=' · Neovisni koridori: −'+comparisonDuration(checked.strategicFront.savedMs)+' ETA';if(checked.strategicExpansion?.status==='adopted')enduranceNote+=' · Prošireni koridori: −'+comparisonDuration(checked.strategicExpansion.savedMs)+' ETA';if(checked.gateLegGrafts?.status==='adopted')enduranceNote+=' · Alternativna dionica: −'+comparisonDuration(checked.gateLegGrafts.savedMs)+' ETA';if(checked.curveSearch?.status==='adopted'&&(!checked.gateLegGrafts?.savedMs||checked.curveSearch.savedMs>checked.gateLegGrafts.savedMs))enduranceNote+=' · Dugi TWA: −'+comparisonDuration(checked.curveSearch.savedMs)+' ETA';if(checked.peerCurveHistory?.status==='adopted')enduranceNote+=' · Dodatna potvrđena geometrija: −'+comparisonDuration(checked.peerCurveHistory.savedMs)+' ETA';if(checked.jointManeuvers?.status==='adopted')enduranceNote+=' · Dublja pretraga: −'+comparisonDuration(checked.jointManeuvers.savedMs)+' ETA';if(checked.commandAudit?.fallback){enduranceNote=' · Odabrana izvediva zamjenska ruta umjesto nepotvrđenog plana.';stallNote='';strategyNote='';}else if(checked.commandAudit?.adopted&&!checked.launchCheck?.savedMs){enduranceNote+=' · ETA korigiran nakon provjere stvarnih naredbi.';}if(checked.continuity?.status==='adopted')enduranceNote+=' · Prethodni plan ponovno potvrđen: −'+comparisonDuration(checked.continuity.savedMs)+' ETA';if(checked.alertHistoryAudit?.status==='adopted')enduranceNote+=' · Spremljena pozadinska ruta ponovno potvrđena';if(checked.routeContinuity?.status==='adopted')enduranceNote+=' · Prethodna ruta ponovno potvrđena: −'+comparisonDuration(checked.routeContinuity.savedMs)+' ETA';if(checked.coastalVMG?.status==='adopted')enduranceNote+=' · MOD70 obalni VMG: −'+comparisonDuration(checked.coastalVMG.savedMs)+' ETA';if(checked.splitHolds?.status==='adopted')enduranceNote+=' · Dugi kursovi: −'+comparisonDuration(checked.splitHolds.savedMs)+' ETA';if(checked.fastestETA?.status==='adopted')enduranceNote+=' · Najbrži potvrđeni ETA: −'+comparisonDuration(checked.fastestETA.savedMs)+' ETA';if(checked.gateCorridors?.status==='adopted')enduranceNote+=' · Alternativni prolazi gatea: −'+comparisonDuration(checked.gateCorridors.savedMs)+' ETA';if(checked.wholeTacks?.status==='adopted')enduranceNote+=' · Cijeli uzvjetreni krak: −'+comparisonDuration(checked.wholeTacks.savedMs)+' ETA';if(checked.stableHistory?.status==='adopted')enduranceNote+=' · Najbolja spremljena ruta ponovno potvrđena: −'+comparisonDuration(checked.stableHistory.savedMs)+' ETA';if(checked.longTacks?.status==='adopted')enduranceNote+=' · Dugi uzvjetreni okreti: −'+comparisonDuration(checked.longTacks.savedMs)+' ETA';if(checked.turnPairs?.status==='adopted')enduranceNote+=' · Taktički okreti: −'+comparisonDuration(checked.turnPairs.savedMs)+' ETA';if(checked.strategicPositions?.status==='adopted')enduranceNote+=' · Strateško pozicioniranje: −'+comparisonDuration(checked.strategicPositions.savedMs)+' ETA';if(checked.strategicCorridors?.status==='adopted')enduranceNote+=' · Strateški koridori: −'+comparisonDuration(checked.strategicCorridors.savedMs)+' ETA';if(checked.vor65FinalPolish?.status==='adopted')enduranceNote+=' · VOR65 dodatna taktika: −'+comparisonDuration(checked.vor65FinalPolish.savedMs)+' ETA';if(checked.speedAngleTactics?.status==='adopted')enduranceNote+=' · MOD70 brži kutovi: −'+comparisonDuration(checked.speedAngleTactics.savedMs)+' ETA';if(checked.macroOcean?.status==='adopted')enduranceNote+=' · MOD70 završna oceanska dionica: −'+comparisonDuration(checked.macroOcean.savedMs)+' ETA';if(checked.macroEnsemble?.status==='adopted')enduranceNote+=' · MOD70 dugi koridori i završna taktika: −'+comparisonDuration(checked.macroEnsemble.savedMs)+' ETA';if(checked.macroSearch?.status==='adopted')enduranceNote+=' · MOD70 neovisna pretraga: −'+comparisonDuration(checked.macroSearch.savedMs)+' ETA';if(checked.oceanTail?.status==='adopted')enduranceNote+=' · MOD70 oceanska dionica: −'+comparisonDuration(checked.oceanTail.savedMs)+' ETA';if(checked.residualTactics?.status==='adopted')enduranceNote+=' · MOD70 završna provjera −'+Math.round(checked.residualTactics.savedMs/60000)+' min';if(checked.stormAngleTactics?.status==='adopted')enduranceNote+=' · MOD70 VMG u jakom vjetru −'+Math.round(checked.stormAngleTactics.savedMs/60000)+' min';if(checked.stormTactics?.status==='adopted')enduranceNote+=' · MOD70 oluja i okreti: −'+comparisonDuration(checked.stormTactics.savedMs)+' ETA';else if(checked.stormTactics?.status==='retained')enduranceNote+=' · MOD70 oluja: nema brže potvrđene zamjene.';if(checked.reachRejoin?.status==='adopted')enduranceNote+=' · MOD70 taktički kutovi: −'+comparisonDuration(checked.reachRejoin.savedMs)+' ETA · '+checked.reachRejoin.tested+' pretrage';else if(checked.reachRejoin?.status==='retained')enduranceNote+=' · MOD70 taktički kutovi: nema brže potvrđene zamjene.';if(checked.initialRejoin?.status==='adopted')enduranceNote+=' · MOD70 početni manevar: −'+comparisonDuration(checked.initialRejoin.savedMs)+' ETA · '+checked.initialRejoin.tested+' pretrage';else if(checked.initialRejoin?.status==='retained')enduranceNote+=' · MOD70 početni manevar: nema brže potvrđene zamjene.';if(checked.zigzagRepair?.status==='adopted')enduranceNote+=' · MOD70 taktički odsječci: −'+comparisonDuration(checked.zigzagRepair.savedMs)+' ETA · '+checked.zigzagRepair.tested+' pretraga';else if(checked.zigzagRepair?.status==='retained')enduranceNote+=' · MOD70 taktički odsječci: nema brže potvrđene zamjene.';if(checked.mod70VMG?.status==='adopted')enduranceNote+=' · MOD70 VMG: −'+comparisonDuration(checked.mod70VMG.savedMs)+' ETA · '+checked.mod70VMG.tested+' provjera';else if(checked.mod70VMG?.status==='retained')enduranceNote+=' · MOD70 VMG: '+checked.mod70VMG.tested+' provjera, postojeći plan potvrđen.';if(checked.finalTactics?.savedMs>0)enduranceNote+=' · Dodatna potvrđena taktika: −'+comparisonDuration(checked.finalTactics.savedMs)+' ETA';if(checked.currentGuard?.status==='adopted')enduranceNote+=' · Aktualni GFS: −'+comparisonDuration(checked.currentGuard.savedMs)+' ETA nakon provjere.';const cp=checked.checkpointTactics;if(cp?.status==='adopted')enduranceNote+=' · Buduća taktika: −'+comparisonDuration(cp.savedMs)+' ETA · '+cp.tested+' pretrage';else if(cp?.status==='retained')enduranceNote+=' · Budući okreti: '+cp.tested+' provjere, postojeći plan zadržan.';else if(cp?.status==='failed')enduranceNote+=' · Provjera budućih okreta nije dovršena; postojeći plan zadržan.';const launch=checked.launchCheck;if(launch?.status==='adopted'){enduranceNote+=' · Završna početna taktika: '+launch.heading+'° HDG · −'+comparisonDuration(launch.savedMs)+' ETA · '+launch.scenarios.length+' GFS';}else if(launch?.status==='retained'){enduranceNote+=' · Početna taktika: '+launch.tested+' simulacija, nema brže potvrđene zamjene.';}else if(launch?.status==='failed'){enduranceNote+=' · Početna provjera nije dovršena; postojeći plan zadržan.';}}
 }catch(e){if(!stop)routeOptions[0]={...seed,commandAudit:{status:'unverified',reason:'Provjera nije dovršena.'}};}
}
if(!stop&&opts.boat.name!=='Xmas Whale'&&avoid&&routeOptions[0]?.path?.length){
 const seed=routeOptions[0],o={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land,cancel:()=>stop};
 if(coastalFailure(seed,o)){
  $('progress').textContent='Zastoj uz obalu · tražim alternativne prolaze…';
  const alternatives=collectRoutes(...results).filter(r=>r.path!==seed.path).map(({iso,...r})=>r);
  const progress=p=>{$('progress').textContent='Obilazak kopna · koridor '+p.trial+(Number.isFinite(p.remaining)?' · '+num(p.remaining,0)+' NM':'');};
  try{
   let recovered;
   if(routeWorker)try{recovered=await workerRequest({type:'coastal-recovery',id:42,result:seed,alternatives},'coastal-recovery-result',progress);}catch(e){if(stop)throw e;}
   if(!recovered&&!stop)recovered=await recoverCoastalRoute(seed,o,{alternatives,progress});
   if(!stop&&recovered?.path?.length){routeOptions[0]={...recovered,color:altColors[0]};enduranceNote+=recovered.coastalRecovery?.status==='adopted'?' · Potvrđen obilazak kopna.':' · Zastoj uz obalu: nema potvrđenog obilaska.';}
  }catch(e){if(!stop)enduranceNote+=' · Obilazak kopna nije potvrđen.';}
 }
}
if(!stop&&routeOptions[0]?.path?.length&&routeKey===forecastKey(manifest)&&(opts.boat.name!=='Xmas Whale'||routeOptions[0]?.commandAudit?.checked&&!routeOptions[0].partial)){
 try{
  const sharedOpts={...opts,whaleFollow:undefined,race:variants[0].race,routeStrategy:useAdaptive?'adaptive':useEndurance?'endurance':'race'};
  const key=sharedKey(sharedOpts,snap.manifest,snap.calibration),previous=routeOptions[0];
  const candidate=await reconcileShared(previous,{...sharedOpts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)},exactRecords(localStorage,key,racePrefix+routeHistoryKey,sharedOpts,routeHistory));
  if(!stop&&routeKey===forecastKey(manifest)){
   if(candidate!==previous){routeOptions[0]={...candidate,...(opts.whaleNextGate?{whaleNextGate:candidate.whaleNextGate??previous.whaleNextGate??{status:'verified'}}:{}),color:altColors[0]};enduranceNote+=candidate.sharedBest.recoveredUnverified?' · Vraćena prethodna potvrđena ruta.':candidate.sharedBest.equalEta?' · Isti ETA: zadržan ujednačeni raspored.':' · Zajednička najbolja ruta: −'+comparisonDuration(candidate.sharedBest.savedMs)+' ETA';}
   writeShared(localStorage,key,routeOptions[0],sharedOpts);
  }
 }catch{}
}
// Final safety and actual gate-ETA verification. No positioning objective.
if(!stop&&gatePositionActive(opts)&&!routeOptions[0]?.partial&&(routeOptions[0]?.commandAudit?.checked||galapagosSide(opts.targets[0]))){
 const fast=routeOptions[0];
 try{
  addRouteHistory(routeHistoryRecord(fast,opts.targets,opts.boat));
  const alternatives=collectRoutes(...results).filter(r=>r.path!==fast.path).map(({iso,...r})=>r);
  const progress=p=>{$('progress').textContent=p.phase==='whale-lock-runs'?'Kitovi · spajanje TWA · '+p.tested+' provjera':p.phase==='whale-lock-finish'?'Kitovi · kraći raspored naredbi · '+p.tested+' provjera':p.phase==='whale-early-turn'?'Kitovi · raniji okret · '+p.window+' h · '+p.tested+' provjera':p.phase==='whale-gate-twa-polish'?'Kitovi · dugi TWA do gatea · '+p.window+' h · '+p.tested+' provjera':p.phase==='whale-ocean-corridor'?'Kitovi · oceanski koridor '+p.sector+'/'+p.sectors+' · '+(p.stage==='gate'?'do gatea':'neovisna pretraga'):p.phase==='whale-approach-direct'?'Kitovi · neovisni prilaz gateu · '+p.window+' h prije':p.phase==='whale-approach-refine'?'Kitovi · preciziranje prilaza gateu · '+p.pass+'/3':p.phase==='whale-approach-safety'?'Kitovi · sigurniji prolaz uz bovu':p.phase==='whale-gate-eta'?'Kitovi · najraniji prolaz gatea · '+p.window+' h prije · sektor '+p.sector+'/'+p.sectors:'Kitovi · provjeravam najbrži gate'+(Number.isFinite(p.remaining)?' · '+num(p.remaining,0)+' NM':'');};
  $('progress').textContent='Kitovi · potvrđujem najbrži prolaz kroz gate…';
  const previousRecord=comparisonReference?.whaleCommands??null;
  const positioned=routeWorker?await workerRequest({type:'whale-gate-position',id:31,first:fast,alternatives,previousRecord},'whale-gate-position-result',progress):await selectWhaleGatePosition(fast,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop},{alternatives,previousRecord,progress});
  if(!stop&&positioned?.commandAudit?.checked)routeOptions=[{...positioned,color:altColors[0]}];
 }catch(e){if(stop)throw e;if(galapagosSide(opts.targets[0])){routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();saveRaceSnapshot();throw e;}console.warn('Provjera gatea:',e);enduranceNote+=' · Dodatna pretraga gatea nije potvrđena; najbrži gate zadržan.';}
}
if(fullWhaleOpts&&stop)throw Error('Izračun zaustavljen.');
if(fullWhaleOpts&&!stop){
 const first=routeOptions[0];
 if(!first?.commandAudit?.checked)throw Error('Kitovi: prvi gate nije potvrđen; nastavak nije izračunat.');
 const gateOpts=opts;
 opts=fullWhaleOpts;targets=opts.targets;
 // Store the verified prefix for the other calculation scope BEFORE the
 // expensive continuation. This does not silently apply any navigation.
 if(!first.partial)try{addRouteHistory(routeHistoryRecord(first,gateOpts.targets,opts.boat));}catch{}
 $('progress').textContent='Kitovi · nastavljam iz odabranog prolaza kroz prvi gate…';
 const progress=p=>{$('progress').textContent='Kitovi · odabrani prvi gate · '+(p.phase==='whale-exit-refine'?'provjera duljih TWA dionica':p.phase==='whale-gate-refine'?'preciziranje prilaza gateu':'nastavak')+(Number.isFinite(p.leg)?' · oznaka '+(p.leg+1):'')+(Number.isFinite(p.remaining)?' · '+num(p.remaining,0)+' NM':'');};
 try{
  if(routeWorker&&workerFile(gateOpts)!==workerFile(opts)){
   routeWorker.terminate();routeWorker=null;
   routeWorker=new Worker(new URL(workerFile(opts),import.meta.url),{type:'module'});
   const ready=await workerRequest({type:'setup',context:{...snap,options:opts},avoid},'ready');
   if(!ready?.referenceActive)throw Error('Radnik nije potvrdio WASM');
  }
  const previous=['endurance','adaptive'].includes(opts.routeStrategy)?previousSnapshot(snap,[previousForecast]):null;
  const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:makeCalibratedWind(s.manifest,s.frames,snap.calibration)}));
  const continued=routeWorker?await workerRequest({type:'whale-continue',id:30,first,options:opts,previous},'whale-continue-result',progress):await continueWhaleRoute(first,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop},{progress,scenarios});
  if(!stop&&(!continued?.commandAudit?.checked||continued.whaleUnified?.status!=='verified'||!sameFirstGate(continued,first)))throw Error('Nastavak nije potvrđen ili je promijenio prvi gate.');
  if(!stop){routeOptions=[{...continued,whaleDense:first.whaleDense,whaleParallel:first.whaleParallel,whaleGateETA:first.whaleGateETA,whaleApproach:first.whaleApproach,color:altColors[0]}];enduranceNote=' · Kitovi: potvrđeni prvi gate; '+(continued.partial?(continued.stopReason==='horizon'?'provjeren nastavak do kraja prognoze.':'daljnji nastavak nije potvrđen.'):'potvrđen nastavak do cilja.');}
 }catch(e){
  if(!stop){routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();throw e;}
 }
 if(stop)throw Error('Izračun zaustavljen.');
}
if(!stop&&routeOptions[0]?.commandAudit?.checked){
 const origin=routeOptions[0].path?.[0];
 if(!origin||Math.abs(origin.time-opts.departure)>1||Math.abs(origin.lat-opts.start.lat)>1e-8||Math.abs(origin.lon-opts.start.lon)>1e-8){
  routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();saveRaceSnapshot();throw Error('Ruta odbijena: polazna pozicija ili tick ne odgovaraju odabranom brodu.');
 }
}
if(!stop&&opts.boat.name==='Xmas Whale'){
 const result=routeOptions[0],g=opts.targets[0],i=result?.path?.findIndex(p=>p.finished&&p.leg===0)??-1;
 if(galapagosSide(g)&&i>0&&(!result.commandAudit?.checked||!northQuality({path:result.path.slice(0,i+1),partial:false},g).valid)){routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();saveRaceSnapshot();throw Error('Galápagos: prolaz sa sjevera prema jugu i sigurni razmak od bove nisu potvrđeni.');}
 if(galapagosSide(g)&&i>0)enduranceNote+=' · Galápagos: potvrđen prolaz S → J.';
}
if(!stop&&opts.targets.some(g=>g.approachSide)){const gate=checkGateDirections(routeOptions[0],opts.targets);if(!gate.ok||routeOptions[0].gateAudit?.ok===false){routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();saveRaceSnapshot();throw Error(gate.reason||'Smjer gatea nije potvrđen. Izračunaj novu rutu.');}}
if(routeOptions[0]?.whaleApproach){const ap=routeOptions[0].whaleApproach;enduranceNote+=ap.finalSafe?' · Provjeren prilaz gateu: '+num(ap.finalMarginNM,2)+' NM od bove'+(ap.finalEta<ap.baselineEta?' · −'+comparisonDuration(ap.baselineEta-ap.finalEta)+' do gatea.':ap.finalEta>ap.baselineEta?' · +'+comparisonDuration(ap.finalEta-ap.baselineEta)+' radi sigurnije putanje.':'.'):' · OPREZ: prolaz uz bovu, provjeri waypoint u igri.';}
if(routeOptions[0]?.whaleGateETA){
 const g=routeOptions[0].whaleGateETA;
 enduranceNote+=' · Najbrži potvrđeni gate'+(g.savedMs>1000?' · −'+comparisonDuration(g.savedMs)+' ETA.':'.');
}
if(!stop&&opts.boat.name!=='Xmas Whale'&&routeOptions[0]?.commandAudit?.checked&&!routeOptions[0].partial&&routeKey===forecastKey(manifest)){
 const seed=routeOptions[0];try{
  if(seed.openingTactics?.selectedEta!==seed.path.at(-1).time&&!seed.modeHolds){const simple=await simplifyModeHolds(seed,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)});
   if(!stop&&routeKey===forecastKey(manifest))routeOptions[0]={...simple,color:altColors[0]};}
  const current=routeOptions[0];
  if(current.openingTactics?.selectedEta!==current.path.at(-1).time&&(!current.angleHolds||current.angleHolds.selectedEta!==current.path.at(-1).time)){
   const previous=['adaptive','endurance'].includes(opts.routeStrategy)?previousSnapshot(snap,[previousForecast]):null;
   const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:makeCalibratedWind(s.manifest,s.frames,s.calibration)}));
   const simple=await simplifyAngleHolds(current,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)},{scenarios});
   if(!stop&&routeKey===forecastKey(manifest))routeOptions[0]={...simple,color:altColors[0]};
  }
  const coherentSeed=routeOptions[0];
  if(coherentSeed.openingTactics?.selectedEta!==coherentSeed.path.at(-1).time&&(!coherentSeed.coherentHolds||coherentSeed.coherentHolds.selectedEta!==coherentSeed.path.at(-1).time)){
   const previous=['adaptive','endurance'].includes(opts.routeStrategy)?previousSnapshot(snap,[previousForecast]):null;
   const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:makeCalibratedWind(s.manifest,s.frames,s.calibration)}));
   const simple=await simplifyCoherentHolds(coherentSeed,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)},{scenarios});
   if(!stop&&routeKey===forecastKey(manifest))routeOptions[0]={...simple,color:altColors[0]};
  }
  const openingSeed=routeOptions[0];
  if(openingSeed.openingTactics?.selectedEta!==openingSeed.path.at(-1).time){
   const previous=['adaptive','endurance'].includes(opts.routeStrategy)?previousSnapshot(snap,[previousForecast]):null;
   const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:makeCalibratedWind(s.manifest,s.frames,snap.calibration)}));
   const openingProgress=p=>{$('progress').textContent='Početne taktičke grane · '+p.tested+'/'+p.total;};
   const better=routeWorker?await workerRequest({type:'opening-tactics',id:71,result:openingSeed,previous},'opening-tactics-result',openingProgress):await challengeOpeningTactics(openingSeed,{...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)},{scenarios,progress:openingProgress});
   if(!stop&&routeKey===forecastKey(manifest))routeOptions[0]={...better,color:altColors[0]};
  }
  const microSeed=routeOptions[0];
  const microOptions={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)};
  if(!microAlreadyChecked(microSeed,microOptions)&&microEligible(microSeed,microOptions)){
   const previous=['adaptive','endurance'].includes(opts.routeStrategy)?previousSnapshot(snap,[previousForecast]):null;
   const scenarios=[previous,snap].filter(Boolean).map(s=>({id:s.manifest.run_id,maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:makeCalibratedWind(s.manifest,s.frames,s.calibration)}));
   const microProgress=p=>{$('progress').textContent='Preciziranje sekundi i kutova · '+p.tested+'/'+p.total;};
   const better=routeWorker?await workerRequest({type:'micro-tactics',id:72,result:microSeed,previous},'micro-tactics-result',microProgress):await safeMicroTactics(microSeed,microOptions,{scenarios,progress:microProgress});
   if(!stop&&routeKey===forecastKey(manifest)&&better?.commandAudit?.checked&&better.path.at(-1).time<=microSeed.path.at(-1).time)routeOptions[0]={...better,color:altColors[0]};
  }
  const mixed=routeOptions[0].mixedHolds;if(mixed?.status==='adopted')enduranceNote+=' · Skladniji HDG/TWA: '+mixed.before+' → '+mixed.after+' naredbi; −'+comparisonDuration(mixed.savedMs)+' ETA.';
  const micro=routeOptions[0].microTactics;if(micro?.status==='adopted')enduranceNote+=' · Preciziranje: −'+comparisonDuration(micro.savedMs)+' ETA.';
  const opening=routeOptions[0].openingTactics;if(opening?.status==='adopted')enduranceNote+=' · Početna taktika: −'+comparisonDuration(opening.savedMs)+' ETA.';
  const c=routeOptions[0].coherentHolds;if(c?.status==='adopted')enduranceNote+=' · Skladnije dionice: '+c.before+' → '+c.after+' HDG/TWA prebacivanja.';
  const a=routeOptions[0].angleHolds;if(a?.status==='adopted')enduranceNote+=' · Ujednačeni kutovi: '+a.before+' → '+a.after+' naredbi.';
  const m=routeOptions[0].modeHolds;if(m?.status==='adopted'||a?.status==='adopted'||c?.status==='adopted'||opening?.status==='adopted'||micro?.status==='adopted'||mixed?.status==='adopted'){if(m?.status==='adopted')enduranceNote+=' · Ujednačeno upravljanje: '+m.before+' → '+m.after+' HDG/TWA prebacivanja.';
   const sharedOpts={...opts,whaleFollow:undefined,race:variants[0].race,routeStrategy:useAdaptive?'adaptive':useEndurance?'endurance':'race'};
   writeShared(localStorage,sharedKey(sharedOpts,snap.manifest,snap.calibration),routeOptions[0],sharedOpts);}
 }catch{}
}
if(!stop&&avoid&&land?.sardinia&&routeOptions[0]?.path?.length){
 const q={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land,cancel:()=>stop},r=routeOptions[0];
 const intersects=r.path.some((p,i)=>i>0&&land.segment(r.path[i-1],p));
 const valid=!r.partial&&!intersects&&(await verifySardiniaFinal(r,q)).checked;
 if(!valid&&!stop){
  // Never publish a land-crossing plan under a stale successful audit.
  if(!sardiniaRecoveryAttempted&&!sardiniaSafeFallback&&opts.boat.name!=='Xmas Whale'){sardiniaRecoveryAttempted=true;sardiniaSafeFallback=await recoverSardiniaRoute(q);}
  if(sardiniaSafeFallback?.commandAudit?.checked&&(await verifySardiniaFinal(sardiniaSafeFallback,q)).checked){routeOptions=[{...sardiniaSafeFallback,color:altColors[0]}];enduranceNote+=' · Potvrđen obilazak detaljne obale.';}
  else if(intersects||!r.partial){routeOptions=[];activeRoute=-1;path=[];iso=[];renderRouteOptions();showResults();saveRaceSnapshot();throw Error('Ruta odbijena na detaljnoj obali Sardinije/Korzike; nema potvrđenog sigurnog prolaza.');}
 }
}
if(!stop&&routeKey===forecastKey(manifest)&&routeOptions[0]?.commandAudit?.checked&&!routeOptions[0].partial){
 const q={...opts,wind:makeCalibratedWind(snap.manifest,snap.frames,snap.calibration),land:avoid?land:null,cancel:()=>stop||routeKey!==forecastKey(manifest)};
 if(gate2Eligible(q,snap.manifest,snap.calibration))try{const checked=await applyGate2Challenger(routeOptions[0],q,snap.manifest,snap.calibration);
 if(!stop&&routeKey===forecastKey(manifest)&&checked!==routeOptions[0]&&checked?.gate2Challenger?.status==='adopted'){routeOptions=[{...checked,color:altColors[0]}];enduranceNote+=' · Gate 2: −'+Math.round(checked.gate2Challenger.gateSavedMs/1000)+' s · cilj −'+Math.round(checked.gate2Challenger.savedMs/1000)+' s.';}}catch{}
}
if(!stop&&routeOptions[0].commandAudit?.checked&&routeKey===forecastKey(manifest))rememberAlertPlan(routeOptions[0],opts.targets);
if(!routeOptions[0].risk)routeOptions[0].risk=routeRisk(routeOptions[0].path,(lat,lon,t)=>correctedWind(weather(snap.manifest,snap.frames,lat,lon,t),snap.calibration),opts.boat);routeDebugContext={...snap,positionIdentity,performanceProfile:manualTiming?{totalMs:Math.round(performance.now()-manualTiming.started),logicalCores:manualTiming.logicalCores,stages:manualTiming.stages.slice()}:null,options:{...opts,race:variants[0].race,routeStrategy:fullWhaleOpts?fullWhaleOpts.routeStrategy:useAdaptive?'adaptive':useEndurance?'endurance':'race'},quality:routeQuality,race:$('raceOptimizer').checked};routeForecast=routeKey;routeStale=routeKey!==forecastKey(manifest);selectRoute(0);$('progress').textContent=(routeOptions[0]?.partial?'Cilj još nije dosegnut · prikazujem djelomičnu rutu. ':'')+(stop?'Izračun zaustavljen. ':routeStale?'Ruta iz prethodne prognoze. ':'Izračun završen. ')+(routeOptions[0]?.commandAudit?.checked?'Najbolja pronađena izvediva ruta':'Nepotvrđeni plan · provjeri upozorenje')+(routeOptions[0]?.stability?' · '+routeOptions[0].stability.commands+' naredbi'+(routeOptions[0].stability.extraMs>1000?' · +'+Math.round(routeOptions[0].stability.extraMs/1000)+' s za stabilniji kurs':''):'')+(routeOptions[0]?.whaleReach?.savedMs>0?' · Kitovi: dodatni TWA/Tree koridor −'+comparisonDuration(routeOptions[0].whaleReach.savedMs)+' ETA':'')+(routeOptions[0]?.whaleDense?.savedMs>0?' · Kitovi: neovisna pretraga −'+comparisonDuration(routeOptions[0].whaleDense.savedMs)+' ETA':'')+(routeOptions[0]?.whaleFinalApproach?.savedMs>0?' · Kitovi: završni prilaz −'+comparisonDuration(routeOptions[0].whaleFinalApproach.savedMs)+' ETA':'')+(routeOptions[0]?.whaleLockedPolish?.savedMs>0?' · Kitovi: objedinjeni TWA −'+comparisonDuration(routeOptions[0].whaleLockedPolish.savedMs)+' ETA':'')+(routeOptions[0]?.whaleSuffix?.savedMs>0?' · Kitovi: neovisna pretraga −'+comparisonDuration(routeOptions[0].whaleSuffix.savedMs)+' ETA':'')+(routeOptions[0]?.whaleTurnPolish?.savedMs>0?' · Kitovi: precizirani okreti −'+comparisonDuration(routeOptions[0].whaleTurnPolish.savedMs)+' ETA':'')+(routeOptions[0]?.precision?' · '+routeOptions[0].precision.windows+' precizirane dionice':'')+(routeOptions[0]?.tacticalETA?' · taktički: '+routeOptions[0].tacticalETA.tested+' provjera'+(routeOptions[0].tacticalETA.savedMs>0?' · −'+Math.round(routeOptions[0].tacticalETA.savedMs/1000)+' s ETA':' · bez brže alternative'):'')+(failed?' · dio pretrage nije uspio':'')+strategyNote+enduranceNote+stallNote+(positionIdentity?' · '+positionIdentity.nick+' · tick '+new Date(positionIdentity.tick*1000).toLocaleTimeString('hr-HR'):'')+'.'
if(!stop&&!routeStale)setTimeout(()=>safeFinishUI?.start(),0);
}catch(e){$('progress').textContent=e.message;iso=[];draw()}finally{routeWorker?.terminate();routeWorker=null;workerReject=null;routing=false;if(parent!==window)parent.postMessage({type:'ls-manual-routing',race:raceId,active:false},location.origin);updateRoutingAvailability();$('cancel').hidden=true;setTimeout(reconcileCurrentShared,0);maybeMonitor()}};
$('export').onclick=()=>{if(path.length<2)return;let csv=['start_utc,start_lat,start_lon,command_hdg,actual_hdg,twa,tws,bsp,vmg,mode,signed_twa,end_utc,end_lat,end_lon,twd,leg,gate_crossed,hdg_start,twa_start,tws_start,twd_start,bsp_start,vmg_wind_start',...path.slice(1).map((p,i)=>{const q=readRoutePoint(path[i],p,0);return [new Date(path[i].time).toISOString(),path[i].lat,path[i].lon,p.hdg,p.actualHdg??p.hdg,p.twa,p.tws,p.bsp,p.vmg,p.mode||'HDG',p.signed??'',new Date(p.time).toISOString(),p.lat,p.lon,p.twd,p.leg,p.gateCrossed?1:0,q?.hdg??'',q?.twa??'',q?.tws??'',q?.twd??'',q?.bsp??'',q?.vmg??''].join(',')})].join('\n');let url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='liveskipper-route.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};drawPolar();

$('debugExport').onclick=()=>{try{if(path.length<2)return;const ctx=routeDebugContext&&forecastKey(routeDebugContext.manifest)===routeForecast?routeDebugContext:null;if(!ctx)throw Error('Za dijagnostiku izračunaj novu rutu s učitanom prognozom.');const data=routeDiagnostic({manifest:ctx.manifest,frames:ctx.frames,options:{...ctx.options,quality:ctx.quality,race:ctx.race},calibration:ctx.calibration,result:routeOptions[activeRoute],gateForecast:routeForecast});data.version='7.18.59';if(ctx.positionIdentity)data.positionIdentity=ctx.positionIdentity;for(const k of ['coastalRecovery','whalePureTwa','whaleApproach','whaleGateETA','whaleUnified','whaleNextGate','whaleReach','whaleDense','whaleParallel','whaleFinalApproach','whaleTurnPolish','whaleSuffix','whaleLockedPolish','curveSearch','gateLegGrafts','peerCurveHistory','sharedBest','strategicFront','strategicExpansion','initialJointManeuvers','twaMerge','universalGateTail','modeHolds'])if(routeOptions[activeRoute]?.[k])data.result[k]=routeOptions[activeRoute][k];if(routeOptions[activeRoute]?.whaleSearch)data.result.whaleSearch=routeOptions[activeRoute].whaleSearch;if(routeOptions[activeRoute]?.whaleVMG)data.result.whaleVMG=routeOptions[activeRoute].whaleVMG;if(routeOptions[activeRoute]?.whaleGate)data.result.whaleGate=routeOptions[activeRoute].whaleGate;if(routeOptions[activeRoute]?.jointManeuvers)data.result.jointManeuvers=routeOptions[activeRoute].jointManeuvers;if(routeOptions[activeRoute]?.safeFinish)data.result.safeFinish=routeOptions[activeRoute].safeFinish;if(routeOptions[activeRoute]?.alertHistoryAudit)data.result.alertHistoryAudit=routeOptions[activeRoute].alertHistoryAudit;if(routeOptions[activeRoute]?.wholeTacks)data.result.wholeTacks=routeOptions[activeRoute].wholeTacks;if(routeOptions[activeRoute]?.stableHistory)data.result.stableHistory=routeOptions[activeRoute].stableHistory;if(routeOptions[activeRoute]?.longTacks)data.result.longTacks=routeOptions[activeRoute].longTacks;if(routeOptions[activeRoute]?.shortCoastal)data.result.shortCoastal=routeOptions[activeRoute].shortCoastal;if(routeOptions[activeRoute]?.speedAngleTactics)data.result.speedAngleTactics=routeOptions[activeRoute].speedAngleTactics;if(routeOptions[activeRoute]?.macroOcean)data.result.macroOcean=routeOptions[activeRoute].macroOcean;if(routeOptions[activeRoute]?.macroEnsemble)data.result.macroEnsemble=routeOptions[activeRoute].macroEnsemble;if(routeOptions[activeRoute]?.macroSearch)data.result.macroSearch=routeOptions[activeRoute].macroSearch;if(routeOptions[activeRoute]?.oceanTail)data.result.oceanTail=routeOptions[activeRoute].oceanTail;if(routeOptions[activeRoute]?.launchCorridors)data.result.launchCorridors=routeOptions[activeRoute].launchCorridors;if(routeOptions[activeRoute]?.residualTactics)data.result.residualTactics=routeOptions[activeRoute].residualTactics;if(routeOptions[activeRoute]?.stormAngleTactics)data.result.stormAngleTactics=routeOptions[activeRoute].stormAngleTactics;if(ctx.performanceProfile)data.performanceProfile=ctx.performanceProfile;data.physics={polarModel:'wasm',referenceActive:!!ctx.referenceBytes};if(routeOptions[activeRoute]?.commandAudit)data.result.commandAudit=routeOptions[activeRoute].commandAudit;if(routeOptions[activeRoute]?.strategic)data.result.strategic=routeOptions[activeRoute].strategic;if(routeOptions[activeRoute]?.endurance)data.result.endurance=routeOptions[activeRoute].endurance;if(routeOptions[activeRoute]?.stallRescue)data.result.stallRescue=routeOptions[activeRoute].stallRescue;if(routeOptions[activeRoute]?.shortHorizon)data.result.shortHorizon=routeOptions[activeRoute].shortHorizon;if(routeOptions[activeRoute]?.checkpointTactics)data.result.checkpointTactics=routeOptions[activeRoute].checkpointTactics;if(routeOptions[activeRoute]?.launchCheck)data.result.launchCheck=routeOptions[activeRoute].launchCheck;if(routeOptions[activeRoute]?.launchPreviousEndurance)data.result.launchPreviousEndurance=routeOptions[activeRoute].launchPreviousEndurance;if(routeOptions[activeRoute]?.currentGuard)data.result.currentGuard=routeOptions[activeRoute].currentGuard;for(const k of ['finalTactics','extendedTactics','corridorSearch','mod70VMG','zigzagRepair','initialRejoin','reachRejoin','stormTactics','continuity','routeContinuity','vor65FinalPolish','strategicCorridors','splitHolds','coastalVMG','gateCorridors','fastestETA','strategicRejoins','strategicPositions','turnPairs','angleHolds','modeHolds','coherentHolds','openingTactics','microTactics','backTurnCleanup','mixedHolds','gate2Challenger'])if(routeOptions[activeRoute]?.[k])data.result[k]=routeOptions[activeRoute][k];const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='liveskipper-debug.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){$('progress').textContent=e.message}};

for(let k of ['windFactor','windOffset','speedFactor'])$(k).value=settings[k];
$('applyCalibration').onclick=()=>{for(let k of ['windFactor','windOffset','speedFactor']){let el=$(k);if(!el.checkValidity()||el.value==='')return}for(let k of ['windFactor','windOffset','speedFactor'])settings[k]=Number($(k).value);raceStorage.setItem('ls-calibration',JSON.stringify(settings));invalidate();updatePolarMeta();drawPolar();$('calStatus').textContent='Kalibracija spremljena; izračunaj novu rutu.'};
function opponentsUI(){let a=start();$('opponentStatus').textContent=Object.entries(opponents).map(([name,h])=>{let p=h.at(-1),e=opponentEstimate(h);return name+': '+(valid(a)?distance(a,p).toFixed(2)+' NM razmaka':'')+(e?' · '+e.speed.toFixed(2)+' kn / '+e.heading.toFixed(0)+'°':'')}).join(' | ')||'Nema protivnika';draw()}
$('saveOpponent').onclick=()=>{let name=$('oppName').value.trim(),p={lat:read('oppLat'),lon:read('oppLon'),time:Date.now()};if(!name||!valid(p))return;let h=Object.hasOwn(opponents,name)?opponents[name]:[];Object.defineProperty(opponents,name,{value:[...h,p].slice(-30),enumerable:true,writable:true,configurable:true});raceStorage.setItem('ls-opponents',JSON.stringify(opponents));opponentsUI()};
$('clearOpponents').onclick=()=>{opponents={};raceStorage.removeItem('ls-opponents');opponentsUI()};
$('nightRun').onclick=async()=>{if(!referenceRoutingReady()){$('nightStatus').textContent='Za preciznu noćnu rutu učitaj WASM.';return;}requireReference(selectedBoat());let a=start(),goal=points.map(target).find(validTarget),hours=Number($('nightHours').value),t=ownPosition?.mode()==='game'?(()=>{try{return ownPosition.check().departure}catch{return NaN}})():Date.parse($('departure').value);if(!valid(a)||!goal||!manifest||!Number.isFinite(t)||hours<1||hours>12||!land){$('nightStatus').textContent='Unesi poziciju, cilj, vrijeme polaska i učitaj prognozu i kopno.';return}try{await ensureCoast(a,[goal]);}catch(e){$('nightStatus').textContent=e.message;return;}let r=nightSearch({...a,time:t},targetPosition(a,goal),hours*60,wind,selectedBoat(),land);$('nightStatus').textContent=r.map(x=>x.mode+' '+(x.mode==='HDG'?x.heading:x.twa)+'° · preostalo '+x.remaining.toFixed(2)+' NM · kraj '+coord(x.end)).join(' | ')||'Nema sigurne putanje na dostupnom horizontu.'};
opponentsUI();

// Each race is a separate live workspace. Persist completed routes and viewport.
const raceFields=['whaleNextGate','routeStrategy','sLat','sLon','boat','sailChoice','steeringMode','simulationSpeed','changesOnly','quality','step','horizon','avoid','monitorAlerts','raceOptimizer','tacticalOptimizer','departure','nightHours','windToggle','barbsToggle','placeToggle','isoToggle','routeLabels','routeSpeedColors','windLayer','contours','routeMarks'];
function saveRaceSnapshot(){try{const fields={};for(const id of raceFields){const el=$(id);if(el)fields[id]=el.type==='checkbox'?el.checked:el.value}raceStorage.setItem('ls-snapshot-51',JSON.stringify({physicsVersion:716,fields,points,center,scale,instantDeparture,routeOptions:routeOptions[1]?.safeFinishAlternative?routeOptions.slice(0,1):routeOptions,activeRoute:routeOptions[1]?.safeFinishAlternative?0:activeRoute,routeForecast,routeStale}));persist()}catch(e){try{const fields={};for(const id of raceFields){let el=$(id);if(el)fields[id]=el.type==='checkbox'?el.checked:el.value}raceStorage.setItem('ls-snapshot-51',JSON.stringify({physicsVersion:716,fields,points,center,scale,instantDeparture,routeOptions:[]}));persist()}catch{}console.warn('Race storage:',e)}}
if(savedRace){try{if(typeof savedRace.fields?.barbsToggle!=='boolean'&&typeof savedRace.fields?.particlesToggle==='boolean')$('barbsToggle').checked=!savedRace.fields.particlesToggle;for(const [id,value] of Object.entries(savedRace.fields||{})){if(id==='steeringMode')continue;const el=$(id);if(el){if(el.type==='checkbox')el.checked=!!value;else if(id==='horizon'){const h=String(value);if(['0','24','48','72','168','384'].includes(h))el.value=h==='0'?'384':h;}else if(id==='routeStrategy')el.value=value==='endurance'?'endurance':'race';else el.value=value}}if(Array.isArray(savedRace.points)&&savedRace.points.length)points=savedRace.points;if(valid(savedRace.center||{}))center=savedRace.center;if(Number.isFinite(savedRace.scale))scale=clamp(savedRace.scale,MIN_SCALE,MAX_SCALE);instantDeparture=savedRace.instantDeparture!==false;routeOptions=savedRace.physicsVersion===716&&Array.isArray(savedRace.routeOptions)?savedRace.routeOptions.slice(0,1):[];activeRoute=routeOptions.length?0:-1;path=routeOptions[0]?.path||[];routeForecast=savedRace.routeForecast;routeStale=!!path.length;renderPoints();updateBoat(savedRace.fields?.sailChoice);if(routeOptions[0])try{addContinuityRecord(continuityRecord(routeOptions[0],points.map(routingTarget),selectedBoat()));addRouteHistory(routeHistoryRecord(routeOptions[0],activeRoutingTargets(),selectedBoat()));if(whaleFirstScope())retainPriorWhaleGate(routeOptions[0],activeRoutingTargets(),selectedBoat());}catch{}qualityLabel();renderRouteOptions();showResults();drawPolar();draw()}catch(e){console.warn('Race restore:',e)}}
if(pureWhale({boat:selectedBoat()})&&path.length&&!onlyTwa({path})){routeOptions=[];activeRoute=-1;path=[];iso=[];routeStale=false;renderRouteOptions();showResults();draw();saveRaceSnapshot();$('progress').textContent='Kitovi: stara miješana ruta sačuvana kao povijest. Izračunaj novu, 100% zaključanu TWA rutu.';}
if(path.length){const gate=checkGateDirections({path},points.map(routingTarget));if(!gate.ok){invalidate();saveRaceSnapshot();$('progress').textContent=gate.reason+' Stara ruta odbačena; izračunaj novu.';}}
$('whaleNextGate').onchange=()=>{invalidate();saveRaceSnapshot();$('progress').textContent=$('whaleNextGate').checked?'Kitovi · računam najbrži dolazak do prve preostale oznake.':'Kitovi · izračun kroz sve preostale oznake.';};
$('routeStrategy').onchange=()=>{cancelMonitor();lastMonitorCheck=null;clearRouteAlert();saveRaceSnapshot();if(enduranceEnabled())void keepEnduranceWeather();$('progress').textContent='Način promijenjen · primjenjuje se pri sljedećem izračunu.';};
$('dismissRouteAlert').onclick=dismissRouteAlert;
$('desktopAlerts').onclick=async()=>{try{if(typeof Notification!=='undefined'){await Notification.requestPermission();refreshNotificationButton()}}catch{alertStatus('Obavijesti preglednika nisu dostupne.')}};
// After restoring the race, initialize its persistent notification clock once.
rememberAlertRaceStart();renderAlertRaceStart();syncAlertThreshold();
$('alertRaceStart')?.addEventListener('change',()=>{
 const t=Date.parse($('alertRaceStart').value),next=readRaceStart({time:t,source:'manual'});
 if(!next){renderAlertRaceStart();return;}
 raceAlertStart=next;try{raceStorage.setItem(RACE_START_KEY,JSON.stringify(next));}catch{}
 renderAlertRaceStart();syncAlertThreshold();lastMonitorCheck=null;lastMonitorAlert=null;clearRouteAlert();maybeMonitor();
});
refreshNotificationButton();
if(!$('monitorAlerts').checked)alertStatus('Pozadinska provjera isključena.');
else if(comparisonReference)alertStatus('Plan spremljen · provjera svakih '+monitorMinutes+' min i nakon novog GFS-a.');
monitorIntervalLabel();
function applyMonitorInterval(value){const next=alertSchedule.normalize(value);if(next===monitorMinutes)return;monitorMinutes=next;monitorIntervalLabel();if($('alertMonitorStatus').textContent.startsWith('Plan spremljen'))alertStatus('Plan spremljen · provjera svakih '+monitorMinutes+' min i nakon novog GFS-a.');maybeMonitor();}
window.addEventListener('storage',e=>{if(e.key===alertSchedule.KEY)applyMonitorInterval(alertSchedule.read(alertStorage))});
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;if(e.data?.type==='ls-monitor-interval')applyMonitorInterval(e.data.minutes);if(e.data?.type==='ls-route-alert-dismiss')dismissRouteAlert()});
setInterval(maybeMonitor,30000);
window.addEventListener('focus',maybeMonitor);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybeMonitor()});
window.addEventListener('pagehide',()=>{safeFinishUI?.clear();cancelMonitor();if(routing&&parent!==window)parent.postMessage({type:'ls-manual-routing',race:raceId,active:false},location.origin)});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='ls-monitor-pause')return;
 manualElsewhere=!!e.data.active;
 if(manualElsewhere){safeFinishUI?.clear();if(monitorCancel&&!whaleGateActive())lastMonitorCheck=null;cancelMonitor()}else maybeMonitor();
});
syncParticleAnimation();
setInterval(saveRaceSnapshot,2000);window.addEventListener('pagehide',saveRaceSnapshot);document.addEventListener('visibilitychange',saveRaceSnapshot);window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data==='ls-save-race')saveRaceSnapshot()});

// V7.1 view-only: redraw the existing graph on a layout resize.
new ResizeObserver(()=>requestAnimationFrame(drawProfile)).observe(profileCanvas);
// V7.1 view-only: close the map layer menu on outside click or Escape.
const layerMenu=document.querySelector('.layer-menu');
document.addEventListener('pointerdown',e=>{if(layerMenu.open&&!layerMenu.contains(e.target))layerMenu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&layerMenu.open){layerMenu.open=false;layerMenu.querySelector('summary').focus()}});
const wideMapButton=$('wideMap');
wideMapButton.addEventListener('click',()=>{
 const wide=document.body.classList.toggle('wide-map');
 wideMapButton.setAttribute('aria-pressed',String(wide));
 wideMapButton.textContent=wide?'Prikaži panele':'Šira karta';
 wideMapButton.title=wide?'Vrati plan i taktičke rezultate':'Sakrij bočne panele za veći prikaz karte';
});

function referenceDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('ls-reference-714',1);req.onupgradeneeded=()=>req.result.createObjectStore('modules');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Lokalna pohrana WASM-a je blokirana'))})}
async function referenceStore(bytes){const db=await referenceDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('modules',bytes===undefined?'readonly':'readwrite');const store=tx.objectStore('modules');const req=bytes===undefined?store.get('wasm'):store.put(bytes,'wasm');tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
let referenceChannel;try{referenceChannel=new BroadcastChannel('ls-reference-714')}catch{}
const referenceQueue=createReferenceQueue(()=>{cancelMonitor();if(routing)cancelRouting();setReferenceState('loading','WASM · učitavanje…')});
function setReferenceState(state,message){
 referenceState=state;$('polarModelStatus').textContent=message;
 $('polarModelStatus').className='hint'+(state==='ready'?' ok':state==='error'?' error':'');
 $('referenceStatus').textContent=message;updateRoutingAvailability();updatePolarMeta();drawPolar();hideRouteTip();draw();renderTactics();
}
function beginReference(){return referenceQueue.begin()}
function enqueueReference(generation,read,save){
 return referenceQueue.enqueue(generation,async isCurrent=>{
  try{
   const bytes=await read();if(!isCurrent())return;
   if(!bytes){setReferenceState('error','WASM nije učitan · rutiranje zaustavljeno.');return;}
   await loadReference(bytes);if(!isCurrent())return;
   requireReference(selectedBoat());referenceBytes=bytes;$('importStatus').textContent='';invalidate();drawPolar();
   setReferenceState('ready','WASM aktivan · '+(save?'lokalno učitan.':'automatski učitan.'));
   if(save){
    try{await referenceStore(bytes);if(isCurrent()){referenceChannel?.postMessage('updated');setReferenceState('ready','WASM aktivan · spremljen za sve regate.')}}
    catch(err){if(isCurrent())setReferenceState('ready','WASM aktivan · nije spremljen za ponovni posjet.')}
   }
  }catch(err){
   if(isCurrent()){referenceBytes=null;setReferenceState('error','WASM nije spreman · učitaj valjanu datoteku.');$('importStatus').textContent=err.message;console.warn('WASM:',err)}
  }
 });
}
$('referenceFile').onchange=e=>{const file=e.target.files[0];if(!file)return;const generation=beginReference();void enqueueReference(generation,()=>file.arrayBuffer(),true);};
async function restoreReference(){const generation=beginReference();await enqueueReference(generation,()=>referenceStore(),false)}
if(referenceChannel)referenceChannel.onmessage=e=>{if(e.data==='updated')void restoreReference()};
restoreReference().finally(()=>{
 monitorReady=true;
 if(comparisonReference&&!planModel&&referenceRoutingReady()){planModel=physicsSignature();try{raceStorage.setItem(planModelKey,planModel)}catch{}}
 maybeMonitor();
});
$('priorPlanFile').onchange=async e=>{try{
 const file=e.target.files[0];if(!file)return;if(file.size>15*1024*1024)throw Error('Datoteka je prevelika.');
 const d=JSON.parse(await file.text()),b=d.options?.boat;
 if(b?.name!==selectedBoat().name)throw Error('Klasa broda u datoteci ne odgovara odabranoj klasi.');
 const r=routeHistoryRecord(d.result,d.options?.targets,b);
 if(!r)throw Error('Potreban je potvrđeni debug JSON s kompletnom rutom.');
 if(b.name==='MOD70')addContinuityRecord(continuityRecord(d.result,d.options?.targets,b));addRouteHistory(r);$('priorPlanStatus').textContent='Plan spremljen · ponovno će se provjeriti iz stvarne pozicije pri sljedećem izračunu.';
 }catch(e){$('priorPlanStatus').textContent=e.message;}finally{e.target.value='';}};
$('boatFile').onchange=async e=>{try{const b=JSON.parse(await e.target.files[0].text());if(!valid(b)||!Number.isFinite(b.tick)||b.tick<1000000000)throw Error('Neispravan boat JSON');const measured=compareBoatObservation(path,b);ownPosition?.selectMode('manual',{silent:true});$('sLat').value=b.lat;$('sLon').value=b.lon;instantDeparture=false;setDeparture(b.tick*1000);invalidate();drawPolar();$('importStatus').textContent='Pozicija i vrijeme: '+new Date(b.tick*1000).toLocaleString('hr-HR')+(measured?' · odstupanje od prethodnog plana '+num(measured.positionErrorNM,3)+' NM':' · nema prethodne rute u tom trenutku')}catch(err){$('importStatus').textContent=err.message}};



ownPosition=mountOwnPosition({storage:raceStorage,raceId,readInputs:()=>JSON.stringify([$('boat').value,points]),isBusy:()=>routing||coastPreparing,selectedClass:()=>$('boat').value,onChanged:()=>{setMode(null);if(positionPreparing&&identifyWhalePlan(routeOptions[0])){preserveWhale(routeOptions[0]);routeStale=true;cancelMonitor();clearRouteAlert();hideRouteTip();showResults();draw();}else invalidate();drawPolar();saveRaceSnapshot();}});
if(ownPosition.mode()==='game'){let fix;try{fix=ownPosition.check()}catch{};if(path.length&&(!fix||Math.abs(path[0].lat-fix.start.lat)>1e-8||Math.abs(path[0].lon-fix.start.lon)>1e-8||path[0].time!==fix.departure))invalidate();drawPolar();draw();}

// Independent final-line option; its worker cannot replace the primary route.
safeFinishUI=mountSafeFinish({
 getContext:()=>routeDebugContext&&routeOptions[0]?{base:routeOptions[0],context:routeDebugContext}:null,
 canStart:()=>!pureWhale({boat:selectedBoat()})&&!routing&&!positionPreparing&&!loading&&!coastPreparing&&!manualElsewhere&&!routeStale&&routeForecast===forecastKey(manifest)&&!monitorPending&&referenceRoutingReady()&&typeof Worker!=='undefined',
 isAlternative:()=>activeRoute===1&&!!routeOptions[1]?.safeFinishAlternative,
 onVisibility:visible=>{$('finishReturnFastest').hidden=visible||!(activeRoute===1&&routeOptions[1]?.safeFinishAlternative);},
 showAlternative:r=>{if(r?.safeFinishAlternative&&r.commandAudit?.checked){routeOptions=[routeOptions[0],{...r,color:altColors[1]}];selectRoute(1);$('finishReturnFastest').hidden=false;}},
 showFastest:()=>{if(routeOptions[0]){routeOptions=routeOptions.slice(0,1);selectRoute(0);$('finishReturnFastest').hidden=true;}},
 elements:{panel:$('safeFinishPanel'),description:$('safeFinishDescription'),select:$('safeFinishSelect'),back:$('safeFinishBack'),dismiss:$('safeFinishDismiss')}
});
$('finishReturnFastest').onclick=()=>{if(routeOptions[0]){routeOptions=routeOptions.slice(0,1);selectRoute(0);$('finishReturnFastest').hidden=true;safeFinishUI?.clear();}};

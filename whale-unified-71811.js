// Both Xmas Whale scopes share the entire one-gate solver, including the
// existing history, final command verification and exact cache reconciliation.
// The continuation is deliberately forbidden from altering that prefix.
import {distance,targetPosition,route,routeAcrossGates,integrateCommand,sailingBearing,diff,R,routeRisk} from './core-71750.js';
import {sideNM} from './gate-direction-71740.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {searchLeg} from './whale-gate-71792.js';
import {collectRoutes} from './route-candidates-71750.js';
import {finalizeExecutablePlan} from './final-tactics-71797.js';
import {selectEnduranceRoute} from './endurance-select-71718.js';
import {findWhaleExitShortcut,refineWhaleGate} from './whale-refine-71803.js';
import {challengeGateExits,noGateRegression} from './whale-gate-challenge-71804.js';
const M=60000, end=r=>r.path.at(-1), markCount=r=>r.path.filter(p=>p.finished).length;
export const whaleFullMode=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length>1&&o.targets[0].type==='gate'&&o.whaleNextGate!==true;
export const firstGateOptions=o=>({...o,targets:o.targets.slice(0,1),...(Array.isArray(o.markSettings)?{markSettings:o.markSettings.slice(0,1)}:{}),routeStrategy:'race',whaleNextGate:true});
const remaining=(p,g)=>g?distance(p,targetPosition(p,g)):0;
export function firstGatePrefix(result,o){
 if(!result?.path?.length||o.targets[0]?.type!=='gate')return null;
 const i=result.path.findIndex(p=>p.finished&&p.leg===0);
 return i>0?{path:result.path.slice(0,i+1),partial:false,completedLegs:1,remaining:0,iso:[],commandAudit:result.commandAudit}:null;
}
export function sameFirstGate(a,b){
 if(!a?.path?.length||!b?.path?.length||a.path.length<b.path.length)return false;
 return b.path.every((p,i)=>{const q=a.path[i];return ['time','lat','lon','hdg','signed','mode','leg','finished'].every(k=>p[k]===q[k]);});
}
export function exitGate(prefix,g,next,o,leg){
 if(g.type!=='gate')return prefix.slice();
 const a=prefix.at(-1);let i=prefix.length-2;
 while(i>0&&Math.abs(sideNM(g,prefix[i]))<1e-7)i--;
 const approach=Math.sign(sideNM(g,prefix[i]));
 if(!approach)return null;
 const cmd=a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:a.actualHdg}:{mode:'HDG',h:a.hdg};
 // Preserve the actual incoming command until the line has been crossed,
 // using the same real integration kernel; no coordinate snapping.
 for(const minutes of [2,4,6,8,10]){
  if(a.time+minutes*M>o.maxTime||o.cancel?.())return null;
  const z=integrateCommand(a,cmd,minutes,o.wind,o.boat,o.land,next,true);
  if(!z?.samples?.length||z.finish)return null;
  if(sideNM(g,z)*approach>-.02)continue;
  const path=prefix.slice();
  for(const s of z.samples)path.push({...s,mode:cmd.mode,signed:cmd.signed,hdg:cmd.h,actualHdg:s.hdg,leg,finished:false,gateCrossed:false,buoy:false,total:(a.total??0)+s.nm,vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(path.at(-1),targetPosition(path.at(-1),next)))*R)});
  return path;
 }
 return null;
}
const profiles=[
 {id:'gate-first-tail-rot20',step:20,bin:.18,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true},
 {id:'gate-first-tail-rot30',step:30,bin:.25,keep:4,vmg:true,vmgWeight:.04,rotated:true},
];
function routeFromPath(path,o,why){
 const completedLegs=path.filter(p=>p.finished).length,partial=completedLegs<o.targets.length;
 return {path,iso:[],partial,completedLegs,remaining:partial?remaining(path.at(-1),o.targets[completedLegs]):0,stopReason:partial?(o.maxTime-path.at(-1).time<1000?'horizon':why??'blocked'):undefined,horizon:o.maxTime};
}
export async function independentTail(prefix,o,profile,progress=()=>{}){
 let path=prefix.slice();
 for(let leg=markCount({path});leg<o.targets.length;leg++){
  if(o.cancel?.())return null;
  const deadline=profile?.gateDeadlines?.[leg];
  const legOptions=Number.isFinite(deadline)?{...o,maxTime:Math.min(o.maxTime,deadline)}:o;
  const r=await searchLeg(path.at(-1),o.targets[leg],legOptions,leg,profile,progress);
  if(!r?.path?.length)break;
  path.push(...r.path.slice(1));
  if(!r.reached)break;
  if(leg+1<o.targets.length){
   const exit=exitGate(path,o.targets[leg],o.targets[leg+1],o,leg+1);
   if(!exit)break;
   path=exit;
  }
 }
 return routeFromPath(path,o);
}
export function betterContinuation(a,b,o){
 if(!a?.path?.length)return false;
 if(!b?.path?.length)return true;
 if(a.partial!==b.partial)return !a.partial;
 if(!a.partial)return end(a).time<end(b).time-1;
 const na=markCount(a),nb=markCount(b);
 if(na!==nb)return na>nb;
 // A partial route is progress, never a fictional finish ETA. Only compare
 // remaining distance when the candidates cover the same amount of forecast.
 if(Math.abs(end(a).time-end(b).time)>1000)return end(a).time>end(b).time;
 return remaining(end(a),o.targets[na])<remaining(end(b),o.targets[nb])-.01;
}
function joinTail(prefix,tail,o){
 if(!tail?.path?.length)return null;
 const anchor=prefix.at(-1),from=tail.path[0],offset=markCount({path:prefix});
 if(Math.abs(from.time-anchor.time)>1||distance(from,anchor)>.00001)return null;
 return routeFromPath(prefix.concat(tail.path.slice(1).map(p=>({...p,leg:p.leg+offset,total:(anchor.total??0)+(p.total??0)}))),o,tail.stopReason);
}
// Optional test runner injects search function only in local unit tests.
export async function continueWhaleRoute(first,o,{progress=()=>{},search=independentTail,searchMany=null,legacy=true,scenarios=[]}={}){
 if(!whaleFullMode(o))return first;
 if(o.cancel?.())throw Error('Izračun zaustavljen.');
 const fo=firstGateOptions(o),a=await verifyFinal(first,fo);
 if(!a.checked)throw Error('Prvi gate nije fizički potvrđen: '+(a.reason??''));
 const trials=[];let winner=null;
 const consider=async(r,id,protectGateTimes=false)=>{
  if(o.cancel?.()||!r?.path?.length||!sameFirstGate(r,first))return;
  const a=await verifyFinal(r,o),gateSafe=!protectGateTimes||!winner||noGateRegression(r,winner),better=a.checked&&gateSafe&&betterContinuation(r,winner,o);
  trials.push({id,checked:a.checked,reason:a.reason??(!gateSafe?'Sporiji već postignuti gate.':undefined),partial:r.partial,completedLegs:r.completedLegs,remaining:r.remaining,end:end(r).time,better});
  if(better)winner={...r,commandAudit:{...a,scheduleVerified:true,adopted:true},gateAudit:a.gateAudit};
 };
 // For a horizon ending before the first gate, the same prefix is the full
 // forecast result. A verified first crossing on a horizon boundary is kept
 // as progress, not advertised as a completed race.
 if(first.partial)await consider(routeFromPath(first.path,o,first.stopReason),'first-gate-partial');
 else{
  const exit=exitGate(first.path,o.targets[0],o.targets[1],o,1);
  if(exit){
   let parallelResults=null;
   if(searchMany)try{parallelResults=await searchMany(exit,o,profiles,progress);}catch{}
   for(const [i,profile] of profiles.entries()){
    if(o.cancel?.())throw Error('Izračun zaustavljen.');
    try{const r=parallelResults?.[i];await consider(r??await search(exit,o,profile,progress),profile.id);}catch(e){trials.push({id:profile.id,checked:false,reason:String(e?.message??e)});}
   }
   if(legacy&&!o.cancel?.()){
    // The existing general routing search remains a challenger on the
    // remaining marks, at the exact same start and time, including the
    // existing final verified optimization when the suffix is complete.
    const anchor=exit.at(-1),q={...o,start:{lat:anchor.lat,lon:anchor.lon},departure:anchor.time,targets:o.targets.slice(1),markSettings:Array.isArray(o.markSettings)?o.markSettings.slice(1):o.markSettings,whaleNextGate:false,recordIso:false,onProgress:progress};
    for(const smart of [true,false]){
     if(o.cancel?.())throw Error('Izračun zaustavljen.');
     const id=smart?'legacy-smart-tail':'legacy-basic-tail';
     try{
      const r=await (smart&&q.targets.slice(0,-1).some(g=>g.type==='gate')?routeAcrossGates:route)({...q,smart,race:smart&&o.race!==false,variant:0});
      for(const x of collectRoutes(r))await consider(joinTail(exit,x,o),id);
      if(!r.partial){
       const checked=await finalizeExecutablePlan(r,q,{alternatives:collectRoutes(r).slice(1),progress});
       if(checked?.commandAudit?.checked)await consider(joinTail(exit,checked,o),id+'-verified');
      }
     }catch(e){trials.push({id,checked:false,reason:String(e?.message??e)});}
    }
   }
   // If the finish is within the forecast, run the established Endurance
   // scenario-based selector on the suffix alone, with the locked prefix.
   // It may only replace the current fastest checked continuation if it
   // genuinely improves ETA on the active forecast.
   if(winner&&!winner.partial&&scenarios.length&&['endurance','adaptive'].includes(o.routeStrategy)&&!o.cancel?.()){
    const anchor=exit.at(-1),q={...o,start:{lat:anchor.lat,lon:anchor.lon},departure:anchor.time,targets:o.targets.slice(1),markSettings:Array.isArray(o.markSettings)?o.markSettings.slice(1):o.markSettings,whaleNextGate:false};
    const tail={...winner,path:[{...q.start,time:q.departure,total:0},...winner.path.slice(exit.length).map(p=>({...p,leg:p.leg-1,total:(p.total??0)-(anchor.total??0)}))],completedLegs:q.targets.length,iso:[]};
    try{
     if((await verifyFinal(tail,q)).checked&&(o.routeStrategy!=='adaptive'||scenarios.length>1)){
      const selected=await selectEnduranceRoute(tail,[],q,scenarios,{adaptive:o.routeStrategy==='adaptive',onProgress:progress});
      if(selected?.ok)await consider(joinTail(exit,selected.result,o),'endurance-tail');
     }
    }catch(e){trials.push({id:'endurance-tail',checked:false,reason:String(e?.message??e)});}
   }
   await consider(routeFromPath(exit,o),'verified-gate-exit');
   // Both refinements are additional checked challengers. Keep the original
   // profiles and legacy routes. The first-gate prefix remains byte-for-byte
   // identical and neither refinement can lower rank or worsen finish ETA.
   if(winner&&markCount(winner)>=1&&!o.cancel?.()){
    const baseline=winner;
    try{
     const short=await findWhaleExitShortcut(baseline,o,{progress});
     if(short){
      const pre=routeFromPath(short.prefix,o);
      const audit=await verifyFinal(pre,o);
      if(audit.checked)await consider(await search(short.prefix,o,profiles[0],progress),'whale-two-locked-exit');
      else trials.push({id:'whale-two-locked-exit',checked:false,reason:audit.reason});
     }
    }catch(e){trials.push({id:'whale-two-locked-exit',checked:false,reason:String(e?.message??e)});}
    // Also challenge the baseline if a simplified exit changed the route;
    // a locally quicker gate must win at the same actual forecast horizon.
    const sources=winner===baseline?[baseline]:[winner,baseline];
    for(const source of sources){
     for(let leg=1;leg<o.targets.length;leg++){
      if(o.cancel?.())break;
      try{
       const proposals=await refineWhaleGate(source,o,leg,{progress,exitGate});
       for(const item of proposals.slice(0,2)){
        const pre=routeFromPath(item.prefix,o);
        const audit=await verifyFinal(pre,o);
        if(!audit.checked){trials.push({id:'whale-local-gate-'+leg+'-'+item.hours,checked:false,reason:audit.reason});continue;}
        const r=pre.partial?await search(item.prefix,o,profiles[0],progress):pre;
        await consider(r,'whale-local-gate-'+leg+'-'+item.hours);
       }
      }catch(e){trials.push({id:'whale-local-gate-'+leg,checked:false,reason:String(e?.message??e)});}
     }
    }
   }
   if(winner&&!o.cancel?.()){
    try{
     await challengeGateExits(winner,o,{search,consider,progress,exitGate,getWinner:()=>winner});
    }catch(e){trials.push({id:'whale-exit-challenge',checked:false,reason:String(e?.message??e)});}
   }
  }else await consider(routeFromPath(first.path,o),'gate-only-boundary');
  // Additional challenger, not a replacement for the established full
  // continuation. For an ordinary whale line gate, an immediate turn is legal.
  if(!o.targets[0].approachSide&&o.markSettings?.[0]?.passMode==='line'&&!o.cancel?.()){
   try{await consider(await search(first.path,o,profiles[0],progress),'whale-immediate-line-touch');}
   catch(e){trials.push({id:'whale-immediate-line-touch',checked:false,reason:String(e?.message??e)});}
  }
 }
 if(o.cancel?.())throw Error('Izračun zaustavljen.');
 if(!winner)throw Error('Nastavak iz prvog gatea nije fizički potvrđen.');
 return {...winner,risk:routeRisk(winner.path,o.wind,o.boat),whaleUnified:{status:'verified',firstGateEta:first.partial?null:end(first).time,prefixPoints:first.path.length,requestedStrategy:o.routeStrategy,trials}};
}


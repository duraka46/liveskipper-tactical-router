import {rescueStall} from './stall-rescue-71711.js';
import {weather} from './weather-7177.js';
import {verifyAndSelectPlan} from './commands-7177.js';
import {searchStrategicRoutes} from './strategic-search-7176.js';
import {sourceAt} from './forecast-stability-7172.js';
import {selectEnduranceRoute} from './endurance-select-71712.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {loadReference} from './reference-714.js';
import {requireReference} from './reference-guard-7175.js';
import {refineTwaHolds} from './twa-holds-716.js';
import {refineSteering} from './precision-716.js';
import {stabilizeRoute} from './stability-716.js';
import {correctedWind} from './performance-716.js';
import {makeLand,route,routeAcrossGates,routeRisk} from './core-7165.js';
let coast=null,context=null;
self.onmessage=async({data:m})=>{
 if(m.type==='setup'){context=null;try{const next=m.context;if(!next?.referenceBytes)throw Error('WASM nedostaje u radniku');await loadReference(next.referenceBytes);requireReference(next.options.boat);if(m.avoid&&!coast){let r=await fetch('./land10.json');if(!r.ok)throw Error('Maska kopna '+r.status);coast=makeLand(await r.json())}context=next;self.postMessage({type:'ready',result:{referenceActive:true}})}catch(e){self.postMessage({type:'error',message:e.message})}return}
 if(!context){self.postMessage({type:'error',id:m.id,message:'Radnik nema potvrđen WASM'});return;}
 try{requireReference(context.options.boat)}catch(e){self.postMessage({type:'error',id:m.id,message:e.message});return;}
 if(m.type==='command-audit'){
  try{const {manifest,frames,options,calibration}=context,wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),calibration);
   const result=await verifyAndSelectPlan(m.result,{...options,wind,land:options.avoid?coast:null},{robust:m.robust===true});
   self.postMessage({type:'command-audit-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='stall-rescue'){
  try{
   const {manifest,frames,options,calibration}=context;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:(lat,lon,t)=>correctedWind(weather(s.manifest,s.frames,lat,lon,t),calibration)}));
   const opts={...options,wind:scenarios.at(-1).wind,land:options.avoid?coast:null};
   const result=await rescueStall(m.result,opts,scenarios,{onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'stall-rescue-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='strategic'){
  try{
   const {manifest,frames,options,calibration}=context;
   const wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),calibration);
   const result=await searchStrategicRoutes(m.result,{...options,wind,land:options.avoid?coast:null},{onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'strategic-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}
  return;
 }
 if(m.type==='endurance'){
  try{
   const {manifest,frames,options,calibration}=context;
   const snapshots=[m.previous,{manifest,frames}],scenarios=snapshots.map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:(lat,lon,t)=>correctedWind(weather(s.manifest,s.frames,lat,lon,t),calibration)}));
   const opts={...options,wind:scenarios.at(-1).wind,land:options.avoid?coast:null};
   const result=await selectEnduranceRoute(m.result,m.candidates,opts,scenarios,{adaptive:m.adaptive===true,strategicScan:m.strategicScan,legacyBase:m.legacyBase,onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   if(result.ok&&!result.result.risk)result.result.risk=routeRisk(result.result.path,opts.wind,opts.boat);
   self.postMessage({type:'endurance-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}
  return;
 }
 if(m.type==='tactical'){
  const {manifest,frames,options}=context;
  const wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),context.calibration);
  try{
   const result=await refineTacticalETA(m.result,{...options,wind,land:options.avoid?coast:null,onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})},m.candidates||[]);
   if(!result.risk)result.risk=routeRisk(result.path,wind,options.boat);
   self.postMessage({type:'tactical-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message})}
  return;
 }
 if(m.type==='precision'){
  const {manifest,frames,options}=context;
  const wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),context.calibration);
  try{
   const result=await (options.steeringMode==='twa'?refineTwaHolds:refineSteering)(m.result,{...options,wind,land:options.avoid?coast:null,onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   if(result!==m.result)result.risk=routeRisk(result.path,wind,options.boat);
   self.postMessage({type:'precision-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message})}
  return;
 }
 if(m.type!=='run')return;
 const {id,config}=m,{manifest,frames,options}=context,wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),context.calibration);
 try{let run=config.global?routeAcrossGates:route,last=0;let result=await run({...options,...config,wind,land:options.avoid?coast:null,onProgress:p=>{if(Date.now()-last<400)return;last=Date.now();self.postMessage({type:'progress',id,progress:{...p,iso:p.iso.slice(-30).map(g=>g.filter((_,i)=>i%Math.max(1,Math.ceil(g.length/150))===0))}})}});const raw=result;
 if(options.steeringMode==='twa'){
  const {searchAlternatives=[],...primary}=raw;
  result={...primary,optimizationCandidates:searchAlternatives};
 }else result=await stabilizeRoute(raw,{...options,wind,land:options.avoid?coast:null});result.risk=routeRisk(result.path,wind,options.boat);if(result!==raw&&options.steeringMode!=='twa'){raw.risk=routeRisk(raw.path,wind,options.boat);const {searchAlternatives:discardSearch,...rawRoute}=raw;result={...result,rawRoute}}self.postMessage({type:'result',id,result})}
 catch(e){self.postMessage({type:'error',id,message:e.message})}
}


import {safeMicroTactics} from './micro-tactics-71850.js';
import {manifestWhaleKey} from './whale-release-seed-71835.js';
import {solvePureWhaleRoute,pureWhale,onlyTwa} from './whale-pure-twa-71850.js';
import {gatePositionActive,selectWhaleGatePosition,compareGatePositionAlert} from './whale-gate-eta-71820.js';
import {searchLeg as whaleSearchLeg} from './whale-gate-71792.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {continueWhaleRoute,independentTail} from './whale-unified-71811.js';
import {collectRoutes} from './route-candidates-71750.js';
import {whaleCourseTargets} from './whale-north-gate-71813.js';
import {directedTargets,checkGateDirections} from './gate-direction-71740.js';
import {loadGalapagosContextLand} from './land-galapagos-71830.js';
import {comparePreviousRoute,replayPreviousRoute} from './whale-alert-compare-71796.js';
import {rescueStall} from './stall-rescue-71718.js';
import {makeCalibratedWind} from './weather-71745.js';
import {finalizeExecutablePlan,improveVerifiedPlan} from './final-tactics-71810.js';
import {runStarCandidate} from './whale-star-corridor-71810.js';
import {resolveWindow} from './checkpoint-tactics-71723.js';
import {searchStrategicRoutes} from './strategic-search-71714.js';
import {sourceAt} from './forecast-stability-7172.js';
import {selectEnduranceRoute} from './endurance-select-71718.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {loadReference} from './reference-714.js';
import {requireReference} from './reference-guard-7175.js';
import {refineTwaHolds} from './twa-holds-716.js';
import {refineSteering} from './precision-716.js';
import {stabilizeRoute} from './stability-716.js';
import {makeLand,route,routeAcrossGates,routeRisk,solveGateBranch} from './core-71750.js';
import {solveLaunchTail} from './short-horizon-71714.js';
let coast=null,context=null,sharedVmgCache=new Map(),currentWind=null,retainedChild=null,gatePool=[],corridorVmgCache=new Map();
// Reuse the same isolated child within one immutable forecast/boat snapshot.
// Never reuse it across setup calls, and drop it on any failed request.
const discardChild=()=>{if(retainedChild){retainedChild.terminate();retainedChild=null;}};
const canParallel=()=>typeof Worker!=='undefined'&&(globalThis.navigator?.hardwareConcurrency??1)>=4;
function childCall(child,msg,expected,onProgress){
 return new Promise((resolve,reject)=>{
  const idleError=e=>{e.preventDefault?.();if(retainedChild===child)discardChild();else{const i=gatePool.indexOf(child);if(i>=0){child.terminate();gatePool[i]=null;}}};
  const finish=(ok,value)=>{
   child.onmessage=null;child.onerror=idleError;child.onmessageerror=idleError;
   if(ok)resolve(value);else reject(value);
  };
  child.onmessage=({data})=>{if(data.type==='progress'){onProgress?.(data.progress);return;}if(data.type==='error')finish(false,Error(data.message));else if(data.type===expected)finish(true,data.result);};
  child.onerror=e=>{e.preventDefault?.();finish(false,Error(e.message||'Radnik nije dostupan'));};
  child.onmessageerror=()=>finish(false,Error('Nečitljiv odgovor radnika'));
  try{child.postMessage(msg);}catch(e){finish(false,e);}
 });
}
async function inChild(message,expected,onProgress){
 try{
  if(!retainedChild){
   retainedChild=new Worker(new URL('./router-worker-71749.js',import.meta.url),{type:'module'});
   const ready=await childCall(retainedChild,{type:'setup',context,avoid:context.options.avoid},'ready');
   if(!ready?.referenceActive)throw Error('Radnik nije potvrdio WASM');
  }
  if(!retainedChild)throw Error('Radnik nije dostupan');
  return await childCall(retainedChild,message,expected,onProgress);
 }catch(e){discardChild();throw e;}
}
// Two additional workers per active parent on 8+ logical cores, up to
// four on 16+ with sufficient reported memory. A gate stage is a barrier: all results are consumed in
// original order. Workers process exactly the same unmodified branch search.
const canGateParallel=()=>typeof Worker!=='undefined'&&(globalThis.navigator?.hardwareConcurrency??1)>=8;
function discardGatePool(){for(const w of gatePool)w?.terminate();gatePool=[];}
async function inGateChild(lane,message,progress,expected='gate-branch-result'){
 try{
  if(!gatePool[lane]){
   const w=new Worker(new URL('./router-worker-71749.js',import.meta.url),{type:'module'});
   gatePool[lane]=w;
   const ready=await childCall(w,{type:'setup',context,avoid:context.options.avoid},'ready');
   if(!ready?.referenceActive)throw Error('Radnik nije potvrdio WASM');
  }
  return await childCall(gatePool[lane],message,expected,progress);
 }catch(e){gatePool[lane]?.terminate();gatePool[lane]=null;throw e;}
}
async function solveGateBranches(tasks,opts,solve){
 const {wind,land,cancel,onProgress,sharedVmgCache,solveGateBranches:adapter,...serial}=opts;
 const answers=new Array(tasks.length);
 const workers=Math.min((globalThis.navigator?.hardwareConcurrency??1)>=16&&(globalThis.navigator?.deviceMemory??8)>=8?4:2,tasks.length-1);
 let cursor=Math.min(workers+1,tasks.length);
 const lane=async(index,first)=>{
  for(let i=first;i<tasks.length;i=cursor++){
   if(cancel?.())throw Error('Izračun zaustavljen.');
   try{answers[i]=index<0?await solve(tasks[i]):await inGateChild(index,{type:'gate-branch',id:i,task:tasks[i],options:serial},onProgress);}
   catch(e){if(cancel?.())throw e;answers[i]=undefined;}
  }
 };
 const remote=Array.from({length:workers},(_,i)=>lane(i,i+1));
 await Promise.all([...remote,lane(-1,0)]);
 // Any failed worker task is repeated in full locally by the stage solver.
 return answers;
}
// Four independent corridor zones, all completed in deterministic order.
// Corridor-only jobs do not spawn nested workers. A 4-core PC can
// run a single additional lane without shrinking the search. Memory-poor
// machines fall back to the exact same serial work.
const corridorLanes=()=>{const n=globalThis.navigator?.hardwareConcurrency??1,m=globalThis.navigator?.deviceMemory??8;return typeof Worker==='undefined'||m<4||n<4?0:n>=16&&m>=8?4:n>=8?2:1;};
async function solveCorridorZones(zones){
 const results=new Array(zones.length),workers=Math.min(corridorLanes(),zones.length-1),localVmgCache=new Map();
 let cursor=workers+1;
 const lane=async(index,first)=>{for(let i=first;i<zones.length;i=cursor++){
  const q=zones[i],{wind,land,cancel,onProgress,sharedVmgCache,solveGateBranches, ...serial}=q;
  try{results[i]=index<0?await route({...q,sharedVmgCache:localVmgCache}):await inGateChild(index,{type:'corridor-zone',id:i,options:serial},null,'corridor-zone-result');}catch{}
 }};
 await Promise.all([...Array.from({length:workers},(_,i)=>lane(i,i+1)),lane(-1,0)]);
 return results;
}
async function solveParallelTail(q){
 if(!canGateParallel())return solveLaunchTail(q);
 // Identical tail pipeline, only the gate-branch scheduling is substituted.
 const solver=q.targets.slice(0,-1).some(g=>g.type==='gate')?routeAcrossGates:route;
 const raw=await solver({...q,solveGateBranches});
 if(raw.partial||q.cancel?.())return {status:'partial',tails:[]};
 const stable=await stabilizeRoute(raw,q);
 let refined=stable;
 if(!q.cancel?.())try{refined=await refineSteering(stable,q);}catch{}
 if(q.tacticalOptimizer!==false&&!q.cancel?.())try{refined=await refineTacticalETA(refined,{...q,tacticalBudgetMs:Infinity},[]);}catch{}
 const tails=[refined,stable,raw].filter((r,i,a)=>r?.path?.length&&!r.partial&&a.findIndex(x=>x.path===r.path)===i).map(({iso,searchAlternatives,rawRoute,candidates,optimizationCandidates,...r})=>r);
 return {status:'complete',tails};
}
// One parent lane + one isolated child lane. Every result is awaited and
// consumed in original order. In case of child failure, re-run the task
// locally, not a partial search; no time limits or changes to candidates.
function solveWindows(base,tasks,opts,progress){
 const answers=tasks.map(()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};});
 let cursor=0;
 const lane=async child=>{
  while(cursor<tasks.length){
   const i=cursor++,{w,forced}=tasks[i];let result;
   try{
    result=child?await inChild({type:'checkpoint-window',id:i,base,w,forced,etaFirst:!!opts.etaFirst,routeStrategy:opts.routeStrategy},'checkpoint-window-result'):await resolveWindow(base,opts,w,forced);
   }catch{result=undefined;}
   answers[i].resolve(result);
  }
 };
 // Start the child before CPU work in this thread. Child and parent have
 // separate pure WASM instances and deterministic local caches.
 void lane(true);void lane(false);
 return answers.map(x=>x.promise);
}
async function solveBranches(tasks,solve){
 if(!canParallel())return null;
 const [a,b]=tasks;
 const {wind,land,cancel,onProgress,sharedVmgCache,...serial}=b.q;
 // Parent runs one complete branch, child runs the other. On failure
 // calculate the missing branch normally: never silently drop it.
 if(canGateParallel())a.q.onProgress({});
 const p=canGateParallel()?solveParallelTail(a.q).catch(()=>solve(a)):solve(a);
 let second;
 try{
  b.q.onProgress({});
  second=await inChild({type:'launch-tail',id:0,options:serial},'launch-tail-result',onProgress);
 }catch{second=null;}
 const first=await p;
 return [first,second??await solve(b)];
}
async function computeRun(config,onProgress){
 const {manifest,frames,options,calibration}=context,wind=currentWind,land=options.avoid?coast:null;
 let run=config.global?routeAcrossGates:route,last=0;
 let result=await run({...options,...config,wind,land,sharedVmgCache,solveGateBranches:canGateParallel()?solveGateBranches:null,onProgress:p=>{if(Date.now()-last<400)return;last=Date.now();onProgress?.({...p,iso:p.iso.slice(-30).map(g=>g.filter((_,i)=>i%Math.max(1,Math.ceil(g.length/150))===0))});}});
 const raw=result;
 if(options.steeringMode!=='twa')result=await stabilizeRoute(raw,{...options,wind,land});
 const [primary,...others]=collectRoutes(result,raw);
 result={...primary,risk:routeRisk(primary.path,wind,options.boat),optimizationCandidates:others.map(({iso,...r})=>r)};
 return result;
}
async function runPair(configs,onProgress){
 const run=async(config,i)=>{try{return {ok:true,result:await computeRun(config,p=>onProgress({...p,variantIndex:i}))};}catch(e){return {ok:false,error:String(e.message||e)};}};
 if(!canParallel()||configs.length!==2){const out=[];for(let i=0;i<configs.length;i++)out.push(await run(configs[i],i));return out;}
 const first=run(configs[0],0);
 let second;
 try{second={ok:true,result:await inChild({type:'run',id:1,config:configs[1]},'result',p=>onProgress({...p,variantIndex:1}))};}
 catch{second=null;}
 return [await first,second??await run(configs[1],1)];
}

// Isolated, snapshot-local workers used only for the Xmas Whale gate
// pipeline. Work is completed in deterministic input order, not arrival
// order; a failing worker returns an empty slot for full local retry.
function whalePool(o){
 const cpu=globalThis.navigator?.hardwareConcurrency??1,mem=globalThis.navigator?.deviceMemory??8;
 const cap=typeof Worker==='undefined'||cpu<4||mem<4?0:cpu>=16&&mem>=8?4:cpu>=8&&mem>=8?3:cpu>=8?2:1;
 if(!cap||!whaleGateMode(o))return null;
 const children=[];
 async function remote(lane,t,i,progress){
  try{
   if(!children[lane]){
    const child=new Worker(new URL(import.meta.url),{type:'module'});children[lane]=child;
    const ready=await childCall(child,{type:'setup',context,avoid:o.avoid},'ready');
    if(!ready?.referenceActive)throw Error('WASM nije potvrđen.');
   }
   const result=await childCall(children[lane],{type:'whale-search-leg',id:i,task:t},'whale-search-leg-result',progress);
   const child=children[lane],idleError=e=>{e.preventDefault?.();child?.terminate();if(children[lane]===child)children[lane]=null;};
   if(child){child.onerror=idleError;child.onmessageerror=idleError;}
   return result;
  }catch{children[lane]?.terminate();children[lane]=null;return undefined;}
 }
 async function solve(tasks,opts,progress){
  const results=new Array(tasks.length),n=Math.min(cap,tasks.length-1);let cursor=0;
  let last=0;const report=p=>{const now=Date.now();if(now-last>=250){last=now;progress(p);}};
  async function lane(index){
   for(let i=cursor++;i<tasks.length;i=cursor++){
    if(opts.cancel?.())return;
    const t=tasks[i];
    try{results[i]=index<0?await whaleSearchLeg(t.start,t.goal,opts,t.leg,t.profile,report):await remote(index,t,i,report);}
    catch{results[i]=undefined;}
   }
  }
  await Promise.all([...Array.from({length:Math.max(0,n)},(_,i)=>lane(i)),lane(-1)]);
  return results;
 }
 return {solve,close:()=>{for(const child of children)child?.terminate();}};
}
async function whaleAudit(fn,seed,opts,config){
 if(!whaleGateMode(opts))return fn(seed,opts,config);
 // The earlier routing stages have completed; their idle workers are no
 // longer required. Avoid competing with the new independent whale pool.
 discardChild();discardGatePool();
 const pool=whalePool(opts);
 let starChild=null;
 const cpu=globalThis.navigator?.hardwareConcurrency??1,mem=globalThis.navigator?.deviceMemory??8;
 const solveStarCorridor=typeof Worker!=='undefined'&&cpu>=8&&mem>=8?async()=>{
  try{
   starChild=new Worker(new URL(import.meta.url),{type:'module'});
   const ready=await childCall(starChild,{type:'setup',context,avoid:opts.avoid},'ready');
   if(!ready?.referenceActive)throw Error('WASM nije potvrđen.');
   // Separate progress stream is deliberately not interleaved into the
   // original route's progress bar or candidate ordering.
   return await childCall(starChild,{type:'whale-star-corridor',id:1},'whale-star-corridor-result');
  }catch{return null;}finally{starChild?.terminate();starChild=null;}
 }:null;
 try{return await fn(seed,opts,{...config,solveWhaleSearches:pool?.solve,solveStarCorridor});}
 finally{pool?.close();starChild?.terminate();}
}

self.onmessage=async({data:m})=>{
 if(m.type==='setup'){discardChild();discardGatePool();context=null;currentWind=null;sharedVmgCache=new Map();corridorVmgCache=new Map();try{const next=m.context;if(!next?.referenceBytes)throw Error('WASM nedostaje u radniku');await loadReference(next.referenceBytes);requireReference(next.options.boat);if(m.avoid&&!coast)coast=await loadGalapagosContextLand(fetch,next.options,false);const wind=makeCalibratedWind(next.manifest,next.frames,next.calibration);context={...next,options:{...next.options,targets:whaleCourseTargets(next.options.targets,next.options.boat)}};currentWind=wind;self.postMessage({type:'ready',result:{referenceActive:true}})}catch(e){self.postMessage({type:'error',message:e.message})}return}
 if(!context){self.postMessage({type:'error',id:m.id,message:'Radnik nema potvrđen WASM'});return;}
 try{requireReference(context.options.boat)}catch(e){self.postMessage({type:'error',id:m.id,message:e.message});return;}
 if(m.type==='whale-pure'){
  try{const opts={...context.options,forecastRunKey:manifestWhaleKey(context.manifest),steeringMode:'twa',wind:currentWind,land:context.options.avoid?coast:null};const children=new Set();const parallel=!m.branchOnly&&typeof Worker!=='undefined'&&(globalThis.navigator?.hardwareConcurrency??1)>=8&&(globalThis.navigator?.deviceMemory??8)>=8;
  const solveOpeningTail=parallel?async(q,progress)=>{let child;try{const {wind,land,cancel,...serial}=q;child=new Worker(new URL(import.meta.url),{type:'module'});children.add(child);const ready=await childCall(child,{type:'setup',context:{...context,options:serial},avoid:q.avoid},'ready');if(!ready?.referenceActive)throw Error('WASM nije potvrđen.');return await childCall(child,{type:'whale-pure',branchOnly:true,id:1},'whale-pure-result',progress);}finally{child?.terminate();children.delete(child);}}:null;
  let result;try{result=await solvePureWhaleRoute(opts,{history:m.history??[],seeds:m.seeds??[],earlyCorridors:!m.branchOnly,branchOnly:!!m.branchOnly,solveOpeningTail,progress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});}finally{for(const child of children)child.terminate();}self.postMessage({type:'whale-pure-result',id:m.id,result});}catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='monitor-replay'||m.type==='monitor-compare'){
  try{
   const opts={...context.options,wind:currentWind,land:context.options.avoid?coast:null};
   if(m.type==='monitor-replay'&&!checkGateDirections(m.reference,whaleCourseTargets(m.reference?.marks||context.options.targets,context.options.boat)).ok){self.postMessage({type:'monitor-replay-result',id:m.id,result:{ok:false,reason:'Stara ruta ima neispravan smjer prolaza gatea.'}});return;}
   if(m.type==='monitor-compare'&&pureWhale(opts)&&!onlyTwa(m.result))throw Error('Kitovi: HDG ruta nije dopuštena.');
   if(m.type==='monitor-compare'&&(!m.result?.commandAudit?.checked||!checkGateDirections(m.result,context.options.targets).ok))throw Error('Nova ruta nije potvrđena.');
   const r=m.type==='monitor-replay'?await replayPreviousRoute(m.reference,opts):await comparePreviousRoute(m.reference,m.result,opts);
   if(m.type==='monitor-compare'&&r.ok&&r.deltaMs>0&&gatePositionActive(opts)){
    const old={path:r.track,partial:false,completedLegs:1};
    const safe=await compareGatePositionAlert(old,m.result,opts);
    if(safe===false){self.postMessage({type:'monitor-compare-result',id:m.id,result:{ok:false,reason:'Brži gate ne prolazi provjeru sigurnog smjera i razmaka.'}});return;}
    if(safe===null&&opts.maxTime-Math.min(r.eta,r.newEta)>=4*3600000){self.postMessage({type:'monitor-compare-result',id:m.id,result:{ok:false,reason:'Brži gate pronađen, ali prolaz nije potvrđen.'}});return;}
   }
   const answer=r.ok?{ok:true,oldEta:r.eta,...(m.type==='monitor-compare'?{newEta:r.newEta,deltaMs:r.deltaMs,marks:r.newGateTimes?.length,strategy:context.options.routeStrategy}: {})}:{ok:false,reason:r.reason};
   self.postMessage({type:m.type+'-result',id:m.id,result:answer});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='whale-gate-position'){
  try{
   const opts={...context.options,wind:currentWind,land:context.options.avoid?coast:null};
   const result=await selectWhaleGatePosition(m.first,opts,{alternatives:m.alternatives??[],previousRecord:m.previousRecord??null,progress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'whale-gate-position-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='whale-star-corridor'){
  try{
   const opts={...context.options,wind:currentWind,land:context.options.avoid?coast:null};
   const result=await runStarCandidate(opts);
   self.postMessage({type:'whale-star-corridor-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='whale-search-leg'){
  try{
   const opts={...context.options,wind:currentWind,land:context.options.avoid?coast:null},t=m.task;
   const result=await whaleSearchLeg(t.start,t.goal,opts,t.leg,t.profile,p=>self.postMessage({type:'progress',id:m.id,progress:p}));
   self.postMessage({type:'whale-search-leg-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='whale-tail-profile'){
  try{
   const opts={...context.options,wind:currentWind,land:context.options.avoid?coast:null};
   const result=await independentTail(m.prefix,opts,m.profile,p=>self.postMessage({type:'progress',id:m.id,progress:p}));
   self.postMessage({type:'whale-tail-profile-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='whale-continue'){
  try{
   const {options,manifest,frames,calibration}=context;
   const opts={...options,...m.options,whaleNextGate:false,targets:whaleCourseTargets(m.options.targets,m.options.boat??options.boat),wind:currentWind,land:options.avoid?coast:null,sharedVmgCache,solveGateBranches:canGateParallel()?solveGateBranches:null};
   let lastProgress=0;const progress=p=>{if(Date.now()-lastProgress<400)return;lastProgress=Date.now();const {iso,...light}=p;self.postMessage({type:'progress',id:m.id,progress:light});};
   const scenarios=[m.previous,{manifest,frames}].filter(Boolean).map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   // Parallelize the two independent tail profiles, not the contents of
   // the search. Commit results in the fixed original order; retry failed
   // remote work locally without dropping any candidate.
   const searchMany=canParallel()?async(prefix,q,profiles,notify)=>{
    let child=null;
    try{
     child=new Worker(new URL(import.meta.url),{type:'module'});
     const {wind,land,cancel,onProgress,sharedVmgCache,solveGateBranches:branchAdapter,...serial}=q;
     const ready=await childCall(child,{type:'setup',context:{...context,options:serial},avoid:q.avoid},'ready');
     if(!ready?.referenceActive)throw Error('WASM nije potvrđen.');
     const local=independentTail(prefix,q,profiles[0],notify);
     const remote=childCall(child,{type:'whale-tail-profile',id:1,prefix,profile:profiles[1]},'whale-tail-profile-result',notify).catch(()=>null);
     const [a,b]=await Promise.all([local,remote]);return [a,b];
    }catch{return null;}finally{child?.terminate();}
   }:null;
   const result=await continueWhaleRoute(m.first,opts,{progress,searchMany,scenarios});
   self.postMessage({type:'whale-continue-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='run-pair'){
  try{const result=await runPair(m.configs,p=>self.postMessage({type:'progress',id:m.id,progress:p}));self.postMessage({type:'run-pair-result',id:m.id,result});}
  catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='corridor-zone'){
  try{const result=await route({...context.options,...m.options,wind:currentWind,land:context.options.avoid?coast:null,sharedVmgCache:corridorVmgCache,onProgress:()=>{}});self.postMessage({type:'corridor-zone-result',id:m.id,result});}
  catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='gate-branch'){
  try{
   let last=0;
   const result=await solveGateBranch({...context.options,...m.options,wind:currentWind,land:context.options.avoid?coast:null,sharedVmgCache,onProgress:p=>{
    if(Date.now()-last<500)return;last=Date.now();self.postMessage({type:'progress',id:m.id,progress:{...p,iso:p.iso.slice(-30).map(g=>g.filter((_,i)=>i%Math.max(1,Math.ceil(g.length/150))===0))}});
   }},m.task);
   self.postMessage({type:'gate-branch-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='launch-tail'){
  try{const {manifest,frames,options,calibration}=context,wind=currentWind;let last=0;
   const result=await solveParallelTail({...options,...m.options,wind,land:options.avoid?coast:null,sharedVmgCache,onProgress:p=>{if(Date.now()-last<500)return;last=Date.now();self.postMessage({type:'progress',id:m.id,progress:{leg:p.leg,remaining:p.remaining,branch:p.branch,branches:p.branches}});}});
   self.postMessage({type:'launch-tail-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='checkpoint-window'){
  try{
   const opts={...context.options,etaFirst:m.etaFirst,routeStrategy:m.routeStrategy??context.options.routeStrategy,wind:currentWind,land:context.options.avoid?coast:null};
   const result=await resolveWindow(m.base,opts,m.w,m.forced);
   self.postMessage({type:'checkpoint-window-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='micro-tactics'){
  try{
   const {manifest,frames,options,calibration}=context,wind=currentWind;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   const result=await safeMicroTactics(m.result,{...options,wind,land:options.avoid?coast:null},{scenarios,progress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'micro-tactics-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='verify-tactics'){
  try{
   const {manifest,frames,options,calibration}=context,wind=currentWind;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   const result=await whaleAudit(improveVerifiedPlan,m.result,{...options,wind,land:options.avoid?coast:null},{scenarios,history:m.history??[],routeHistory:m.routeHistory??[],alertHistory:m.alertHistory??[],peerRouteHistory:m.peerRouteHistory??[],solveWindows:canParallel()?solveWindows:null,solveCorridorZones:corridorLanes()>0?solveCorridorZones:null,progress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'verify-tactics-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='command-audit'){
  try{const {manifest,frames,options,calibration}=context,wind=currentWind;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   const result=await whaleAudit(finalizeExecutablePlan,m.result,{...options,wind,land:options.avoid?coast:null},{alternatives:m.alternatives??[],scenarios,history:m.history??[],routeHistory:m.routeHistory??[],alertHistory:m.alertHistory??[],peerRouteHistory:m.peerRouteHistory??[],solveWindows:canParallel()?solveWindows:null,solveCorridorZones:corridorLanes()>0?solveCorridorZones:null,progress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'command-audit-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='stall-rescue'){
  try{
   const {manifest,frames,options,calibration}=context;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   const opts={...options,wind:scenarios.at(-1).wind,land:options.avoid?coast:null};
   const result=await rescueStall(m.result,opts,scenarios,{onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'stall-rescue-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}return;
 }
 if(m.type==='strategic'){
  try{
   const {manifest,frames,options,calibration}=context;
   const wind=currentWind;
   const result=await searchStrategicRoutes(m.result,{...options,wind,land:options.avoid?coast:null},{onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   self.postMessage({type:'strategic-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}
  return;
 }
 if(m.type==='endurance'){
  try{
   const {manifest,frames,options,calibration}=context;
   const snapshots=[m.previous,{manifest,frames}].filter(Boolean),scenarios=snapshots.map(s=>({id:s.manifest.run_id,initTime:Date.parse(s.manifest.init_time),sourceAt:t=>sourceAt(s.manifest,t),maxTime:Date.parse(s.manifest.steps.at(-1).valid_time),wind:s.manifest===manifest?currentWind:makeCalibratedWind(s.manifest,s.frames,calibration)}));
   const opts={...options,wind:scenarios.at(-1).wind,land:options.avoid?coast:null,sharedVmgCache};
   let lastProgress=0;
   const result=await selectEnduranceRoute(m.result,m.candidates,opts,scenarios,{adaptive:m.adaptive===true,strategicScan:m.strategicScan,legacyBase:m.legacyBase,solveBranches:canParallel()?solveBranches:null,onProgress:p=>{if(p.phase==='short-horizon'&&Date.now()-lastProgress<400)return;lastProgress=Date.now();self.postMessage({type:'progress',id:m.id,progress:p});}});
   if(result.ok&&!result.result.risk)result.result.risk=routeRisk(result.result.path,opts.wind,opts.boat);
   self.postMessage({type:'endurance-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message});}
  return;
 }
 if(m.type==='tactical'){
  const {manifest,frames,options}=context;
  const wind=currentWind;
  try{
   const result=await refineTacticalETA(m.result,{...options,tacticalBudgetMs:Infinity,wind,land:options.avoid?coast:null,onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})},m.candidates||[]);
   if(!result.risk)result.risk=routeRisk(result.path,wind,options.boat);
   self.postMessage({type:'tactical-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message})}
  return;
 }
 if(m.type==='precision'){
  const {manifest,frames,options}=context;
  const wind=currentWind;
  try{
   const result=await (options.steeringMode==='twa'?refineTwaHolds:refineSteering)(m.result,{...options,wind,land:options.avoid?coast:null,onProgress:p=>self.postMessage({type:'progress',id:m.id,progress:p})});
   if(result!==m.result)result.risk=routeRisk(result.path,wind,options.boat);
   self.postMessage({type:'precision-result',id:m.id,result});
  }catch(e){self.postMessage({type:'error',id:m.id,message:e.message})}
  return;
 }
 if(m.type!=='run')return;
 const {id,config}=m;
 try{const result=await computeRun(config,p=>self.postMessage({type:'progress',id,progress:p}));self.postMessage({type:'result',id,result});}
 catch(e){self.postMessage({type:'error',id,message:e.message})}
}

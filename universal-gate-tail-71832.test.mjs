import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {test} from 'node:test';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {challengeUniversalGateTail,universalTailAnchors} from './universal-gate-tail-71832.js';
import {readFile} from 'node:fs/promises';
const all={...boats,...newReferenceBoats};
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
function create(boat,mode='heading'){
 boat={...boat,sail:'auto',simulationSpeed:1};
 const dep=Date.UTC(2026,11,31,9),wind=()=>({tws:20,twd:0}),land={segment:()=>false};
 const head=90,sp=speed(20,90,boat),distance=6*sp;
 const goal={type:'gate',a:{lat:-1.5,lon:distance/60},b:{lat:1.5,lon:distance/60},role:'finish'};
 const start={lat:0,lon:0},o={start,departure:dep,targets:[goal],boat,wind,land,avoid:true,step:10,steeringMode:mode,routeStrategy:'race',maxTime:dep+24*3600000};
 const path=[{...start,time:dep,total:0}];
 for(const [h,m] of [[90,60],[155,60],[25,60],[90,800]]){
  const cmd={mode:mode==='twa'?'TWA':'HDG',h,signed:mode==='twa'?-h:undefined},p=path.at(-1),z=integrateCommand(p,cmd,m,wind,boat,land,goal,true);
  assert(z?.samples?.length,boat.name);
  for(const [i,x] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1;path.push({...x,mode:cmd.mode,hdg:h,signed:cmd.signed,actualHdg:x.hdg,leg:0,total:p.total+x.nm,finished:done,gateCrossed:done,buoy:false});}
  if(z.finish)break;
 }
 assert(path.at(-1).finished);
 return [{path,partial:false,completedLegs:1,remaining:0,iso:[]},o];
}
for(const [key,def] of Object.entries(all))test('actual class polar and verified faster gate: '+def.name,{skip:!wasm},async()=>{
 const [base,o]=create(def,'auto');assert(referenceAvailable(o.boat));
 base.commandAudit=await verifyFinal(base,o);assert(base.commandAudit.checked, JSON.stringify(base.commandAudit));
 const start=performance.now();assert(universalTailAnchors(base.path,0).length);
 const r=await challengeUniversalGateTail(base,o);
 const a=await verifyFinal(r,o);assert(a.checked,JSON.stringify(a));assert(r.path.at(-1).time<base.path.at(-1).time,JSON.stringify(r.universalGateTail));assert(r.universalGateTail.trials.length<=2);assert(r.path.slice(1).every(p=>['HDG','TWA'].includes(p.mode)));
 console.log(def.name, 'saved s', Math.round((base.path.at(-1).time-r.path.at(-1).time)/1000),'elapsed ms',Math.round(performance.now()-start));
});
test('locked steering, strict ETA, and determinism',{skip:!wasm},async()=>{
 const [base,o]=create(boats.class40,'twa');base.commandAudit=await verifyFinal(base,o);assert(base.commandAudit.checked,JSON.stringify(base.commandAudit));
 const r=await challengeUniversalGateTail(base,o);const s=await challengeUniversalGateTail(base,o);assert.deepEqual(r,s);assert(r.path.slice(1).every(p=>p.mode==='TWA'));assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);
});
test('every production selector uses shared final stage; Whale remains isolated',async()=>{
 const app=await fs.readFile(new URL('app-71832.js',import.meta.url),'utf8'),files=[...new Set(app.match(/router-worker-[\w-]+71832[\w-]*\.js/g))];assert.equal(files.length,10,files.join(','));
 for(const f of files){const s=await fs.readFile(new URL(f,import.meta.url),'utf8');assert(s.includes("from './final-tactics-71832.js'"));assert(s.includes('improveVerifiedPlan'));assert(s.includes('finalizeExecutablePlan'));}
 assert(app.includes('router-worker-galapagos-whale-71831.js'));assert(app.includes('router-worker-71831.js'));assert(app.includes('finalizeWhaleFallback'));
 assert((await fs.readFile(new URL('index.html',import.meta.url),'utf8')).includes('race-71832.html'));
 assert((await fs.readFile(new URL('race-71832.html',import.meta.url),'utf8')).includes('app-71832.js'));
});

test('reject invalid, unchanged and canceled candidates; heading mode stays HDG',{skip:!wasm},async()=>{
 const [base,o]=create(boats.vor65,'heading');base.commandAudit=await verifyFinal(base,o);assert(base.commandAudit.checked);
 const r=await challengeUniversalGateTail(base,o);assert(r.path.slice(1).every(p=>p.mode==='HDG'));assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<base.path.at(-1).time);
 const invalid=await challengeUniversalGateTail(base,o,{searchUniversalTail:async opts=>({path:[{...opts.start,time:opts.departure,total:0},{...opts.targets[0].a,time:opts.departure+60000,total:1,leg:0,hdg:90,mode:'HDG',finished:true}],partial:false})});
 assert.equal(invalid.path,base.path);assert.equal(invalid.universalGateTail.status,'retained');
 const canceled=await challengeUniversalGateTail(base,{...o,cancel:()=>true});assert.equal(canceled,base);
 const adaptive=await challengeUniversalGateTail(base,{...o,routeStrategy:'adaptive'});assert.equal(adaptive,base);
});

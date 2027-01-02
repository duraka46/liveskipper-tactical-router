import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {simplifyModeHolds,modeSwitches} from './mode-holds-71841.js';
import {reconcileShared} from './shared-best-71841.js';
import {stableHistoryRecord} from './stable-history-71761.js';
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
async function fixture(boat){
 boat={...boat,sail:'auto',simulationSpeed:1};
 const departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 const start={lat:0,lon:0},x=4*speed(18,90,boat)/60,goal={type:'gate',a:{lat:-.8,lon:x},b:{lat:.8,lon:x},role:'finish'};
 const o={start,departure,targets:[goal],boat,wind,land,avoid:true,step:5,steeringMode:'auto',routeStrategy:'race',maxTime:departure+24*3600000};
 const path=[{...start,time:departure,total:0}];
 for(const [mode,mins] of [['HDG',60],['TWA',15],['HDG',30],['TWA',15],['HDG',600]]){
  const c={mode,h:90,signed:mode==='TWA'?-90:undefined},p=path.at(-1),z=integrateCommand(p,c,mins,wind,boat,land,goal,true);
  assert(z?.samples?.length,boat.name);
  for(const [i,n] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1;path.push({...n,mode,hdg:90,signed:c.signed,actualHdg:n.hdg,leg:0,total:p.total+n.nm,finished:done,gateCrossed:done,buoy:false});}
  if(z.finish)break;
 }
 const r={path,partial:false,completedLegs:1,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];
}
for(const def of Object.values({...boats,...newReferenceBoats}))if(def.name!=='Xmas Whale')test('mode coherence '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def);assert(referenceAvailable(o.boat));
 const r=await simplifyModeHolds(base,o),again=await simplifyModeHolds(base,o);
 assert((await verifyFinal(r,o)).checked);
 assert(r.path.at(-1).time<=base.path.at(-1).time);
 assert(modeSwitches(r.path)<modeSwitches(base.path),JSON.stringify(r.modeHolds));
 assert.deepEqual(r.path,again.path);
});
test('existing verified schedule survives invalid new result and explicit modes unchanged',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65),record=stableHistoryRecord(base,o.targets,o.boat);
 const raw={...base,commandAudit:{checked:false},path:base.path.map((x,i)=>i?{...x,hdg:x.hdg+.2}:x)};
 const r=await reconcileShared(raw,o,[record]);assert(r.commandAudit.checked);assert((await verifyFinal(r,o)).checked);assert(r.sharedBest.recoveredUnverified);
 assert.equal(await simplifyModeHolds(base,{...o,steeringMode:'heading'}),base);
 assert.equal(await simplifyModeHolds(base,{...o,steeringMode:'twa'}),base);
 assert.equal(await simplifyModeHolds(base,{...o,cancel:()=>true}),base);
 assert.equal(await simplifyModeHolds(base,{...o,boat:{...o.boat,name:'Xmas Whale'}}),base);
 assert.equal(await simplifyModeHolds(raw,o),raw);
});
test('production selectors preserve Whale and use shared optimizer',async()=>{
 const app=await readFile(new URL('app-71841.js',import.meta.url),'utf8'),files=[...new Set(app.match(/router-worker-[\w-]+71841[\w-]*\.js/g))];
 assert.equal(files.length,10,files.join(','));
 for(const f of files){const s=await readFile(new URL(f,import.meta.url),'utf8');assert(s.includes("from './final-tactics-71841.js'"));}
 assert(app.includes('router-worker-galapagos-whale-71840.js'));assert(app.includes('router-worker-71831.js'));assert(app.includes('simplifyModeHolds'));
});

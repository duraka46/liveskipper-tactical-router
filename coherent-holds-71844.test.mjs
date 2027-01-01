import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {simplifyCoherentHolds,coherentSwitches,coherentWindows} from './coherent-holds-71844.js';
import {compareSchedule,readShared,writeShared,sharedKey,reconcileShared} from './shared-best-71844.js';
import {stableHistoryRecord} from './stable-history-71761.js';
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
async function fixture(boat){
 boat={...boat,sail:'auto',simulationSpeed:1};const departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 let h=90,vmg=-Infinity;for(let i=10;i<170;i++){const v=speed(18,i,boat)*Math.sin(i*Math.PI/180);if(v>vmg){h=i;vmg=v;}}
 const start={lat:0,lon:0},x=vmg*4/60,goal={type:'gate',a:{lat:-6,lon:x},b:{lat:6,lon:x},role:'finish'};
 const o={start,departure,targets:[goal],boat,wind,land,avoid:true,step:5,steeringMode:'auto',routeStrategy:'race',maxTime:departure+24*3600000};
 const path=[{...start,time:departure,total:0}];
 const angles=[h-4,h+4,h-3,h+2,h-2,h];
 for(const [i,mins] of [30,30,30,30,30,600].entries()){
  const a=angles[i],p=path.at(-1),mode=i%2?'HDG':'TWA',c={mode,h:a,signed:mode==='TWA'?-a:undefined},z=integrateCommand(p,c,mins,wind,boat,land,goal,true);
  assert(z?.samples?.length,boat.name);
  for(const [j,n] of z.samples.entries()){const done=z.finish&&j===z.samples.length-1;path.push({...n,mode,hdg:a,signed:c.signed,actualHdg:n.hdg,leg:0,total:p.total+n.nm,finished:done,gateCrossed:done,buoy:false});}
  if(z.finish)break;
 }
 const r={path,partial:false,completedLegs:1,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];
}
for(const def of Object.values({...boats,...newReferenceBoats}))if(def.name!=='Xmas Whale')test('coherent verified steering '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def);assert(referenceAvailable(o.boat));
 const r=await simplifyCoherentHolds(base,o),again=await simplifyCoherentHolds(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);
 assert(coherentSwitches(r)<coherentSwitches(base),JSON.stringify(r.coherentHolds));assert(displayedGroups(r.path).length<=displayedGroups(base.path).length);
 assert.deepEqual(r.path,again.path);
});
test('locked, disabled, adaptive without history, Whale, failed and canceled remain intact',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65),invalid={...base,commandAudit:{checked:false}};
 for(const opts of [{...o,steeringMode:'twa'},{...o,steeringMode:'heading'},{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,boat:{...o.boat,name:'Xmas Whale'}},{...o,routeStrategy:'adaptive'},{...o,avoid:true,land:null}])assert.equal(await simplifyCoherentHolds(base,opts),base);
 assert.equal(await simplifyCoherentHolds(invalid,o),invalid);
 const blocked=await simplifyCoherentHolds(base,{...o,land:{segment:()=>true}});assert.equal(blocked.path,base.path);assert.equal(blocked.coherentHolds.status,'retained');
 const rejected=await simplifyCoherentHolds(base,{...o,routeStrategy:'endurance'},{scenarios:[{id:'prev',wind:()=>null},{id:'now',wind:o.wind}]});assert.equal(rejected,base);
 const {groups,windows}=coherentWindows(base);assert(windows.length);assert(windows.every(x=>groups.slice(x.i,x.j+1).every(g=>g.leg===groups[x.i].leg&&!g.final)));
});
test('strict ETA first; exact tie prefers fewer mode changes, then orders; identical archive stays intact',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65),r=await simplifyCoherentHolds(base,o);
 assert(compareSchedule(r,base)<0);
 const exact=(a,t)=>({...a,path:a.path.map((x,i)=>i===a.path.length-1?{...x,time:t}:x)}),T=base.path.at(-1).time;
 assert(compareSchedule(exact(r,T),base)<0);
 assert(compareSchedule(exact(r,T+0.001),base)>0);
 assert(compareSchedule(exact(base,T-0.001),r)>0||r.path.at(-1).time>=T-0.001);
 const archive=stableHistoryRecord(base,o.targets,o.boat);assert(archive);
 const same=await reconcileShared(base,o,[archive]);assert.equal(same,base);
 const bestRecord=stableHistoryRecord(r,o.targets,o.boat),restored=await reconcileShared(base,o,[bestRecord]);
 assert((await verifyFinal(restored,o)).checked);assert(restored.path.at(-1).time<=base.path.at(-1).time);assert(coherentSwitches(restored)<=coherentSwitches(base));
 const data=new Map(),storage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const k=sharedKey(o,{run_id:'fixture',steps:[]},{});assert(writeShared(storage,k,base,o));assert(writeShared(storage,k,r,o));assert.equal(readShared(storage,k).path.at(-1).time,r.path.at(-1).time);assert(!writeShared(storage,k,base,o));assert(!writeShared(storage,k,r,o));
});
test('all 10 non-Whale worker entrypoints use coherent stage; Whale untouched',async()=>{
 const app=await readFile(new URL('app-71844.js',import.meta.url),'utf8'),files=[...new Set(app.match(/router-worker-[\w-]+71844[\w-]*\.js/g))];assert.equal(files.length,10,files.join(','));
 for(const f of files){const s=await readFile(new URL(f,import.meta.url),'utf8');assert(/from '\.\/final-tactics-71844(?:-regional)?\.js'/.test(s));}
 assert(app.includes('router-worker-galapagos-whale-71840.js'));assert(app.includes('router-worker-71831.js'));assert(app.includes('simplifyCoherentHolds'));assert(app.includes("'coherentHolds'"));
});

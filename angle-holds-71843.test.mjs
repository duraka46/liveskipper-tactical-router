import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {simplifyAngleHolds,angleWindows} from './angle-holds-71843.js';
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
async function fixture(boat,mode='HDG'){
 boat={...boat,sail:'auto',simulationSpeed:1};
 const departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 // Select the best eastbound VMG in the middle of the signed tack, then
 // deliberately steer several degrees either side. Gate is wide enough
 // to avoid imposing a fictitious fixed crossing point.
 let h=90,vmg=-Infinity;for(let i=10;i<170;i++){const v=speed(18,i,boat)*Math.sin(i*Math.PI/180);if(v>vmg){h=i;vmg=v;}}
 const start={lat:0,lon:0},x=vmg*4/60,goal={type:'gate',a:{lat:-6,lon:x},b:{lat:6,lon:x},role:'finish'};
 const o={start,departure,targets:[goal],boat,wind,land,avoid:true,step:5,steeringMode:mode==='TWA'?'twa':'heading',routeStrategy:'race',maxTime:departure+24*3600000};
 const path=[{...start,time:departure,total:0}];
 const angles=[h-3,h+3,h-2,h];
 for(const [i,mins] of [30,30,30,600].entries()){
  const a=angles[i],p=path.at(-1),c={mode,h:a,signed:mode==='TWA'?-a:undefined},z=integrateCommand(p,c,mins,wind,boat,land,goal,true);
  assert(z?.samples?.length,boat.name);
  for(const [j,n] of z.samples.entries()){const done=z.finish&&j===z.samples.length-1;path.push({...n,mode,hdg:a,signed:c.signed,actualHdg:n.hdg,leg:0,total:p.total+n.nm,finished:done,gateCrossed:done,buoy:false});}
  if(z.finish)break;
 }
 const r={path,partial:false,completedLegs:1,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];
}
for(const def of Object.values({...boats,...newReferenceBoats}))if(def.name!=='Xmas Whale')test('same-mode whole degree simplification '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def);assert(referenceAvailable(o.boat));
 const r=await simplifyAngleHolds(base,o),again=await simplifyAngleHolds(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);
 assert(displayedGroups(r.path).length<displayedGroups(base.path).length,JSON.stringify(r.angleHolds));
 assert(r.path.slice(1).every(p=>p.mode==='HDG'));assert.deepEqual(r.path,again.path);
});
test('locked TWA remains locked, no sign change or cross-gate merge',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65,'TWA'),r=await simplifyAngleHolds(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);assert(displayedGroups(r.path).length<displayedGroups(base.path).length);
 assert(r.path.slice(1).every(p=>p.mode==='TWA'&&p.signed<0));
 const p=(leg,mode,h,signed,final=false)=>({leg,mode,h,signed,mins:30,final});
 assert.equal(angleWindows([p(0,'HDG',90),p(1,'HDG',91)]).length,0);
 assert.equal(angleWindows([p(0,'TWA',90,-179),p(0,'TWA',90,179)]).length,0);
 assert.equal(angleWindows([p(0,'HDG',90,undefined,true),p(0,'HDG',91)]).length,0);
 assert.equal(angleWindows([p(0,'HDG',90),p(0,'HDG',110)]).length,0);
 assert.equal(angleWindows([p(0,'HDG',90),p(0,'TWA',91,-91)]).length,0);
 assert.equal(angleWindows([p(0,'HDG',359),p(0,'HDG',1)])[0].spread,2);
});
test('invalid, cancelled, disabled, adaptive without history, Whale and blocked paths retain incumbent',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65),invalid={...base,commandAudit:{checked:false}};
 for(const opts of [{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,boat:{...o.boat,name:'Xmas Whale'}},{...o,routeStrategy:'adaptive'},{...o,avoid:true,land:null}])assert.equal(await simplifyAngleHolds(base,opts),base);
 assert.equal(await simplifyAngleHolds(invalid,o),invalid);
 const blocked=await simplifyAngleHolds(base,{...o,land:{segment:()=>true}});assert.equal(blocked.path,base.path);assert.equal(blocked.angleHolds.status,'retained');
 const zero=await simplifyAngleHolds(base,o,{maxAngleTrials:0});assert.equal(zero.path,base.path);assert.equal(zero.angleHolds.tested,0);
 const again=await simplifyAngleHolds(base,o,{scenarios:[{id:'prev',wind:()=>null},{id:'now',wind:o.wind}]});assert(again.path.at(-1).time<=base.path.at(-1).time);
});
test('all 10 non-Whale worker selectors have the new final stage; old Whale selectors remain intact',async()=>{
 const app=await readFile(new URL('app-71843.js',import.meta.url),'utf8'),files=[...new Set(app.match(/router-worker-[\w-]+71843[\w-]*\.js/g))];assert.equal(files.length,10,files.join(','));
 for(const f of files){const s=await readFile(new URL(f,import.meta.url),'utf8');assert(/from '\.\/final-tactics-71843(?:-regional)?\.js'/.test(s));}
 assert(app.includes('router-worker-galapagos-whale-71840.js'));assert(app.includes('router-worker-71831.js'));assert(app.includes('simplifyAngleHolds'));assert(app.includes("'angleHolds','modeHolds'"));
});

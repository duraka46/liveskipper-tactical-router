import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed,distance} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {mixedWindows,refineMixedHolds,mixedEligible,safeMixedHolds} from './mixed-holds-71852.js';
import {microGateMargins} from './micro-tactics-71849.js';
const wasm=process.env.REFERENCE_WASM;if(wasm)await loadReference(await readFile(wasm));
async function fixture(def){
 const boat={...def,sail:'auto',simulationSpeed:1};
 const departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 let h=90,vmg=-Infinity;for(let i=10;i<170;i++){const v=speed(18,i,boat)*Math.sin(i*Math.PI/180);if(v>vmg){h=i;vmg=v;}}
 const start={lat:0,lon:0},x=vmg*4/60,goal={type:'gate',a:{lat:-6,lon:x},b:{lat:6,lon:x},role:'finish'};
 const o={start,departure,targets:[goal],boat,wind,land,avoid:true,step:5,steeringMode:'auto',routeStrategy:'race',maxTime:departure+24*3600000};
 const path=[{...start,time:departure,total:0}];
 for(const [a,mins,mode] of [[h-3,30,'HDG'],[h+3,30,'HDG'],[h,600,'TWA']]){
  const p=path.at(-1),c={mode,h:a,signed:mode==='TWA'?-a:undefined},z=integrateCommand(p,c,mins,wind,boat,land,goal,true);assert(z?.samples?.length);
  for(const [j,n] of z.samples.entries()){const done=z.finish&&j===z.samples.length-1;path.push({...n,mode,hdg:a,signed:c.signed,actualHdg:n.hdg,leg:0,total:p.total+n.nm,finished:done,gateCrossed:done,buoy:false});}if(z.finish)break;
 }
 const r={path,partial:false,completedLegs:1,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];
}
for(const def of Object.values({...boats,...newReferenceBoats}))if(def.name!=='Xmas Whale')test('whole-course mixed hold '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def);assert(referenceAvailable(o.boat));assert(mixedEligible(base,o));
 const r=await refineMixedHolds(base,o),again=await refineMixedHolds(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);
 assert(displayedGroups(r.path).length<displayedGroups(base.path).length,JSON.stringify(r.mixedHolds));
 assert.deepEqual(r.path,again.path);assert.equal(r.mixedHolds.status,'adopted');
 const g=o.targets[0],z=r.path.at(-1);assert(Math.min(distance(z,g.a),distance(z,g.b))+1e-8>=microGateMargins(base,o)[0]);
 assert.equal(await refineMixedHolds(r,o),r);
});
test('guard rails: explicit steering, Whale, cancellation, prior forecast and blocked path',{skip:!wasm},async()=>{
 const [base,o]=await fixture(boats.vor65);
 for(const opts of [{...o,boat:{...o.boat,name:'Xmas Whale'}},{...o,steeringMode:'twa'},{...o,steeringMode:'heading'},{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,routeStrategy:'adaptive'},{...o,land:null}])assert.equal(await refineMixedHolds(base,opts),base);
 assert.equal(await refineMixedHolds(base,{...o,routeStrategy:'endurance'},{scenarios:[{wind:()=>null},{wind:o.wind}]}),base);
 const blocked=await safeMixedHolds(base,{...o,land:{segment:()=>true}});assert.equal(blocked.path,base.path);assert.equal(blocked.mixedHolds.status,'retained');
 const zero=await refineMixedHolds(base,o,{maxLocalTrials:0});assert.equal(zero.path,base.path);assert.equal(zero.mixedHolds.localTrials,0);
 const p=(leg,mode,h,signed,final=false)=>({leg,mode,h,signed,mins:30,final});
 assert.equal(mixedWindows([p(0,'HDG',160),p(0,'HDG',164),p(0,'TWA',0,-110,true)]).length,1);
 assert.equal(mixedWindows([p(0,'HDG',160),p(0,'HDG',164,true),p(1,'TWA',0,-110,true)]).length,0);
 assert.equal(mixedWindows([p(0,'TWA',0,-179),p(0,'TWA',0,179),p(0,'HDG',180)]).length,0);
});

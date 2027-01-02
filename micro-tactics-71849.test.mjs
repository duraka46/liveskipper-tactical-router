import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,xmasWhale,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {refineMicroTactics, microEligible, microAlreadyChecked,microGateMargins} from './micro-tactics-71849.js';
import {distance} from './core-71750.js';
const wasm=process.env.REFERENCE_WASM;
if(wasm)await loadReference(await readFile(wasm));
async function fixture(def,mode='auto',multi=false){
 const boat={...def,sail:'auto',simulationSpeed:1},departure=Date.UTC(2027,0,1,11),wind=()=>({tws:18,twd:0}),land={segment:()=>false};
 let h=90,vmg=-Infinity;for(let i=10;i<170;i++){const v=speed(18,i,boat)*Math.sin(i*Math.PI/180);if(v>vmg){h=i;vmg=v;}}
 const start={lat:0,lon:0},x=vmg*4/60,goal={type:'gate',a:{lat:-6,lon:x},b:{lat:6,lon:x},role:multi?'via':'finish'},targets=[goal,...(multi?[{type:'gate',a:{lat:-6,lon:2*x},b:{lat:6,lon:2*x},role:'finish'}]:[])];
 const o={start,departure,targets,boat,wind,land,avoid:true,step:5,steeringMode:mode,routeStrategy:'race',maxTime:departure+24*3600000};
 const path=[{...start,time:departure,total:0}];let total=0;
 for(let leg=0;leg<targets.length;leg++){
  const angles=[h-6,h+5,h-3,h+4,h-2,h];
  for(const [i,mins] of [30,30,30,30,30,600].entries()){
   const a=angles[i],p=path.at(-1),m=mode==='twa'?'TWA':mode==='heading'?'HDG':i%2?'HDG':'TWA',c={mode:m,h:a,signed:m==='TWA'?-a:undefined},z=integrateCommand(p,c,mins,wind,boat,land,targets[leg],true);
   assert(z?.samples?.length,boat.name);
   for(const [j,n] of z.samples.entries()){const done=z.finish&&j===z.samples.length-1;path.push({...n,mode:m,hdg:a,signed:c.signed,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:false});}
   total+=z.nm;if(z.finish)break;
  }
 }
 const r={path,partial:false,completedLegs:targets.length,remaining:0};r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];
}

for(const def of Object.values({...boats,...newReferenceBoats,xmasWhale}))test('exact polar / micro tactics '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def,def.name==='Xmas Whale'?'twa':'auto');assert(referenceAvailable(o.boat));
 const r=await refineMicroTactics(base,o),again=await refineMicroTactics(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);assert.deepEqual(r.path,again.path);
 assert(r.microTactics?.tests>0);assert(r.microTactics.tests<=520);
 assert(displayedGroups(r.path).length<=displayedGroups(base.path).length);
 assert(r.microTactics.savedMs>0,JSON.stringify(r.microTactics));
 assert(microAlreadyChecked(r));assert.equal(await refineMicroTactics(r,o),r);
 if(def.name==='Xmas Whale')assert(r.path.slice(1).every(p=>p.mode==='TWA'));
 console.log(def.name,Math.round(r.microTactics.savedMs),'ms saved;',r.microTactics.elapsedMs,'ms runtime');
});
test('explicit modes, multi-gate, blocked coast, cancellation, disabled & protected Whale gate',{skip:!wasm},async()=>{
 for(const mode of ['heading','twa']){
  const [base,o]=await fixture(boats.vor65,mode,true),r=await refineMicroTactics(base,o);
  assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);assert(r.path.slice(1).every(p=>p.mode===(mode==='heading'?'HDG':'TWA')));
  const marks=r.path.filter(p=>p.finished);assert.equal(marks.length,2);
  assert(marks.every((p,i)=>Math.min(distance(p,o.targets[i].a),distance(p,o.targets[i].b))>=microGateMargins(base,o)[i]-1e-8));
 }
 const [base,o]=await fixture(boats.vor65);
 for(const q of [{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,avoid:true,land:null},{...o,targets:[{...o.targets[0],type:'point'}]},{...o,routeStrategy:'adaptive'}])assert.equal(await refineMicroTactics(base,q),base);
 assert.equal(await refineMicroTactics({...base,commandAudit:{checked:false}},o).then(x=>x.path),base.path);
 const blocked=await refineMicroTactics(base,{...o,land:{segment:()=>true}});assert.equal(blocked.path,base.path);
 let stopped=false;const canceled=await refineMicroTactics(base,{...o,cancel:()=>stopped},{progress:()=>{stopped=true;}});assert.equal(canceled,base);
 const prev={id:'prev',wind:()=>null},now={id:'now',wind:o.wind};assert.equal(await refineMicroTactics(base,{...o,routeStrategy:'endurance'},{scenarios:[prev,now]}),base);
 const same=await refineMicroTactics(base,{...o,routeStrategy:'adaptive'},{scenarios:[{id:'prev',wind:o.wind},now]});assert((await verifyFinal(same,o)).checked);assert(same.path.at(-1).time<=base.path.at(-1).time);
 const [w,wo]=await fixture(xmasWhale,'twa');assert.equal(await refineMicroTactics(w,{...wo,whaleFollow:{}}),w);
 assert.equal(await refineMicroTactics(w,{...wo,targets:[{type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15}}]}),w);
});
test('all 15 production workers and final pipelines use the micro refinement; protected branches stay isolated',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),old=await get('app-71848.js'),app=await get('app-71849.js');
 const names=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(names(app),names(old).map(n=>n.replace(/718(?:48|47|31)/,'71849')).sort());
 assert.equal(names(app).length,15);
 for(const f of names(app)){
  const s=await get(f);assert(s.includes("from './micro-tactics-71849.js'"));assert(s.includes("m.type==='micro-tactics'"));
  assert(s.includes("type:'micro-tactics-result'"));
  if(f.startsWith('router-worker-71849')||f.includes('-whale-'))assert(/from '\.\/whale-pure-twa-71849(?:-regional)?\.js'/.test(s));else assert(/from '\.\/final-tactics-71849(?:-regional)?\.js'/.test(s));
 }
 for(const s of ['','-regional']){
  const f=await get('final-tactics-71849'+s+'.js');assert(f.includes("from './final-tactics-71848"+s+".js'"));assert(f.includes('safeMicroTactics(await previousFinalize'));assert(f.includes('safeMicroTactics(await previousImprove'));
  const w=await get('whale-pure-twa-71849'+s+'.js');assert(w.includes('c.branchOnly?base:safeMicroTactics'));
 }
 assert(app.includes("microVersion:71849"));assert(app.includes("type:'micro-tactics'"));assert(app.includes("'microTactics'"));
 assert((await get('race-71849.html')).includes('app-71849.js'));assert((await get('index-71849.html')).includes('race-71849.html'));
});

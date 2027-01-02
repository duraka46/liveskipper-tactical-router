import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed} from './core-71750.js';
import {newReferenceBoats,referenceAvailable} from './reference-classes-71798.js';
import {loadReference} from './reference-714.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {challengeOpeningTactics,openingEligible} from './opening-tactics-71848.js';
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
for(const def of Object.values({...boats,...newReferenceBoats}))if(def.name!=='Xmas Whale')test('opening challenger / exact polar '+def.name,{skip:!wasm},async()=>{
 const [base,o]=await fixture(def);assert(referenceAvailable(o.boat));
 const r=await challengeOpeningTactics(base,o),again=await challengeOpeningTactics(base,o);
 assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);assert.deepEqual(r.path,again.path);
 assert(r.openingTactics?.localTrials>0);assert(r.openingTactics.localTrials<=12000);assert(r.openingTactics.replays<=400);
 assert(displayedGroups(r.path).length<=displayedGroups(base.path).length+2);
 assert(r.openingTactics.savedMs>0,JSON.stringify(r.openingTactics));
 console.log(def.name,Math.round(r.openingTactics.savedMs),'ms saved;',r.openingTactics.elapsedMs,'ms runtime');
});
test('explicit modes, multi-gate, blocked coast, cancellation, disabled & Whale guard',{skip:!wasm},async()=>{
 for(const mode of ['heading','twa']){
  const [base,o]=await fixture(boats.vor65,mode,true),r=await challengeOpeningTactics(base,o);
  assert((await verifyFinal(r,o)).checked);assert(r.path.at(-1).time<=base.path.at(-1).time);assert(r.path.slice(1).every(p=>p.mode===(mode==='heading'?'HDG':'TWA')));
  assert.equal(r.path.filter(p=>p.finished).length,2);
 }
 const [base,o]=await fixture(boats.vor65);
 for(const q of [{...o,boat:{...o.boat,name:'Xmas Whale'}},{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,avoid:true,land:null},{...o,targets:[{...o.targets[0],type:'point'}]},{...o,routeStrategy:'adaptive'}])assert.equal(await challengeOpeningTactics(base,q),base);
 assert.equal(await challengeOpeningTactics({...base,commandAudit:{checked:false}},o).then(x=>x.path),base.path);
 const blocked=await challengeOpeningTactics(base,{...o,land:{segment:()=>true}});assert.equal(blocked.path,base.path);
 let stopped=false;const canceled=await challengeOpeningTactics(base,{...o,cancel:()=>stopped},{progress:()=>{stopped=true;}});assert.equal(canceled,base);
 const prev={id:'prev',wind:()=>null},now={id:'now',wind:o.wind};assert.equal(await challengeOpeningTactics(base,{...o,routeStrategy:'endurance'},{scenarios:[prev,now]}),base);
 const same=await challengeOpeningTactics(base,{...o,routeStrategy:'adaptive'},{scenarios:[{id:'prev',wind:o.wind},now]});assert((await verifyFinal(same,o)).checked);assert(same.path.at(-1).time<=base.path.at(-1).time);
});
test('all ten non-Whale worker entries and main-thread fallback wired, dedicated Whale URLs unchanged',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71847.js'),b=await get('app-71848.js');
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('71844','71848')).sort());
 const newWorkers=workers(b).filter(x=>x.includes('71848'));assert.equal(newWorkers.length,10);
 for(const f of newWorkers){const s=await get(f);assert(/from '\.\/final-tactics-71848(?:-regional)?\.js'/.test(s));assert(s.includes("m.type==='opening-tactics'"));assert(s.includes("type:'opening-tactics-result'"));}
 assert(b.includes("from './opening-tactics-71848.js'"));assert(b.includes("'openingTactics'"));assert(b.includes("type:'opening-tactics'"));assert(b.includes("islandCorridorVersion:71847"));
 const html=await get('race-71848.html'),index=await get('index-71848.html');assert(html.includes('app-71848.js'));assert(index.includes('race-71848.html'));
});

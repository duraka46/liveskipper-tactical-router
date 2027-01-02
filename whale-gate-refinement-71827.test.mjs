import test from 'node:test';
import assert from 'node:assert/strict';
import {firstGateClockSeed,practicalGatePlan,repeatGateRefinement} from './whale-gate-refinement-71827.js';
import {readFile} from 'node:fs/promises';
const M=60000,g={type:'gate',a:{lat:0,lon:1},b:{lat:1,lon:1}};
const path=[{lat:.5,lon:0,time:0,total:0},
 {lat:.5,lon:.5,time:10*M,total:30,mode:'TWA',signed:-110,leg:0},
 {lat:.5,lon:1,time:20*M,total:60,mode:'TWA',signed:-35,leg:0,finished:true},
 {lat:.5,lon:2,time:40*M,total:120,mode:'TWA',signed:35,leg:1,finished:true}];
const options={targets:[g],departure:5*M,start:{lat:.5,lon:.25}};
test('clock reanchor clips full-course first gate without resetting switch times',()=>{
 const original=JSON.stringify(path),r=firstGateClockSeed({path},options);
 assert(r);assert.equal(r.path.length,3);assert.equal(r.path[0].time,5*M);assert.equal(r.path[1].time,10*M);assert.equal(r.path[2].time,20*M);
 assert.equal(r.completedLegs,1);assert.equal(r.path.at(-1).leg,0);assert(r.path.at(-1).finished);
 assert.equal(JSON.stringify(path),original);
 // Never reuse another gate, different far-off boat position or past gate.
 assert.equal(firstGateClockSeed({path},{...options,targets:[{...g,a:{lat:0,lon:2},b:{lat:1,lon:2}}]}),null);
 assert.equal(firstGateClockSeed({path},{...options,start:{lat:4,lon:3}}),null);
 assert.equal(firstGateClockSeed({path},{...options,departure:21*M}),null);
 assert.equal(firstGateClockSeed({path:path.map(p=>p.mode?{...p,mode:'HDG'}:p)},options),null);
});
test('new deep gate moves use executable whole degree TWA and no tiny intermediate holds',()=>{
 assert(practicalGatePlan([{s:-110,m:2},{s:-35,m:.1}]));
 assert(!practicalGatePlan([{s:-110,m:.1},{s:-35,m:2}]));
 assert(!practicalGatePlan([{s:35.5,m:20}]));
 assert(!practicalGatePlan([{s:200,m:20}]));
});
test('repeat refinement is bounded, deterministic and recenters only after an improvement',async()=>{
 const run=async()=>{let calls=[];const a=await repeatGateRefinement((i,budget)=>{calls.push([i,budget]);return {tested:budget,accepted:i===1?10:1};});return {a,calls};};
 const a=await run(),b=await run();assert.deepEqual(a,b);assert.deepEqual(a.calls,[[1,2800],[2,2800]]);
 const stop=await repeatGateRefinement(()=>({tested:20,accepted:0}));assert.equal(stop.length,1);
 await assert.rejects(repeatGateRefinement(()=>({accepted:1}),{cancel:()=>true}),/zaustavljen/);
});
test('all four Whale workers and background alert use the new solver; other workers unchanged',async()=>{
 const select=async name=>{const code=await readFile(new URL(name,import.meta.url),'utf8'),line=code.split('\n').find(x=>x.startsWith('const workerFile='));return new Function('jakartaRelevant','svalbardRelevant','norwayRelevant','isNewReferenceClass',line+'return workerFile;')((p)=>p.region==='jakarta',(p)=>p.region==='svalbard',(p)=>p.region==='norway',b=>b.newReference);};
 const a=await select('app-71826.js'),b=await select('app-71827.js');
 for(const region of ['global','norway','svalbard','jakarta']){
  for(const boat of [{name:'MOD70'},{name:'Class40',referenceOnly:true},{name:'SolOceans',referenceOnly:true,newReference:true}]){const opts={start:{region},targets:[],boat};assert.equal(a(opts),b(opts));}
  const opts={start:{region},targets:[],boat:{name:'Xmas Whale',referenceOnly:true}};assert(b(opts).includes('71827'));assert((await readFile(new URL(b(opts),import.meta.url),'utf8')).includes("from './whale-pure-twa-71827.js'"));
 }
 assert((await readFile(new URL('route-alert-71827.js',import.meta.url),'utf8')).includes("from './whale-pure-twa-71827.js'"));
});

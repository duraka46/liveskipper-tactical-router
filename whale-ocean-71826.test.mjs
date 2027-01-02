import test from 'node:test';
import assert from 'node:assert/strict';
import {whaleHorizon,oceanLeg,oceanProfile,tryDirectGate,exactArchivedRoute,challengeArchivedOcean} from './whale-ocean-71826.js';
import {readFile} from 'node:fs/promises';
const H=3600000,whale={name:'Xmas Whale',referenceOnly:true};
test('only Whale seven-day horizon gets bounded time to finish, never beyond GFS',()=>{
 const t=1000;
 for(const h of [24,48,72,384])assert.equal(whaleHorizon(t,t+400*H,h,whale),t+h*H);
 assert.equal(whaleHorizon(t,t+400*H,168,whale),t+204*H);
 assert.equal(whaleHorizon(t,t+180*H,168,whale),t+180*H);
 assert.equal(whaleHorizon(t,t+400*H,168,{name:'MOD70'}),t+168*H);
 assert.equal(whaleHorizon(t,t+400*H,0,whale),t+400*H);
});
test('wide search confined to long gate legs; bounded distinct search profiles',()=>{
 const origin={lat:0,lon:0},gate=(lat,lon)=>({type:'gate',a:{lat,lon},b:{lat:lat+.1,lon:lon+.1}});
 assert(!oceanLeg(origin,gate(1,1)));assert(oceanLeg(origin,gate(-40,10)));assert(!oceanLeg(origin,{lat:-40,lon:10}));
 const a=oceanProfile(-12),b=oceanProfile(0);assert.notEqual(a.rotate,b.rotate);assert.equal(a.cap,300);assert.equal(a.width,14);
});
test('direct gate removal is locked TWA, deterministic, bounded, and does not mutate prior route',async()=>{
 const p=[{s:-110,m:80},{s:-35,m:90},{s:35,m:40},{s:-35,m:50},{s:34,m:10}];
 const before=JSON.stringify(p);
 const run=async()=>{const trials=[];const r=await tryDirectGate({plan:p,yieldWork:async()=>{},offer:q=>{assert.equal(q.length,p.length-1);assert(q.every(c=>Number.isInteger(c.s)&&c.m>0));assert([-36,-35,-34].includes(q.at(-1).s));trials.push(JSON.stringify(q));return trials.length===1;}});return {r,trials};};
 const a=await run(),b=await run();assert.deepEqual(a,b);assert(a.r.tested>0&&a.r.tested<=1050);assert.equal(a.r.accepted,1);assert.equal(JSON.stringify(p),before);assert.equal(new Set(a.trials).size,a.trials.length);
 assert.equal((await tryDirectGate({plan:p.slice(0,-1),offer:()=>{throw Error('must not run');}})).tested,0);
 await assert.rejects(tryDirectGate({plan:p,offer:()=>false,cancel:()=>true}),/zaustavljen/);
});
test('invalid/archive mismatched origin fails closed',async()=>{
 const o={start:{lat:0,lon:0},departure:0,maxTime:10*H,targets:[]};
 const a=await exactArchivedRoute([{path:[{lat:3,lon:4,time:0},{mode:'TWA',signed:35,time:H}]}],o);assert.equal(a,null);
 assert.equal(await challengeArchivedOcean(null,o,()=>{throw Error('not called');}),null);
});
test('all four worker routes and monitor use the new solver; non-Whale worker selection unchanged',async()=>{
 const selector=async file=>{const code=await readFile(new URL(file,import.meta.url),'utf8'),line=code.split('\n').find(x=>x.startsWith('const workerFile='));return new Function('jakartaRelevant','svalbardRelevant','norwayRelevant','isNewReferenceClass',line+'return workerFile;')((p)=>p.region==='jakarta',(p)=>p.region==='svalbard',(p)=>p.region==='norway',b=>b.newReference);};
 const a=await selector('app-71825.js'),b=await selector('app-71826.js');
 for(const region of ['global','norway','svalbard','jakarta']){
  for(const boat of [{name:'SolOceans',referenceOnly:true,newReference:true},{name:'Class40',referenceOnly:true},{name:'MOD70',referenceOnly:true}]){const o={start:{region},targets:[],boat};assert.equal(a(o),b(o));}
  const o={start:{region},targets:[],boat:whale};assert(b(o).includes('71826'));assert((await readFile(new URL(b(o),import.meta.url),'utf8')).includes("from './whale-pure-twa-71826.js'"));
 }
 assert((await readFile(new URL('route-alert-71826.js',import.meta.url),'utf8')).includes("from './whale-pure-twa-71826.js'"));
});

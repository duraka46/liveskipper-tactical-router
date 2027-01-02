import assert from 'node:assert/strict';
import {test} from 'node:test';
import {optimizeWhaleManeuvers,whaleManeuverBudget} from './whale-maneuver-schedule-71825.js';
import {pureWhale,onlyTwa,solvePureWhaleRoute} from './whale-pure-twa-71825.js';
import {evaluateOpportunity} from './route-alert-71825.js';
const seed=()=>[120,50,50,100,100].map((m,i)=>({mode:'TWA',s:[-110,-35,-109,-110,35][i],m}));
const copy=p=>p.map(x=>({...x})),instant=()=>Promise.resolve();
async function optimizeFixture(){
 const original=seed();let best=copy(original),score=0,records=[];
 const expected=copy(original);expected[0].m+=15;expected[3].m-=15;
 const report=await optimizeWhaleManeuvers({
  getPlan:()=>best,hours:7,yieldWork:instant,
  offer:async p=>{
   records.push(JSON.stringify(p));
   assert(p.every(x=>x.mode==='TWA'&&Number.isInteger(x.s)&&Math.abs(x.s)<=180&&x.m>0&&Number.isFinite(x.m)));
   // Neither individual time move nor any neighboring transfer helps.
   // Only the distant coupled switch improves this synthetic objective.
   const candidate=p.every((x,i)=>x.s===expected[i]?.s&&x.m===expected[i]?.m)&&p.length===expected.length?1:0;
   if(candidate<=score)return false;
   best=copy(p);score=candidate;return true;
  }
 });
 assert.deepEqual(original,seed());assert.deepEqual(best,expected);
 assert.equal(report.accepted,1);assert(report.nonAdjacent>0);assert(report.opening>0);assert(report.tested<=report.budget);
 assert.equal(new Set(records).size,records.length);
 return {best,report,records};
}
test('coordinated nonadjacent first and later maneuvers are found, deterministic and pure',async()=>{
 const a=await optimizeFixture(),b=await optimizeFixture();assert.deepEqual(a,b);
});
test('bounded work on long many-command ocean legs; no incumbent mutation',async()=>{
 const plan=Array.from({length:45},(_,i)=>({mode:'TWA',s:i%2?35:110,m:200+i}));
 const before=JSON.stringify(plan);let tested=0;
 const r=await optimizeWhaleManeuvers({getPlan:()=>plan,hours:168,yieldWork:instant,offer:p=>{tested++;assert(p.every(x=>x.mode==='TWA'&&x.m>0));return false;}});
 assert.equal(r.tested,tested);assert(r.tested<=whaleManeuverBudget(168));assert.equal(r.accepted,0);assert.equal(before,JSON.stringify(plan));
 assert(whaleManeuverBudget(168)<whaleManeuverBudget(30));
});
test('cancellation and one-command route',async()=>{
 let tested=0;
 await assert.rejects(optimizeWhaleManeuvers({getPlan:seed,hours:30,cancel:()=>tested>=10,yieldWork:instant,offer:()=>{tested++;return false;}}),/zaustavljen/);
 const r=await optimizeWhaleManeuvers({getPlan:()=>seed().slice(0,1),hours:5,offer:()=>{throw Error('not needed');}});
 assert.equal(r.tested,0);
});
test('same class policy and strict background route eligibility',async()=>{
 const boat={name:'Xmas Whale',referenceOnly:true},options={boat,steeringMode:'heading',whaleNextGate:true,targets:[{type:'gate',a:{lat:0,lon:0},b:{lat:1,lon:1}}]};
 const route={path:[{lat:0,lon:1,time:0},{mode:'TWA',signed:35,hdg:80,lat:.1,lon:1,time:60000}],partial:false,completedLegs:1,commandAudit:{checked:true}};
 assert(pureWhale(options));assert(onlyTwa(route));assert(!pureWhale({boat:{name:'SolOceans',referenceOnly:true}}));
 await assert.rejects(solvePureWhaleRoute({boat:{name:'Class40'}}));
 let calls=[];
 const r=await evaluateOpportunity(async m=>{calls.push(m.type);if(m.type==='setup')return {};if(m.type==='monitor-replay')return {ok:true};if(m.type==='whale-pure')return route;if(m.type==='monitor-compare')return {ok:true,deltaMs:1000};throw Error(m.type);},{reference:{},options});
 assert(r.ok);assert(onlyTwa(r.candidate));assert.deepEqual(calls,['setup','monitor-replay','whale-pure','monitor-compare']);
 const rejected=await evaluateOpportunity(async m=>{if(m.type==='setup')return {};if(m.type==='monitor-replay')return {ok:true};if(m.type==='whale-pure')return {...route,path:[route.path[0],{...route.path[1],mode:'HDG'}]};throw Error(m.type);},{reference:{},options});
 assert(!rejected.ok);
});
test('worker selection changes only Whale in every region',async()=>{
 const {readFile}=await import('node:fs/promises');
 const selector=async file=>{
  const code=await readFile(new URL(file,import.meta.url),'utf8'),line=code.split('\n').find(x=>x.startsWith('const workerFile='));
  assert(line);
  return new Function('jakartaRelevant','svalbardRelevant','norwayRelevant','isNewReferenceClass',line+'return workerFile;')((p)=>p.region==='jakarta',(p)=>p.region==='svalbard',(p)=>p.region==='norway',b=>b.newReference);
 };
 const a=await selector('app-71824.js'),b=await selector('app-71825.js');
 for(const region of ['global','norway','svalbard','jakarta']){
  for(const boat of [{name:'SolOceans',referenceOnly:true,newReference:true},{name:'Class40',referenceOnly:true},{name:'MOD70',referenceOnly:true}]){
   const o={start:{region},targets:[],boat};assert.equal(a(o),b(o));
  }
  const opts={start:{region},targets:[],boat:{name:'Xmas Whale',referenceOnly:true}};
  assert.notEqual(a(opts),b(opts));assert(b(opts).includes('71825'));
  const worker=await readFile(new URL(b(opts),import.meta.url),'utf8');assert(worker.includes("from './whale-pure-twa-71825.js'"));
 }
});

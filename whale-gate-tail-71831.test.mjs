import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {whaleTailAnchors,refineWhaleGateTail} from './whale-gate-tail-71831.js';
const H=3600000;
const goal={type:'gate',a:{lat:0,lon:0},b:{lat:0,lon:2}},o={targets:[goal],maxTime:100*H};
const path=[{lat:3,lon:1,time:0,total:0},...Array.from({length:30},(_,i)=>({lat:3-(i+1)/10,lon:1,time:(i+1)*H,total:i+1,signed:i%2?-110:-35,mode:'TWA',leg:0,finished:i===29,gateCrossed:i===29}))];
const seed={path,partial:false,completedLegs:1,commandAudit:{checked:true}};
test('bounded deterministic anchors are real switch instants, not interpolated',()=>{
 const a=whaleTailAnchors(path);assert.deepEqual(a.map(x=>x.window),[15,12,6]);assert.deepEqual(a.map(x=>x.index),[15,18,24]);
 assert.deepEqual(a,whaleTailAnchors(path));assert.deepEqual(whaleTailAnchors(path.slice(0,4)),[]);
 assert.deepEqual(whaleTailAnchors(path.map(x=>({...x,time:x.time*2}))),[]);
});
test('faster verified suffix retains original prefix; slower, unsafe, and unaudited routes never replace it',async()=>{
 const call=[];const a=await refineWhaleGateTail(seed,o,{search:async(p,g,q,l,prof)=>{
  call.push([p.time,q.maxTime,prof.id]);
  const last={...p,lat:0,lon:1,time:(prof.id.endsWith('-15')?28:prof.id.endsWith('-12')?29:27)*H,mode:'TWA',signed:-35,finished:true,gateCrossed:true};
  return {path:[p,last],reached:true,tested:1};
 },verify:async r=>({checked:r.path.at(-1).time!==27*H})});
 assert.equal(a.route.path.at(-1).time,28*H);assert(a.route.commandAudit.checked);assert.deepEqual(a.route.path.slice(0,16),path.slice(0,16));
 assert.deepEqual(a.report.trials.map(t=>t.status),['verified','not-faster','audit-rejected']);assert.equal(a.report.searches,3);assert.equal(a.report.savedMs,2*H);assert.equal(seed.path.at(-1).time,30*H);assert.equal(call[1][1],28*H);
});
test('wrong gate margin, partial, missing audit and cancellation are handled',async()=>{
 let count=0;const b=await refineWhaleGateTail(seed,o,{search:async p=>{count++;return {reached:true,path:[p,{...p,lat:0,lon:0,time:26*H,mode:'TWA',signed:-35,finished:true}]};},verify:async()=>{throw Error('must not audit near buoy');}});
 assert.equal(b.route,seed);assert.equal(count,3);assert(b.report.trials.every(t=>t.status==='margin'));
 const c=await refineWhaleGateTail({...seed,commandAudit:null},o,{search:async()=>{throw Error('must not search');}});assert.equal(c.report.searches,0);
 await assert.rejects(refineWhaleGateTail(seed,{...o,cancel:()=>true},{search:async()=>null}),/zaustavljen/);
});
test('all five Whale workers point to current solver and no other boat worker changed; cache is versioned',async()=>{
 const select=async name=>{const code=await readFile(new URL(name,import.meta.url),'utf8'),line=code.split('\n').find(x=>x.startsWith('const workerFile='));return new Function('galapagosRelevant','jakartaRelevant','svalbardRelevant','norwayRelevant','isNewReferenceClass',line+'return workerFile;')((p)=>p.region==='galapagos',(p)=>p.region==='jakarta',(p)=>p.region==='svalbard',(p)=>p.region==='norway',b=>b.newReference);};
 const a=await select('app-71830.js'),b=await select('app-71831.js');
 for(const region of ['global','galapagos','norway','svalbard','jakarta']){
  for(const boat of [{name:'MOD70'},{name:'Class40',referenceOnly:true},{name:'SolOceans',referenceOnly:true,newReference:true}]){const opts={start:{region},targets:[],boat};assert.equal(a(opts),b(opts));}
  const opts={start:{region},targets:[],boat:{name:'Xmas Whale',referenceOnly:true}};assert(b(opts).includes('71831'));assert((await readFile(new URL(b(opts),import.meta.url),'utf8')).includes("from './whale-pure-twa-71831.js'"));
 }
 assert((await readFile(new URL('app-71831.js',import.meta.url),'utf8')).includes('gateTailVersion:71831'));
 assert((await readFile(new URL('index.html',import.meta.url),'utf8')).includes('race-71831.html'));
 assert((await readFile(new URL('race-71831.html',import.meta.url),'utf8')).includes('app-71831.js'));
 assert((await readFile(new URL('router-worker-galapagos-whale-71831.js',import.meta.url),'utf8')).includes('loadGalapagosContextLand(fetch,next.options,false)'));
 assert((await readFile(new URL('route-alert-71831.js',import.meta.url),'utf8')).includes("from './whale-pure-twa-71831.js'"));
});
test('one rejected seam gets exactly one retry and original accumulated mileage survives replay',async()=>{
 const p=path.map(x=>({...x,total:x.total+100}));p.splice(16,0,{...p[15],time:15.25*H,signed:-180});
 const initial={...seed,path:p};let calls=0;
 const r=await refineWhaleGateTail(initial,{...o,boat:{},wind:()=>({})},{search:async(p,g,q,l,prof)=>{
  calls++;return {reached:true,path:[p,{...p,lat:0,lon:1,time:(prof.id.endsWith('-retry')?27:28)*H,signed:35,mode:'TWA',finished:true,gateCrossed:true}]};
 },replay:async candidate=>candidate.path.at(-1).time===28*H?null:{...candidate,path:candidate.path.map(p=>({...p,total:p.total-100}))},
 verify:async candidate=>({checked:candidate.path.at(-1).time===27*H})});
 assert.equal(r.report.searches,4);assert.equal(calls,4);assert.equal(r.report.trials[1].retry,true);assert.equal(r.route.path[0].total,100);assert.equal(r.route.path.at(-1).time,27*H);
 // Force one audited replay to demonstrate its origin/cumulative mileage.
 const a=await refineWhaleGateTail(initial,{...o,boat:{},wind:()=>({})},{search:async p=>({reached:true,path:[p,{...p,lat:0,lon:1,time:28*H,signed:35,mode:'TWA',finished:true,gateCrossed:true}]}),
 replay:async candidate=>({...candidate,path:candidate.path.map((x,i)=>({...x,total:x.total-100,...(i===candidate.path.length-1?{time:28*H-1000}: {})}))}),
 verify:async candidate=>({checked:candidate.path.at(-1).time===28*H-1000&&candidate.path[0].total===100})});
 assert(a.report.trials[0].replayed);assert.equal(a.route.path[0],initial.path[0]);assert(a.route.path.at(-1).total>=100);
});

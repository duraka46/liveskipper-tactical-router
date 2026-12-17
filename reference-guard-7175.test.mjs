import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadReference,referenceSpeed} from './reference-714.js';
import {referenceAvailable,requireReference,canCalculate} from './reference-guard-7175.js';
import * as C from './core-7165.js';
import * as A from './core-716.js';
import * as B from './core-7161.js';
import {bestSailForPoint} from './sail-advice-7163.js';
import {allSailPolars} from './sail-polars-70.js';
const ref=process.argv[2];if(!ref)throw Error('Provide user-owned local reference input');
const bytes=readFileSync(ref),b=C.boats.class40;
const state={forecast:{},referenceState:'ready',referenceBytes:bytes,boat:b};
assert.equal(referenceAvailable(b),false);assert.equal(canCalculate(state),false);assert.throws(()=>requireReference(b));
await assert.rejects(loadReference(new Uint8Array([0,1,2])));
await loadReference(bytes);
assert.ok(canCalculate(state));for(const p of [{forecast:null},{loading:true},{routing:true},{referenceState:'loading'},{referenceState:'error'},{referenceBytes:null},{boat:{name:'unknown',sails:[]}},{boat:{...b,sail:'unknown'}}])assert.equal(canCalculate({...state,...p}),false);
let samples=0,autoSamples=0;
for(const [key,boat] of Object.entries(C.boats))for(const w of [2,4,8,12,16,20,25,30,35,40,50])for(let a=10;a<=180;a+=5){
 const auto={...boat,sail:'auto'};
 let best=0;
 for(const sail of ['auto',...boat.sails]){
  const fixed={...boat,sail,polar:allSailPolars[key][sail]||boat.polar};assert.ok(requireReference(fixed));
  const exact=referenceSpeed(w,a,fixed);
  for(const core of [A,B,C])assert.equal(core.speed(w,a,fixed),exact);
  if(sail!=='auto')best=Math.max(best,exact);
  samples++;
 }
 assert.equal(referenceSpeed(w,a,auto),best);
 assert.equal(bestSailForPoint({tws:w,twa:a},boat,allSailPolars[key])?.v??0,best);autoSamples++;
}
console.log({classes:Object.keys(C.boats).length,samples,autoSamples,coreChecks:samples*3,result:'PASS: model guard, exact shared reference, global equals best fixed sail'});
const {createReferenceQueue}=await import('./reference-guard-7175.js');
let status='initial',release,started;
const start=new Promise(r=>started=r),block=new Promise(r=>release=r);
const q=createReferenceQueue(()=>status='loading');
const i=q.begin(),first=q.enqueue(i,async current=>{started();await block;if(current())status='old-ready'});
await start;
const j=q.begin(),second=q.enqueue(j,async current=>{assert.ok(current());status='new-ready'});
assert.equal(status,'loading');assert.equal(q.isCurrent(i),false);release();await Promise.all([first,second]);assert.equal(status,'new-ready');
const k=q.begin(),l=q.begin();await q.enqueue(k,()=>{assert.fail('stale queued restore ran')});await q.enqueue(l,()=>{status='error'});assert.equal(status,'error');
const m=q.begin();await assert.rejects(q.enqueue(m,()=>{throw Error('failure')}));const n=q.begin();await q.enqueue(n,()=>{status='ready'});assert.equal(status,'ready');
console.log('PASS concurrent restore/import ordering, stale result exclusion and recovery after failure');

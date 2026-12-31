import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shouldProbeGalapagosEast,probeGalapagosEast} from './whale-galapagos-corridor-71834.js';
const H=3600000, origin={lat:.46,lon:-91.50,time:0,total:0},goal={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1},o={boat:{name:'Xmas Whale',referenceOnly:true},avoid:true,land:{galapagos:true},maxTime:48*H,targets:[goal]};
const path=(n,calm=false)=>[origin,...Array.from({length:n},(_,i)=>({lat:origin.lat-.04*(i+1),lon:origin.lon+.03*(i+1),time:(i+1)*H,total:i+1,signed:i%2?-110:-35,mode:'TWA',leg:0,finished:i===n-1,tws:calm?.5:4}))];
const bad={path:path(38),partial:false},good={path:path(20),partial:false};
test('scoped, bounded probe triggered by fragmented routes, calm or reverse opening; skips normal route',()=>{
 assert(shouldProbeGalapagosEast(origin,goal,o,bad));assert(shouldProbeGalapagosEast(origin,goal,o,null));assert(!shouldProbeGalapagosEast(origin,goal,o,good));assert(shouldProbeGalapagosEast(origin,goal,o,{path:path(20,true)}));
 assert(shouldProbeGalapagosEast(origin,goal,o,{...good,path:[origin,{...origin,lon:origin.lon-.01,time:600000,mode:'TWA',signed:150},...good.path.slice(1)]}));
 for(const a of [{...o,boat:{name:'Class40',referenceOnly:true}},{...o,avoid:false},{...o,land:{galapagos:false}}])assert(!shouldProbeGalapagosEast(origin,goal,a,bad));
 assert(!shouldProbeGalapagosEast({lat:-.9,lon:-90.4},goal,o,bad));assert(!shouldProbeGalapagosEast(origin,{...goal,a:{lat:1,lon:0}},o,bad));
});
function fakeSearch(calls,invalid=false){return async(p,g,q,leg,prof)=>{calls.push({p,g,q,leg,prof});const pass=calls.length===1,pt=pass?{lat:0,lon:-90.22}:{lat:-1.66,lon:-90.165};return {reached:true,path:[p,{...pt,time:p.time+(pass?5:15)*H,mode:invalid?'HDG':'TWA',signed:pass?-35:-110,leg:0,finished:true,gateCrossed:true}]};};}
test('internal checkpoint never leaves the candidate; only signed command durations are offered to existing audit',async()=>{
 const calls=[],offers=[];const r=await probeGalapagosEast(origin,goal,o,{incumbent:bad,search:fakeSearch(calls),offer:async(pl,id,deadline)=>{offers.push({pl,id,deadline});return 20*H;}});
 assert.equal(r.status,'adopted');assert.equal(r.searches,2);assert.equal(r.selectedEta,20*H);assert.equal(r.savedMs,18*H);assert.equal(calls[0].g.a.lon,-90.22);assert.equal(calls[1].g,goal);assert.equal(calls[1].p.finished,false);assert.equal(calls[1].p.gateCrossed,false);assert.deepEqual(offers[0].pl,[{s:-35,m:300},{s:-110,m:900}]);assert.equal(offers.length,1);
});
test('failed physical offer, non-TWA, slower route or cancellation cannot replace incumbent',async()=>{
 for(const ret of [null,39*H,38*H,NaN]){const calls=[];const a=await probeGalapagosEast(origin,goal,o,{incumbent:bad,search:fakeSearch(calls),offer:async()=>ret});assert.equal(a.selectedEta,38*H);assert.equal(a.status,'retained');}
 let offers=0;const b=await probeGalapagosEast(origin,goal,o,{incumbent:bad,search:fakeSearch([],true),offer:async()=>{offers++;return 1;}});assert.equal(b.searches,1);assert.equal(offers,0);
 const c=await probeGalapagosEast(origin,goal,o,{incumbent:bad,cancel:()=>true,search:()=>{throw Error('must not search');}});assert.equal(c.searches,0);
 const d=await probeGalapagosEast(origin,goal,o,{incumbent:good,search:()=>{throw Error('normal route must not search');}});assert.equal(d.status,'skipped');
 const e=await probeGalapagosEast(origin,goal,o,{incumbent:bad,search:async()=>{throw Error('optional branch failed');},offer:async()=>{throw Error('must not offer');}});assert.equal(e.selectedEta,38*H);assert.equal(e.trials[0].status,'unavailable');
});
test('new release only changes the Galapagos Whale worker and invalidates affected route cache',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71833.js'),b=await get('app-71834.js');
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71831.js','router-worker-galapagos-whale-71834.js')).sort());
 assert(b.includes('islandCorridorVersion:71834'));assert((await get('router-worker-galapagos-whale-71834.js')).includes('whale-pure-twa-71834.js'));assert((await get('whale-pure-twa-71834.js')).includes('await probeGalapagosEast'));assert((await get('race-71834.html')).includes('app-71834.js'));assert((await get('index.html')).includes('race-71834.html'));
});

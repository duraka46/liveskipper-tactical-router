import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {longHoldScope,crossesRemovedGate,challengeLongOpeningHold} from './whale-long-hold-71840.js';
import {oceanMorningSeed} from './whale-ocean-seed-71840.js';
const start={lat:-1.49604,lon:-90.257421};
const f={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15},role:'finish'};
const gate={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const o={start,targets:[f],avoid:true,land:{galapagos:true},boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto'},departure:1798783495000,forecastRunKey:'2027010100@2027-01-01T05:15:24Z#32',wind:()=>{throw Error('must not calculate');}};
test('scope is only the remaining Antarctic finish leg near Galapagos; gate mode and other classes are untouched',async()=>{
 assert(longHoldScope(o));const base={path:[{...start,time:o.departure},{time:o.departure+2000}],partial:false};
 for(const x of [{...o,boat:{name:'MOD70'}},{...o,targets:[gate,f]},{...o,targets:[gate]},{...o,avoid:false},{...o,start:{lat:-30,lon:-94}}]){
  assert(!longHoldScope(x));assert.equal(await challengeLongOpeningHold(base,x),base);
 }
});
test('when starting immediately north of the removed gate, challenger must physically cross it correctly',()=>{
 const path=[{...start,time:o.departure},{lat:-1.90,lon:-90.29,time:o.departure+2*3600000}];
 assert(crossesRemovedGate(path,o));
 assert(!crossesRemovedGate([{...start,time:o.departure},{lat:-1.90,lon:-91.0,time:o.departure+2*3600000}],o));
 const south={...o,start:{lat:-2,lon:-90.3}};
 assert(crossesRemovedGate([{...south.start,time:o.departure}],south));
});
test('current-forecast clock expires on weather, sail or time change',()=>{
 const seed=oceanMorningSeed(o);assert(seed);assert.equal(seed.plan[0].s,-110);assert(seed.plan[0].end-o.departure>11*3600000);
 assert.equal(oceanMorningSeed({...o,forecastRunKey:'new'}),null);
 assert.equal(oceanMorningSeed({...o,boat:{...o.boat,sail:'sail1'}}),null);
 assert.equal(oceanMorningSeed({...o,departure:o.departure+7*3600000}),null);
});
test('new worker and version/cache only; other class workers remain unchanged',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71839.js'),b=await get('app-71840.js'),wa=await get('router-worker-galapagos-whale-71839.js'),wb=await get('router-worker-galapagos-whale-71840.js');
 assert.equal(wb,wa.replace('whale-pure-twa-71839.js','whale-pure-twa-71840.js'));
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71839.js','router-worker-galapagos-whale-71840.js')).sort());
 assert(b.includes('islandCorridorVersion:71840'));assert((await get('race-71840.html')).includes('app-71840.js'));
});

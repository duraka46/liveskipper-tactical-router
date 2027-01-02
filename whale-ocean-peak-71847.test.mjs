import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {peakOceanScope,livePeakSeeds,challengeOceanPeak180} from './whale-ocean-peak-71847.js';
import {peakSeeds} from './whale-ocean-peak-seed-71847.js';
const goal={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15},role:'finish'};
const o={start:{lat:-2.154152,lon:-90.543653},departure:peakSeeds.start.time,targets:[goal],boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto'},avoid:true,land:{galapagos:true},forecastRunKey:peakSeeds.forecast,wind:()=>{throw Error('must not calculate');}};
test('peak challenge isolated to post-Galapagos whale auto-polar scope',async()=>{
 assert(peakOceanScope(o));
 const r={partial:false,path:[{...o.start,time:o.departure},{time:o.departure+1,finished:true}],commandAudit:{checked:true}};
 for(const x of [{...o,boat:{...o.boat,name:'VOR65'}},{...o,start:{lat:-1.6,lon:-90.3}},{...o,targets:[goal,goal]},{...o,avoid:false},{...o,boat:{...o.boat,sail:'Xmas Tree'}},{...o,tacticalOptimizer:false}]){
  assert(!peakOceanScope(x));assert.equal(await challengeOceanPeak180(r,x),r);
 }
 assert.equal(await challengeOceanPeak180(r,{...o,cancel:()=>true}),r);
});
test('both current forecast plans have a 180 hold; seeds expire on forecast and configuration',()=>{
 const plans=livePeakSeeds(o);assert.equal(plans.length,2);assert.equal(Math.abs(plans[0][2].s),180);assert.equal(Math.abs(plans[1][1].s),180);
 for(const x of [{...o,forecastRunKey:'new'},{...o,boat:{...o.boat,speedFactor:1.02}},{...o,boat:{...o.boat,simulationSpeed:2}},{...o,start:{...o.start,lon:o.start.lon+2}},{...o,departure:o.departure-1},{...o,departure:o.departure+13*3600000},{...o,land:{}}])assert.equal(livePeakSeeds(x).length,0);
});
test('app and dedicated worker only changed; all other class worker URLs are identical',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71846.js'),b=await get('app-71847.js'),wa=await get('router-worker-galapagos-whale-71846.js'),wb=await get('router-worker-galapagos-whale-71847.js');
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71846.js','router-worker-galapagos-whale-71847.js')).sort());
 assert.equal(wb,wa.replace('whale-pure-twa-71846.js','whale-pure-twa-71847.js'));assert(b.includes('islandCorridorVersion:71847'));
 assert((await get('race-71847.html')).includes('app-71847.js'));assert((await get('index-71847.html')).includes('race-71847.html'));
});

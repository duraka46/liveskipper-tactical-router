import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {simpleOceanScope,liveOceanSeed,simplifyOceanTwa} from './whale-ocean-simple-71846.js';
import {oceanSimpleSeed} from './whale-ocean-simple-seed-71846.js';
const goal={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15},role:'finish'};
const o={start:{lat:-2.154152,lon:-90.543653},departure:oceanSimpleSeed.start.time,targets:[goal],boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto'},avoid:true,land:{galapagos:true},forecastRunKey:oceanSimpleSeed.forecast,wind:()=>{throw Error('must not calculate');}};
test('scope limited to verified open-water race after Galapagos; other boats and gate approach untouched',async()=>{
 assert(simpleOceanScope(o));
 const r={partial:false,path:[{...o.start,time:o.departure},{time:o.departure+1,finished:true}],commandAudit:{checked:true}};
 for(const x of [{...o,boat:{...o.boat,name:'VOR65'}},{...o,start:{lat:-1.6,lon:-90.3}},{...o,targets:[goal,goal]},{...o,avoid:false},{...o,boat:{...o.boat,sail:'Xmas Tree'}},{...o,tacticalOptimizer:false}]){
  assert(!simpleOceanScope(x));assert.equal(await simplifyOceanTwa(r,x),r);
 }
 assert.equal(await simplifyOceanTwa(r,{...o,cancel:()=>true}),r);
 assert.equal(await simplifyOceanTwa({...r,partial:true},o).then(x=>x.partial),true);
});
test('forecast seed only exact physics and live fix; expired or unrelated starts rejected',()=>{
 assert(liveOceanSeed(o));assert.equal(liveOceanSeed(o)[1].s,-174);assert.equal(liveOceanSeed(o)[2].s,175);
 for(const x of [{...o,forecastRunKey:'new'},{...o,boat:{...o.boat,speedFactor:1.02}},{...o,boat:{...o.boat,simulationSpeed:2}},{...o,start:{...o.start,lon:o.start.lon+2}},{...o,departure:o.departure-1},{...o,departure:o.departure+13*3600000},{...o,land:{}}])assert.equal(liveOceanSeed(x),null);
});
test('app and dedicated worker only changed; all other class worker URLs are identical',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71844.js'),b=await get('app-71846.js'),wa=await get('router-worker-galapagos-whale-71840.js'),wb=await get('router-worker-galapagos-whale-71846.js');
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71840.js','router-worker-galapagos-whale-71846.js')).sort());
 assert.equal(wb,wa.replace('whale-pure-twa-71840.js','whale-pure-twa-71846.js'));assert(b.includes('islandCorridorVersion:71846'));
 assert((await get('race-71846.html')).includes('app-71846.js'));assert((await get('index-71846.html')).includes('race-71846.html'));
});

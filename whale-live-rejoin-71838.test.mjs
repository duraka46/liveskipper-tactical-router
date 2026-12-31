import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rejoinActive,recoverWhaleCourse} from './whale-live-rejoin-71838.js';
import {releaseCourseSeed} from './whale-course-seed-71838.js';
import {gatePriorityBudgetMs} from './whale-joint-gate-71837.js';
const g={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const f={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15}};
const o={boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto'},targets:[g,f],avoid:true,land:{galapagos:true},forecastRunKey:'2026123112@2026-12-31T17:15:19Z#32',departure:1798743174000,start:{lat:.199153,lon:-91.016053},wind:()=>null,maxTime:1799400000000};
const base={path:[{...o.start,time:o.departure},{time:1799382798288}],partial:false};
test('only exact full-course Whale has recovery; gate-only keeps existing 90-second cap',async()=>{
 assert(rejoinActive(o));assert.equal(gatePriorityBudgetMs,90000);
 for(const q of [{...o,boat:{name:'VOR65'}},{...o,targets:[g]},{...o,avoid:false},{...o,targets:[{...g,approachSide:-1},f]}]){
  assert(!rejoinActive(q));assert.equal(await recoverWhaleCourse(base,q),base);
 }
});
test('forecast seed expires and cannot bypass physical verification',async()=>{
 assert(releaseCourseSeed(o));assert.equal(releaseCourseSeed({...o,forecastRunKey:'new'}),null);
 assert.equal(releaseCourseSeed({...o,departure:o.departure+4*3600000}),null);
 assert.equal(await recoverWhaleCourse(base,o),base);
 assert.equal(await recoverWhaleCourse(base,{...o,forecastRunKey:'new'}),base);
});
test('version wiring changes only the Galapagos Whale worker and its cache',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71837.js'),b=await get('app-71838.js'),wa=await get('router-worker-galapagos-whale-71837.js'),wb=await get('router-worker-galapagos-whale-71838.js');
 assert.equal(wb,wa.replace('whale-pure-twa-71837.js','whale-pure-twa-71838.js'));
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71837.js','router-worker-galapagos-whale-71838.js')).sort());
 assert((await get('index.html')).includes('race-71838.html'));assert((await get('race-71838.html')).includes('app-71838.js'));
 assert(b.includes('islandCorridorVersion:71838'));
});

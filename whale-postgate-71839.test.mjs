import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {simplifyWhalePostGate} from './whale-postgate-71839.js';
import {morningCourseSeed} from './whale-course-seed-71839.js';
import {gatePriorityBudgetMs} from './whale-joint-gate-71837.js';
const g={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const f={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15}};
const o={boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto'},targets:[g,f],avoid:true,land:{galapagos:true},forecastRunKey:'2027010100@2027-01-01T05:15:24Z#32',departure:1798782355000,start:{lat:-1.448961,lon:-90.260542},wind:()=>{throw Error('must not calculate');}};
const p={path:[{...o.start,time:o.departure},{time:o.departure+1000,lat:-1.45,lon:-90.26}],partial:false};
test('only full directed southern Galapagos Whale, not other classes or gate-only mode',async()=>{
 for(const a of [{...o,boat:{name:'MOD70'}},{...o,targets:[g]},{...o,avoid:false},{...o,targets:[{...g,approachSide:-1},f]}]){
  assert.equal(await simplifyWhalePostGate(p,a),p);
 }
 assert.equal(await simplifyWhalePostGate({...p,partial:true},o).then(x=>x.partial),true);
 assert.equal(gatePriorityBudgetMs,90000);
});
test('current seed has both physical gate anchors and expires with forecast or sail change',()=>{
 const s=morningCourseSeed(o);assert(s);
 assert.equal(s.path.filter(p=>p.finished).length,2);
 assert(s.path.slice(1).every(p=>Number.isInteger(p.signed)&&p.mode==='TWA'));
 assert.equal(morningCourseSeed({...o,forecastRunKey:'new'}),null);
 assert.equal(morningCourseSeed({...o,boat:{...o.boat,sail:'sail1'}}),null);
 assert.equal(morningCourseSeed({...o,departure:o.departure+4*3600000}),null);
});
test('only Galapagos Whale worker is updated, app version/cache are separate',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71838.js'),b=await get('app-71839.js'),wa=await get('router-worker-galapagos-whale-71838.js'),wb=await get('router-worker-galapagos-whale-71839.js');
 assert.equal(wb,wa.replace('whale-pure-twa-71838.js','whale-pure-twa-71839.js'));
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71838.js','router-worker-galapagos-whale-71839.js')).sort());
 assert(b.includes('islandCorridorVersion:71839'));assert((await get('race-71839.html')).includes('app-71839.js'));
});

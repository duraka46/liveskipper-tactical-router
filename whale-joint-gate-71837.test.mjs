import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {jointGateScope,refineWhaleJointGate,whaleGateContinuation,gatePriorityBudgetMs,gatePriorityMinLocalMs} from './whale-joint-gate-71837.js';
const g={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const finish={type:'gate',role:'finish',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15}};
const o={boat:{name:'Xmas Whale',referenceOnly:true},targets:[g,finish],land:{},avoid:true,wind:()=>{throw Error('must not calculate');}};
test('joint scope exact directed Galapagos Whale and strict time budget',async()=>{
 assert(jointGateScope(o));assert.equal(gatePriorityBudgetMs,90000);assert.equal(gatePriorityMinLocalMs,600000);
 const r={path:[{lat:0,lon:-90,time:0},{lat:-1.75,lon:-90.3,time:1000,leg:0,finished:true}],partial:false};
 for(const x of [{...o,boat:{name:'MOD70',referenceOnly:true}},{...o,targets:[g]},{...o,targets:[{...g,approachSide:-1},finish]},{...o,avoid:false}]){
  assert(!jointGateScope(x));const a=await refineWhaleJointGate(r,x);assert.equal(a.route,r);
 }
 assert.equal(await whaleGateContinuation(r,{...o,targets:[g],whaleNextGate:true}),null);
 assert.equal((await refineWhaleJointGate({...r,partial:true},o)).report.status,'unchanged');
});
test('only Galapagos Whale worker and gate-specific labels/version are changed',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71836.js'),b=await get('app-71837.js'),wa=await get('router-worker-galapagos-whale-71836.js'),wb=await get('router-worker-galapagos-whale-71837.js');
 assert.equal(wb,wa.replace('whale-pure-twa-71836.js','whale-pure-twa-71837.js'));
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71836.js','router-worker-galapagos-whale-71837.js')).sort());
 assert((await get('index.html')).includes('race-71837.html'));assert((await get('race-71837.html')).includes('app-71837.js'));
 assert(b.includes('islandCorridorVersion:71837'));assert(b.includes('gl.fastestGateEta'));assert(b.includes('gl.selectedGateEta'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {refineWhaleGateExit} from './whale-gate-exit-71836.js';
const g={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const finish={type:'gate',a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15}};
const o={boat:{name:'Xmas Whale',referenceOnly:true},targets:[g,finish],land:{},wind:()=>{throw Error('must not calculate');}};
const p=[{lat:-1,lon:-90.3,time:0},{lat:-1.75,lon:-90.3,time:1000,leg:0,finished:true}];
const route={path:p,partial:false};
test('only fragmented complete southern Galapagos Whale exit eligible; gate-only, other classes and partial routes unchanged',async()=>{
 for(const [r,x] of [[route,{...o,boat:{name:'MOD70',referenceOnly:true}}],[route,{...o,targets:[g]}],[{...route,partial:true},o],[route,{...o,targets:[{...g,a:{lat:10,lon:20}},finish]}],[route,{...o,land:null}],[route,o]]){
  const v=await refineWhaleGateExit(r,x);assert.equal(v.route,r);assert.equal(v.report.tested,0);
 }
});
test('only Galapagos Whale worker changes; baseline solver and all other workers remain the same',async()=>{
 const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71835.js'),b=await get('app-71836.js'),wa=await get('router-worker-galapagos-whale-71835.js'),wb=await get('router-worker-galapagos-whale-71836.js');
 assert.equal(wb,wa.replace('whale-pure-twa-71835.js','whale-pure-twa-71836.js'));
 const norm=s=>s.replaceAll('whale-pure-twa-71836.js','whale-pure-twa-71835.js').replaceAll('router-worker-galapagos-whale-71836.js','router-worker-galapagos-whale-71835.js').replaceAll('islandCorridorVersion:71836','islandCorridorVersion:71835').replaceAll('7.18.36','7.18.35');
 assert.equal(norm(b),a);
 assert((await get('whale-pure-twa-71836.js')).includes("from './whale-pure-twa-71835.js'"));
 assert((await get('index.html')).includes('race-71836.html'));
});

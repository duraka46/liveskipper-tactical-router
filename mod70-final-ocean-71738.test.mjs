import fs from 'node:fs';import assert from 'node:assert/strict';
import {boats} from './core-71714.js';import {loadReference} from './reference-714.js';
import {oceanWindow,challengeFinalOcean,oceanPolicy} from './mod70-final-ocean-71738.js';
await loadReference(fs.readFileSync(process.argv[2]));
const H=3600000,departure=Date.UTC(2026,11,19),boat={...boats.mod70,sail:'auto'},start={lat:0,lon:0},g1={type:'gate',a:{lat:-2,lon:-.3},b:{lat:-2,lon:.3}},g2={type:'gate',a:{lat:-15,lon:-.5},b:{lat:-15,lon:.5}},o={boat,start,departure,targets:[g1,g2],maxTime:departure+120*H,steeringMode:'auto',tacticalOptimizer:true,routeStrategy:'endurance',wind:()=>({tws:25,twd:0}),avoid:false};
const base={path:[{...start,time:departure,total:0},{lat:-2,lon:0,time:departure+8*H,total:120,leg:0,finished:true,mode:'HDG',hdg:180},{lat:-15,lon:0,time:departure+60*H,total:900,leg:1,finished:true,mode:'HDG',hdg:180}],partial:false,completedLegs:2,commandAudit:{checked:true}};
assert.deepEqual([oceanPolicy.searchMinutes,oceanPolicy.beam,oceanPolicy.minNM],[75,176,600]);
const w=oceanWindow(base,o);assert.ok(w);assert.equal(w.i,1);assert.deepEqual(w.opts.start,{lat:-2,lon:0});assert.equal(w.tail.path[1].leg,0);assert.equal(w.tail.path[1].total,780);
const single={...base,path:[base.path[0],{...base.path[2],leg:0}],completedLegs:1};assert.equal(oceanWindow(single,{...o,targets:[g2]}).i,0);
const never=()=>{throw Error('must not calculate');};
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){const opts={...o,boat:b,wind:never};assert.equal(oceanWindow(base,opts),null);assert.strictEqual(await challengeFinalOcean(base,opts,{search:never,polish:never}),base);}
for(const x of [{...o,steeringMode:'twa'},{...o,tacticalOptimizer:false},{...o,cancel:()=>true},{...o,targets:[g1,{...g2,a:{lat:-3,lon:-.5},b:{lat:-3,lon:.5}}]}]){assert.equal(oceanWindow(base,x),null);assert.strictEqual(await challengeFinalOcean(base,x,{search:never,polish:never}),base);}
assert.strictEqual(await challengeFinalOcean(base,{...o,routeStrategy:'adaptive'},{search:never,polish:never}),base);
assert.strictEqual(await challengeFinalOcean({...base,partial:true},o,{search:never,polish:never}).then(r=>r.path),base.path);
assert.strictEqual(await challengeFinalOcean(base,o,{search:never,polish:never}).then(r=>r.path),base.path);
console.log('PASS: last completed gate anchor, single-gate open-ocean option, physical fallback, disabled/cancelled/short/partial guards, all other classes unchanged, prior forecast requirement');

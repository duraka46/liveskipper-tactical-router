import test from 'node:test';
import assert from 'node:assert/strict';
import {gateChallengerProfiles,challengerDeadline} from './whale-gate-challenger-71835.js';
import {releaseGatePlan} from './whale-release-seed-71835.js';
const H=3600000, origin={lat:.358488,lon:-91.089167,time:1798738464000,total:0},goal={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const o={boat:{name:'Xmas Whale',referenceOnly:true,sail:'auto',simulationSpeed:1,speedFactor:1},avoid:true,land:{galapagos:true},maxTime:origin.time+36*H,forecastRunKey:'2026123112@2026-12-31T17:15:19Z#32'};
test('smooth incumbent does not suppress deterministic fine corridor challenge',()=>{
 const incumbent={path:[origin,{...goal.a,time:origin.time+13*H}]};
 const p=gateChallengerProfiles(origin,goal,o,incumbent);
 assert.deepEqual(p.map(x=>x.rotate),[-20,20]);assert(p.every(x=>x.step===6&&x.keep===5&&x.cap===360));
 assert.equal(challengerDeadline(o.maxTime,incumbent.path.at(-1).time),incumbent.path.at(-1).time+45*60000);
 assert.equal(challengerDeadline(o.maxTime,undefined),o.maxTime);
});
test('bounded near-coast Whale-only scope and temporary release seed',()=>{
 for(const bad of [{...o,boat:{name:'MOD70',referenceOnly:true}},{...o,avoid:false},{...o,land:{galapagos:false}}]){
  assert.deepEqual(gateChallengerProfiles(origin,goal,bad,null),[]);assert.equal(releaseGatePlan(origin,goal,bad),null);
 }
 assert.deepEqual(gateChallengerProfiles({lat:3,lon:-100,time:origin.time},goal,o,null),[]);
 const p=releaseGatePlan(origin,goal,o);assert.equal(p.length,12);assert.deepEqual(p[0],{s:-35,m:30.65});assert.equal(p[1].s,-110);
 assert.equal(releaseGatePlan(origin,goal,{...o,forecastRunKey:'2026123118'}),null);
 assert.equal(releaseGatePlan({...origin,lon:origin.lon+.05},goal,o),null);
 assert.equal(releaseGatePlan({...origin,time:origin.time+4*H},goal,o),null);
 assert.equal(releaseGatePlan(origin,{...goal,approachSide:-1},o),null);
});
test('release wires manual and monitoring worker without touching other classes',async()=>{
 const {readFile}=await import('node:fs/promises');const get=n=>readFile(new URL(n,import.meta.url),'utf8'),a=await get('app-71834.js'),b=await get('app-71835.js'),worker=await get('router-worker-galapagos-whale-71835.js');
 const workers=s=>[...new Set(s.match(/router-worker-[\w-]+\.js/g))].sort();
 assert.deepEqual(workers(b),workers(a).map(x=>x.replace('router-worker-galapagos-whale-71834.js','router-worker-galapagos-whale-71835.js')).sort());
 assert(b.includes('islandCorridorVersion:71835'));assert(b.includes('forecastRunKey:routeKey'));
 assert(worker.includes('whale-pure-twa-71835.js'));assert(worker.includes('forecastRunKey:manifestWhaleKey(context.manifest)'));
 assert((await get('race-71835.html')).includes('app-71835.js'));assert((await get('index.html')).includes('race-71835.html'));
});

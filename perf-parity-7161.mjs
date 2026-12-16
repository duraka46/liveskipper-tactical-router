// Run: node perf-parity-7161.mjs
// No player data or third-party module required. Compare complete outputs,
// including the searched isochrones, intermediate samples, gate times and alternatives.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as old from './core-716.js';
import * as optimized from './core-7161.js';
const landData=JSON.parse(fs.readFileSync(new URL('./land10.json',import.meta.url)));
const a=old.makeLand(landData),b=optimized.makeLand(landData);
let state=47;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<50000;i++){
 const p={lat:rand()*179-89.5,lon:rand()*360-180};
 const q={lat:Math.max(-89.5,Math.min(89.5,p.lat+(rand()-.5)*2)),lon:((p.lon+(rand()-.5)*4+540)%360)-180};
 assert.equal(a.point(p),b.point(p));assert.equal(a.segment(p,q),b.segment(p,q));
}
for(const p of [{lat:0,lon:179.9},{lat:65.99,lon:-179.99},{lat:51.5,lon:0},{lat:42.65,lon:18.1},{lat:57.5,lon:-13}])for(let i=0;i<360;i+=3){
 const q={lat:p.lat+Math.cos(i*Math.PI/180)*.5,lon:((p.lon+Math.sin(i*Math.PI/180)*.5+540)%360)-180};assert.equal(a.segment(p,q),b.segment(p,q));
}
const departure=Date.UTC(2026,0,1),start={lat:36,lon:-25};
const gate=(lat,lon)=>({type:'gate',a:{lat:lat-.025,lon},b:{lat:lat+.025,lon}});
const targets=[gate(36.03,-24.83),gate(36.06,-24.65)];
const wind=(lat,lon,t)=>({tws:18+Math.sin(lon*2+(t-departure)/3600000),twd:235+Math.sin(lat*3+(t-departure)/3600000)*12});
const cfg={start,targets,departure,maxTime:departure+4*3600000,step:5,quality:'adaptive',boat:{...old.boats.foilmax,sail:'auto'},wind};
for(const steeringMode of ['auto','twa','hdg'])for(const race of [false,true]){
 const opts={...cfg,steeringMode,smart:race,race};
 const run=race?'routeAcrossGates':'route';
 const expected=await old[run]({...opts,land:a});const actual=await optimized[run]({...opts,land:b});assert.deepStrictEqual(actual,expected);console.log(`${steeringMode}, race=${race}: identical (${actual.path.length} points)`);
}
// Forecast unavailable before finish: the partial route is also identical.
const partial={...cfg,targets:[gate(36.1,-22)],maxTime:departure+7*60000,smart:true,race:true};
assert.deepStrictEqual(await optimized.route({...partial,land:b}),await old.route({...partial,land:a}));
console.log('100600 land checks, 6 multi-gate comparisons and partial route: identical');

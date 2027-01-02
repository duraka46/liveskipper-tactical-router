import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as old from './core-7161.js';
import * as fast from './core-7165.js';
const landData=JSON.parse(fs.readFileSync(new URL('./land10.json',import.meta.url)));
const a=old.makeLand(landData),b=fast.makeLand(landData);
let state=465;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
// Repeated points per quarter-degree bin, including its exact lower edges.
let points=0,segments=0;
function check(p){assert.equal(b.point(p),a.point(p),JSON.stringify(p));points++}
for(let i=0;i<65000;i++){
 const y=Math.floor(rand()*720)-360,x=Math.floor(rand()*1440)-720;
 for(const [u,v] of [[rand(),rand()],[rand(),rand()],[.00000001,.99999999],[0,0],[.99999999,.00000001]])check({lat:(y+u)/4,lon:(x+v)/4});
 const p={lat:(y+rand())/4,lon:(x+rand())/4},q={lat:Math.min(89.999,Math.max(-89.999,p.lat+(rand()-.5)*3)),lon:((p.lon+(rand()-.5)*4+540)%360)-180};
 assert.equal(b.segment(p,q),a.segment(p,q));segments++;
}
// All real coastline vertices sampled in different directions (edge and
// neighboring floating point locations) and seam/poles.
for(const f of landData.features){
 const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
 for(const p of polys)for(const ring of p)for(let i=0;i<ring.length;i+=7){const [lon,lat]=ring[i];for(const d of [0,1e-8,-1e-8])check({lat:lat+d,lon:lon-d});}
}
for(const lon of [-180,-179.99999,0,179.99999,180])for(const lat of [-90,-89.999,0,89.999,90])check({lat,lon});
console.log(points+' point checks and '+segments+' segment checks: identical');
const departure=Date.UTC(2026,0,1),start={lat:36,lon:-25};
const gate=(lat,lon)=>({type:'gate',a:{lat:lat-.025,lon},b:{lat:lat+.025,lon}});
const targets=[gate(36.03,-24.83),gate(36.06,-24.65)];
const wind=(lat,lon,t)=>({tws:18+Math.sin(lon*2+(t-departure)/3600000),twd:235+Math.sin(lat*3+(t-departure)/3600000)*12});
const cfg={start,targets,departure,maxTime:departure+4*3600000,step:5,quality:'adaptive',boat:{...old.boats.foilmax,sail:'auto'},wind};
for(const steeringMode of ['auto','twa','hdg'])for(const race of [false,true]){
 const opts={...cfg,steeringMode,smart:race,race};
 const run=race?'routeAcrossGates':'route';
 const expected=await old[run]({...opts,land:a});const actual=await fast[run]({...opts,land:b});assert.deepStrictEqual(actual,expected);console.log(`${steeringMode}, race=${race}: identical (${actual.path.length} points)`);
}
const partial={...cfg,targets:[gate(36.1,-22)],maxTime:departure+7*60000,smart:true,race:true};
assert.deepStrictEqual(await fast.route({...partial,land:b}),await old.route({...partial,land:a}));
console.log('Full output identical, including partial route, isochrones, gate crossings and paths.');

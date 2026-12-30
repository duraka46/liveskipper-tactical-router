import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRegionalLand} from './land-galicia-71749.js';
import {loadJakartaLand,jakartaRelevant,withJakartaLand} from './land-jakarta-71824.js';
import {createPolarCoastPainter} from './map-coast-render-71824.js';
const get=async p=>({ok:true,json:async()=>JSON.parse(await readFile(new URL(p,import.meta.url)))});
const base=await loadRegionalLand(get),detail=await loadJakartaLand(get,Promise.resolve(base)),worker=await loadJakartaLand(get,Promise.resolve(base),false);
const p=(lon,lat)=>({lon,lat}),gate={type:'gate',a:p(107.14,-5.39),b:p(107.36,-5.51)};
assert(jakartaRelevant(p(106.68,-.61),[gate]));assert(!jakartaRelevant(p(15,35),[{type:'gate',a:p(18,37),b:p(18,38)}]));
assert(detail.jakarta);assert.equal(detail.patches.at(-1).bounds.join(','),'105.5,-6.5,108.5,-4.5');
assert.equal(worker.patches.at(-1).polygons.length,0);
const samples=[p(106.462022278,-5.20660915),p(106.572209582,-5.6565214),p(106.709553976,-5.9751485),p(107.14,-5.39),p(107.36,-5.51),p(106.53,-5.45),p(106.841100446,-6.12333835)];
const tiny=samples[0],left=p(106.4607,tiny.lat),right=p(106.4634,tiny.lat);
assert.equal(base.point(tiny),false);assert.equal(detail.point(tiny),true);assert.equal(detail.segment(left,right),true);
assert.equal(detail.segment(gate.a,gate.b),false);
for(const a of samples)for(const b of samples){
 assert.equal(detail.point(a),worker.point(a));
 assert.equal(detail.segment(a,b),worker.segment(a,b));
 assert.equal(detail.segment(a,b),detail.segment(b,a));
}
for(const [a,b] of [[p(14,35),p(15,36)],[p(18.9,69.4),p(19.2,69.6)],[p(-15,67),p(-12,68)],[p(179,-5),p(-179,-5)]]){
 assert.equal(detail.point(a),base.point(a));assert.equal(detail.segment(a,b),base.segment(a,b));
}
// Crossing the patch boundary delegates only the outside portion to the base.
const calls=[],none={point:()=>false,segment:(a,b)=>{calls.push([a,b]);return false;},regionalHit:()=>false,patches:[]};
const virtual=withJakartaLand(none,{point:()=>false,segment:(a,b)=>a.lon>=105.5-1e-10&&b.lon<=108.5+1e-10,polygons:[]});
assert.equal(virtual.segment(p(105,-5),p(109,-5)),true);assert.equal(calls.length,1);assert.equal(calls[0][1].lon,105.5);
const misses=async url=>url.endsWith('00.json')?{ok:false,status:404}:get(url);
await assert.rejects(loadJakartaLand(misses,Promise.resolve(base)),/404/);
const corrupt=async url=>url.endsWith('00.json')?{ok:true,json:async()=>({data:'YWJj'})}:get(url);
await assert.rejects(loadJakartaLand(corrupt,Promise.resolve(base)));
let draws=0;
const ctx=new Proxy({}, {get:(x,k)=>x[k]??(()=>{if(k==='drawImage')draws++;})});
const painter=createPolarCoastPainter(()=>({getContext:()=>ctx}));
assert(painter.paint(ctx,detail,p(106.55,-5.7),1500,1000,700));
const initial=painter.stats();assert(initial.vertices>0);
for(let i=0;i<60;i++)assert(painter.paint(ctx,detail,p(106.55+i*.0002,-5.7),1500,1000,700));
assert.equal(painter.stats().renders,1);assert.equal(painter.stats().reuses,60);
assert(painter.paint(ctx,detail,p(106.55,-5.7),6000,1000,700));
assert(painter.stats().vertices<initial.vertices);assert.equal(draws,62);
console.log('PASS: detailed small island, offshore finish, symmetric/exact worker and display mask, seam, remote regions, corrupt data and 60/60 cached map pans',initial,painter.stats());

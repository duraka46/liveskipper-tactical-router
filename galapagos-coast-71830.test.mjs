import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadGalapagosLand,galapagosRelevant,GALAPAGOS_BOUNDS,GALAPAGOS_CLEARANCE_NM} from './land-galapagos-71830.js';
import {loadRegionalLand} from './land-galicia-71749.js';
const get=async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))});
const base=await loadRegionalLand(get);
const start=performance.now(),detail=await loadGalapagosLand(get,Promise.resolve(base),true),loadMs=performance.now()-start;
const worker=await loadGalapagosLand(get,Promise.resolve(base),false);
const exact=await loadGalapagosLand(get,Promise.resolve(base),false,{clearanceNM:0});
const rock={lat:-1.40940125,lon:-89.64611819276814},a={lat:rock.lat,lon:-89.647},b={lat:rock.lat,lon:-89.645};
test('171 OSM land polygons, tiny offshore rocks checked by map and worker',async()=>{
 const manifest=await (await get('./galapagos-coast-71830-manifest.json')).json();
 assert.equal(manifest.islands_and_land_polygons,171);assert.equal(manifest.vertices,50617);
 assert.deepEqual(manifest.bbox,GALAPAGOS_BOUNDS);
 assert(detail.galapagos&&worker.galapagos);assert(detail.patches.at(-1).polygons.length>300);
 assert(!base.point(rock));assert(detail.point(rock));assert(worker.point(rock));
 assert(!base.segment(a,b));assert(detail.segment(a,b));assert(worker.segment(a,b));
 assert(!detail.point(a)&&!detail.point(b));assert(detail.segment(b,a));assert(detail.regionalHit(a,b));
});
test('small shoreline guard is routing only and rejects near-shore water',()=>{
 assert.equal(GALAPAGOS_CLEARANCE_NM,.02);
 const edge={lat:rock.lat,lon:-89.64655};
 assert.equal(exact.point(edge),false);assert.equal(detail.point(edge),true);
 assert.equal(detail.point({lat:rock.lat,lon:-89.647}),false);
});
test('local mask never alters other regions and is used only near Galapagos',()=>{
 assert(galapagosRelevant({lat:0,lon:-92},[]));assert(galapagosRelevant({lat:15,lon:-130},[{type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15}}]));
 assert(!galapagosRelevant({lat:67,lon:13},[]));
 for(const [a,b] of [[{lat:67,lon:13},{lat:67.2,lon:13.1}],[{lat:-40,lon:-100},{lat:-40.1,lon:-101}],[{lat:35,lon:22},{lat:35.1,lon:22.3}]])assert.equal(detail.segment(a,b),base.segment(a,b));
 assert.equal(detail.segment({lat:-2.3,lon:-94.5},{lat:-2.3,lon:-88}),false);
});
test('asset integrity: missing detail cannot silently fall back to coarse world mask',async()=>{
 await assert.rejects(loadGalapagosLand(async p=>p.endsWith('-00.json')?{ok:false,status:404}:get(p),Promise.resolve(base),false),/404/);
});
test('all Galapagos worker classes load same mask; other regions unchanged; cache tagged by coast revision',async()=>{
 const app=await fs.readFile(new URL('app-71830.js',import.meta.url),'utf8'),prior=await fs.readFile(new URL('app-71829.js',import.meta.url),'utf8');
 const pick=code=>code.split('\n').find(l=>l.startsWith('const workerFile='));
 const branch="if(galapagosRelevant(o.start,o.targets))return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true?'./router-worker-galapagos-whale-71830.js':isNewReferenceClass(o.boat)?'./router-worker-galapagos-new-71830.js':'./router-worker-galapagos-coastal-71830.js';";
 assert.equal(pick(app).replace(branch,''),pick(prior));
 for(const c of ['whale','new','coastal']){const code=await fs.readFile(new URL('router-worker-galapagos-'+c+'-71830.js',import.meta.url),'utf8');assert(code.includes('loadGalapagosContextLand(fetch,next.options,false)'));}
 assert(app.includes("coast:'galapagos-71830'"));
 assert(app.includes('data.galapagos'));assert(app.includes("land.galapagos)||!polarCoastPainter.paint"));
 assert((await fs.readFile(new URL('race-71830.html',import.meta.url),'utf8')).includes('app-71830.js'));
});
test('short deterministic segment benchmark outside region and mostly open water',()=>{
 let n=100000,checks=0;const roads=[];
 for(let i=0;i<1000;i++){const p={lat:-2.7+(i%17)*.002,lon:-93.7+(i%13)*.002};roads.push([p,{lat:p.lat+.003,lon:p.lon+.003}]);}
 const run=l=>{const t=performance.now();for(let i=0;i<n;i++)if(l.segment(...roads[i%1000]))checks++;return performance.now()-t;}
 const old=run(base),now=run(detail);
 assert.equal(checks,0);
 console.log('Galapagos detail load ms',Math.round(loadMs),'100k water segments base ms',Math.round(old),'detail ms',Math.round(now));
});

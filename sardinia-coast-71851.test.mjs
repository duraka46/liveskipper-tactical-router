import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadSardiniaLand,sardiniaRelevant,SARDINIA_BOUNDS,SARDINIA_CLEARANCE_NM} from './land-sardinia-71851.js';
import {loadRegionalLand} from './land-galicia-71749.js';
const get=async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))});
const base=await loadRegionalLand(get),t=performance.now();
const detail=await loadSardiniaLand(get,Promise.resolve(base),true),worker=await loadSardiniaLand(get,Promise.resolve(base),false);
const exact=await loadSardiniaLand(get,Promise.resolve(base),false,{clearanceNM:0});
const loadMs=performance.now()-t;
const crossings=[
 [{lat:39.122166427508574,lon:8.435581817782008},{lat:39.09698300007382,lon:8.460038669070286}],
 [{lat:39.077109409978185,lon:8.479332713175381},{lat:39.04848663657174,lon:8.4973121789169}]
];
test('OSM full local source, both actual missed crossings now rejected by map and worker',async()=>{
 const manifest=await (await get('./sardinia-coast-71851-manifest.json')).json();
 assert.equal(manifest.islands_and_land_polygons,2472);assert.equal(manifest.vertices,250484);
 assert.deepEqual(manifest.bbox,SARDINIA_BOUNDS);assert(detail.sardinia&&worker.sardinia);
 for(const [a,b] of crossings){assert(!base.segment(a,b));assert(exact.segment(a,b));assert(detail.segment(a,b));assert(worker.segment(a,b));assert(worker.segment(b,a));assert(detail.regionalHit(a,b));}
 assert(detail.patches.at(-1).polygons.length>3000);
});
test('Corsica, Sardinia and Bonifacio channel',()=>{
 assert(worker.point({lat:42.15,lon:9.1}));assert(worker.point({lat:40,lon:9}));
 assert(!worker.segment({lat:41.25,lon:8.9},{lat:41.26,lon:9.1}));
 assert(!worker.segment({lat:38.65,lon:8.1},{lat:38.65,lon:9.3}));
 assert.equal(SARDINIA_CLEARANCE_NM,.02);
});
test('local region only; out-of-region routes and seam checks stay unchanged',()=>{
 assert(sardiniaRelevant({lat:42.8,lon:5.25},[{lat:40.3,lon:7.5},{lat:38.45,lon:9.35}]));
 assert(sardiniaRelevant({lat:41.5,lon:5},[{lat:41.5,lon:13}]));
 for(const p of [{lat:-3,lon:-91},{lat:67,lon:13},{lat:-5,lon:108}])assert(!sardiniaRelevant(p,[]));
 for(const [a,b] of [[{lat:-3,lon:-91},{lat:-3.2,lon:-91.1}],[{lat:67,lon:13},{lat:67.2,lon:13.1}],[{lat:40,lon:5},{lat:40.1,lon:6}]])assert.equal(detail.segment(a,b),base.segment(a,b));
 assert(!detail.segment({lat:38.3,lon:7.0},{lat:38.3,lon:10.8}));
});
test('no missing or corrupted detail asset downgrade',async()=>{
 await assert.rejects(loadSardiniaLand(async p=>p.endsWith('-00.json')?{ok:false,status:404}:get(p),Promise.resolve(base),false),/404/);
});
test('all class entry points, isolated parallel children, original selectors unchanged',async()=>{
 const app=await fs.readFile(new URL('app-71851.js',import.meta.url),'utf8'),prior=await fs.readFile(new URL('app-71850.js',import.meta.url),'utf8');
 const branch="if(sardiniaRelevant(o.start,o.targets))return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true?'./router-worker-sardinia-whale-71851.js':isNewReferenceClass(o.boat)?'./router-worker-sardinia-new-71851.js':'./router-worker-sardinia-coastal-71851.js';";
 const pick=s=>s.split('\n').find(l=>l.startsWith('const workerFile='));
 assert.equal(pick(app).replace(branch,''),pick(prior));
 for(const c of ['coastal','new','whale']){const code=await fs.readFile(new URL('router-worker-sardinia-'+c+'-71851.js',import.meta.url),'utf8');assert(code.includes('loadSardiniaContextLand(fetch,next.options,false)'));assert(!code.includes("new URL('./router-worker-"));assert(code.includes('new URL(import.meta.url)'));}
 assert(app.includes("sardiniaCoast:'sardinia-71851'"));assert(app.includes('data.sardinia'));
 assert((await fs.readFile(new URL('index-71851.html',import.meta.url),'utf8')).includes('race-71851.html'));
 assert((await fs.readFile(new URL('race-71851.html',import.meta.url),'utf8')).includes('app-71851.js'));
});
test('fast water-cell lookup; benchmark does not change routing elsewhere',()=>{
 const samples=Array.from({length:1000},(_,i)=>{const a={lat:38.3+(i%17)*.002,lon:7.5+(i%13)*.002};return [a,{lat:a.lat+.003,lon:a.lon+.003}];});
 const run=l=>{let hits=0,t=performance.now();for(let i=0;i<100000;i++)if(l.segment(...samples[i%1000]))hits++;return [performance.now()-t,hits];};
 const a=run(base),b=run(worker);assert.equal(a[1],0);assert.equal(b[1],0);
 console.log('load all three masks ms',Math.round(loadMs),'100k water checks base/detail ms',Math.round(a[0]),Math.round(b[0]));
});

// Integration test with locally supplied user-exported weather/route and
// their authorized reference WASM. Neither input is included in this repo.
// node whale-fixture-71825.test.mjs reference.wasm debug.json [repeat]
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadRegionalLand} from './land-galicia-71749.js';
import {loadNorwayLand,norwayRelevant} from './land-north-71771.js';
import {loadPolarLand,svalbardRelevant} from './land-svalbard-71785.js';
import {loadJakartaContextLand,jakartaRelevant} from './land-jakarta-71824.js';
import {solvePureWhaleRoute,onlyTwa,pureWhale} from './whale-pure-twa-71825.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {galapagosSide,northQuality} from './whale-north-gate-71813.js';
const [, , wasm,exportPath,repeatArg='2']=process.argv;
if(!wasm||!exportPath){
 console.log('Usage: node whale-fixture-71825.test.mjs reference.wasm debug.json [repeat]');
 process.exit(0);
}
const d=JSON.parse(await fs.readFile(exportPath));assert(pureWhale(d.options));assert(onlyTwa(d.result));assert(!d.result.partial);
await loadReference(await fs.readFile(wasm));
const {rows,cols,frames:packed}=d.crop,g=d.forecast.grid;
const frames=packed.map(f=>{
 const src=Buffer.from(f,'base64'),out=new Uint8Array(g.width*g.height*2).fill(128);let i=0;
 for(const r of rows)for(const c of cols){const off=2*(r*g.width+c);out[off]=src[i++];out[off+1]=src[i++];}
 assert.equal(i,src.length);return out;
});
const raw=makeCalibratedWind(d.forecast,frames,d.calibration);
// An export contains only a local crop. Never invent wind outside it.
const rowSet=new Set(rows),colSet=new Set(cols);
const wind=(lat,lon,t)=>{
 const x=(lon-g.lon0)/g.dlon,y=(lat-g.lat0)/g.dlat;
 if(!rowSet.has(Math.floor(y))||!rowSet.has(Math.ceil(y))||!colSet.has(Math.floor(x))||!colSet.has(Math.ceil(x)))return null;
 return raw(lat,lon,t);
};
const get=async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))});
const opts=d.options,land=jakartaRelevant(opts.start,opts.targets)?await loadJakartaContextLand(get,opts,false):svalbardRelevant(opts.start,opts.targets)?await loadPolarLand(get,opts,false):norwayRelevant(opts.start,opts.targets)?await loadNorwayLand(get,null,false):await loadRegionalLand(get);
const o={...opts,land:opts.avoid?land:null,wind},base=d.result,eta=r=>r.path.at(-1).time;
assert((await verifyFinal(base,o)).checked,'saved schedule must be verified');
let previous=null;const repeat=Number(repeatArg);assert(Number.isInteger(repeat)&&repeat>=1&&repeat<=10);
for(let i=0;i<repeat;i++){
 const started=performance.now();
 // Isolate the actual seed-replay and new refinement pipeline from the
 // expensive unrelated isochrone search. Full workers are tested separately.
 const r=await solvePureWhaleRoute(o,{seeds:[base],earlyCorridors:false,search:async()=>null});
 const a=await verifyFinal(r,o);assert(a.checked,JSON.stringify(a));assert(onlyTwa(r));assert(!r.partial);
 assert(eta(r)<=eta(base)+1,'saved audited route must not be degraded');
 if(o.targets.length===1&&galapagosSide(o.targets[0]))assert(northQuality(r,o.targets[0]).normal);
 if(previous)assert.deepEqual(previous.path,r.path,'fixed snapshot must return identical geometry and ETA');
 previous=r;
 console.log(JSON.stringify({run:i+1,savedMs:eta(base)-eta(r),eta:new Date(eta(r)).toISOString(),elapsedMs:Math.round(performance.now()-started),audit:a,optimization:r.whalePureTwa.legs.map(l=>l.maneuverOptimization)}));
}
console.log('PASS: actual WASM, crop-guarded forecast, pure TWA, real gate/land audit, no ETA regression and deterministic replay.');

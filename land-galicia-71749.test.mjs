import fs from 'node:fs';
import assert from 'node:assert/strict';
import {makeLand,integrateCommand} from './core-71745.js';
import {withIslandProtection} from './land-protection-71739.js';
import {makeRegionalLand,decodeGalicia,loadRegionalLand} from './land-galicia-71749.js';
const source=JSON.parse(fs.readFileSync('land10.json')),packed=JSON.parse(fs.readFileSync('galicia-coast-71749-packed.json'));
const fine=decodeGalicia(packed),original=makeLand(withIslandProtection(source)),mask=makeRegionalLand(source,fine);
assert.equal(fine.features.length,473);
// One previously missing full-resolution offshore islet. Verify entry,
// exit and sea-to-sea crossing; do not rely on testing end positions alone.
let island;
for(const f of fine.features){
 const ring=f.geometry.coordinates[0];
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
 if(b-a>.02||d-c>.02)continue;
 const local=makeLand({type:'FeatureCollection',features:[f]});
 const p={lat:(c+d)/2,lon:(a+b)/2},left={lat:p.lat,lon:a-.001},right={lat:p.lat,lon:b+.001};
 if(local.point(p)&&!original.point(p)&&!mask.point(left)&&!mask.point(right)&&!original.segment(left,right)&&mask.segment(left,right)){island={p,left,right};break;}
}
assert(island,'missing island regression was not exercised');
assert(mask.point(island.p));assert(mask.regionalHit(island.left,island.right));assert(mask.segment(island.right,island.left));
// Identical original global point/segment behavior outside the regional bbox,
// including the existing Greek island protection and dateline crossing.
for(const [a,b] of [
 [{lat:36.095,lon:22.98},{lat:36.095,lon:23.02}],
 [{lat:-34.5,lon:18.2},{lat:-34.5,lon:18.3}],
 [{lat:0,lon:179.9},{lat:0,lon:-179.9}],
 [{lat:42,lon:-12},{lat:43,lon:-12}],
 [{lat:45,lon:-8},{lat:46,lon:-8}]
]){assert.equal(mask.point(a),original.point(a));assert.equal(mask.segment(a,b),original.segment(a,b));}
// Seam splitting must still check any portion outside the regional rectangle.
const polygon=(x0,y0,x1,y1)=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]]}});
const collection=features=>({type:'FeatureCollection',features});
const synthetic=makeRegionalLand(collection([polygon(-11.2,42,-11.05,42.2),polygon(-10.8,43,-10.7,43.2)]),collection([polygon(-10.9,42,-10.8,42.2)]));
assert(synthetic.segment({lon:-11.3,lat:42.1},{lon:-10.99,lat:42.1}));
assert(synthetic.segment({lon:-11.02,lat:42.1},{lon:-10.7,lat:42.1}));
assert(!synthetic.segment({lon:-11.02,lat:43.1},{lon:-10.6,lat:43.1}));
assert(synthetic.segment({lon:-10.6,lat:42.1},{lon:-11.02,lat:42.1}));
assert(!synthetic.segment({lon:-11.02,lat:41.5},{lon:-10.6,lat:41.5}));
assert.throws(()=>decodeGalicia({...packed,data:packed.data.slice(0,-24)}));
const loaded=await loadRegionalLand(async u=>({ok:true,json:async()=>u.includes('land10')?source:packed}));
assert(loaded.point(island.p));await assert.rejects(loadRegionalLand(async u=>({ok:!u.includes('packed'),status:404,json:async()=>source})));
console.log('PASS 473 polygons / missing islet / full segment / seam / outside / fail closed',island);

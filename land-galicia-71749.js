// Regional GSHHG full-resolution coastline, used by drawing AND route physics.
// No extra clearance or change to the routing algorithm outside the region.
import {makeLand} from './core-71745.js';
import {withIslandProtection} from './land-protection-71739.js';
export const GALICIA_BOUNDS=Object.freeze([-11,41,-6.8,44.5]);
export function decodeGalicia(p){
 if(p?.format!=='delta-varint-1e7'||JSON.stringify(p.bbox)!==JSON.stringify(GALICIA_BOUNDS)||p.features!==473||p.vertices!==12444)throw Error('Neispravni detaljni podaci Galicije');
 const bytes=Uint8Array.from(atob(p.data),c=>c.charCodeAt(0));
 let i=0,vertices=0;
 function u(){let n=0,f=1;for(let k=0;k<6;k++){if(i>=bytes.length)throw Error('Nepotpuna obala');const b=bytes[i++];n+=(b&127)*f;if(b<128)return n;f*=128;}throw Error('Neispravna obala');}
 const s=()=>{const n=u();return n%2?-(n+1)/2:n/2;};
 const features=[],count=u();
 if(count!==p.features)throw Error('Nedostaju otočići Galicije');
 const [west,south,east,north]=GALICIA_BOUNDS;
 for(let f=0;f<count;f++){
  const rings=[],rc=u();if(!rc||rc>1000)throw Error('Neispravni prstenovi obale');
  for(let r=0;r<rc;r++){
   const ring=[],n=u();let x=0,y=0;
   if(n<4||vertices+n>p.vertices)throw Error('Neispravna geometrija obale');
   for(let j=0;j<n;j++){x+=s();y+=s();const lon=x/1e7,lat=y/1e7;if(lon<west-1e-7||lon>east+1e-7||lat<south-1e-7||lat>north+1e-7)throw Error('Koordinate izvan područja obale');ring.push([lon,lat]);}
   if(ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Nezatvorena obala');
   vertices+=n;rings.push(ring);
  }
  features.push({type:'Feature',properties:{source:p.source},geometry:{type:'Polygon',coordinates:rings}});
 }
 if(i!==bytes.length||vertices!==p.vertices)throw Error('Nedostaju podaci obale');
 return {type:'FeatureCollection',bbox:[...GALICIA_BOUNDS],features};
}
const [west,south,east,north]=GALICIA_BOUNDS;
const inside=p=>p.lon>=west&&p.lon<=east&&p.lat>=south&&p.lat<=north;
const outside=(a,b)=>Math.max(a.lon,b.lon)<west||Math.min(a.lon,b.lon)>east||Math.max(a.lat,b.lat)<south||Math.min(a.lat,b.lat)>north;
const lerp=(a,b,t)=>t===0?a:t===1?b:{lon:a.lon+(b.lon-a.lon)*t,lat:a.lat+(b.lat-a.lat)*t};
// Liang-Barsky clipping to the source coverage rectangle. The original
// segment is split only at the two coverage boundaries, never sampled.
function interval(a,b){
 let lo=0,hi=1;
 for(const [x,dx,min,max] of [[a.lon,b.lon-a.lon,west,east],[a.lat,b.lat-a.lat,south,north]]){
  if(dx===0){if(x<min||x>max)return null;continue;}
  let p=(min-x)/dx,q=(max-x)/dx;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return null;
 }
 return [lo,hi];
}
export function makeRegionalLand(globalData,detailData){
 const base=makeLand(withIslandProtection(globalData)),detail=makeLand(detailData);
 function point(p){return inside(p)?detail.point(p):base.point(p);}
 function segment(a,b){
  if(Math.abs(a.lon-b.lon)>180){
   const edge=a.lon>0?180:-180,end=b.lon+(a.lon>0?360:-360);
   const f=(edge-a.lon)/(end-a.lon),lat=a.lat+(b.lat-a.lat)*f;
   return segment(a,{lat,lon:edge})||segment({lat,lon:-edge},b);
  }
  if(outside(a,b))return base.segment(a,b);
  if(inside(a)&&inside(b))return detail.segment(a,b);
  const x=interval(a,b);if(!x)return base.segment(a,b);
  const [lo,hi]=x,m=lerp(a,b,lo),n=lerp(a,b,hi);
  // Both masks are checked at the seam (a conservative boundary test).
  return (lo>0&&base.segment(a,m))||detail.segment(m,n)||(hi<1&&base.segment(n,b));
 }
 function regionalHit(a,b){
  if(Math.abs(a.lon-b.lon)>180||outside(a,b))return false;
  if(inside(a)&&inside(b))return detail.segment(a,b);
  const x=interval(a,b);return !!x&&detail.segment(lerp(a,b,x[0]),lerp(a,b,x[1]));
 }
 return {point,segment,regionalHit,polygons:base.polygons,detailPolygons:detail.polygons,patchBounds:[...GALICIA_BOUNDS]};
}
// All routing workers and the map use the same local, versioned data. A
// missing detail asset is an error, never a silent downgrade to coarse land.
export async function loadRegionalLand(fetcher=fetch){
 const get=async url=>{const r=await fetcher(url);if(!r.ok)throw Error('Maska kopna '+r.status+' ('+url+')');return r.json();};
 const [base,packed]=await Promise.all([get('./land10.json'),get('./galicia-coast-71749-packed.json')]);
 return makeRegionalLand(base,decodeGalicia(packed));
}

// © Norwegian Polar Institute, S100 Kartdata Land_f, CC BY 4.0.
// Reprojected and tile-clipped; no coastline simplification. A local 0.10 NM
// routing clearance is separate from the exact visible land outline.
import {loadRegionalLand} from './land-galicia-71749.js';
import {loadNorwayLand,norwayRelevant} from './land-north-71771.js';
export const SVALBARD_CLEARANCE_NM=0.10;
export const SVALBARD_BOUNDS=Object.freeze([7,74,35,81.2]);
const [W,S,E,N]=SVALBARD_BOUNDS, NX=280,NY=72,Q=1e8,STEP=0.1,EPS=1e-10;
const inRegion=p=>p.lon>=W&&p.lon<=E&&p.lat>=S&&p.lat<=N;
const apart=(a,b)=>Math.max(a.lon,b.lon)<W||Math.min(a.lon,b.lon)>E||Math.max(a.lat,b.lat)<S||Math.min(a.lat,b.lat)>N;
export function svalbardRelevant(start,targets=[]){
 const coords=[start,...targets.flatMap(t=>t?.type==='gate'?[t.a,t.b]:[t])].filter(p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon));
 return coords.length>0&&Math.min(...coords.map(p=>p.lon))<=E+3&&Math.max(...coords.map(p=>p.lon))>=W-3&&Math.min(...coords.map(p=>p.lat))<=N+1&&Math.max(...coords.map(p=>p.lat))>=S-1.5;
}
function bounds(ix,iy){return [Math.round((W+ix*STEP)*Q)/Q,Math.round((S+iy*STEP)*Q)/Q,Math.round((W+(ix+1)*STEP)*Q)/Q,Math.round((S+(iy+1)*STEP)*Q)/Q];}
function rectRing(b){return [[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]],[b[0],b[1]]];}
function clip(a,b,box=SVALBARD_BOUNDS){
 let lo=0,hi=1,dx=b.lon-a.lon,dy=b.lat-a.lat;
 if(dx===0){if(a.lon<box[0]||a.lon>box[2])return null;}
 else {let p=(box[0]-a.lon)/dx,q=(box[2]-a.lon)/dx;if(p>q){const z=p;p=q;q=z;}lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return null;}
 if(dy===0){if(a.lat<box[1]||a.lat>box[3])return null;}
 else {let p=(box[1]-a.lat)/dy,q=(box[3]-a.lat)/dy;if(p>q){const z=p;p=q;q=z;}lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)return null;}
 return [lo,hi];
}
const lerp=(a,b,t)=>t===0?a:t===1?b:{lon:a.lon+(b.lon-a.lon)*t,lat:a.lat+(b.lat-a.lat)*t};
function bbox(rings){let b=[Infinity,Infinity,-Infinity,-Infinity];for(const r of rings)for(const p of r){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}return b;}
export function decodeSvalbard(manifest,parts,render=true){
 if(manifest.format!=='coast-tile-varint-1e8-gzip-v1'||JSON.stringify(manifest.bbox)!==JSON.stringify(SVALBARD_BOUNDS)||manifest.nx!==NX||manifest.ny!==NY||manifest.step!==STEP||parts.length!==manifest.parts.length)throw Error('Neispravna detaljna obala Svalbarda');
 const tiles=new Array(NX*NY),polygons=[];let total=0,full=0,features=0,vertices=0;
 for(let k=0;k<parts.length;k++){
  const bytes=parts[k],meta=manifest.parts[k];
  if(bytes.length!==meta.bytes)throw Error('Nepotpuna obala Svalbarda');let i=0;
  function u(){let n=0,f=1;for(let j=0;j<7;j++){if(i>=bytes.length)throw Error('Nepotpuna obala Svalbarda');let b=bytes[i++];n+=(b&127)*f;if(b<128)return n;f*=128;}throw Error('Neispravan zapis obale');}
  const s=()=>{let n=u();return n%2?-(n+1)/2:n/2;};
  const count=u();if(count!==meta.records)throw Error('Nedostaju ćelije obale');
  for(let j=0;j<count;j++){
   const id=u(),kind=u();if(id>=tiles.length||tiles[id]||!(kind===1||kind===2))throw Error('Neispravna ćelija obale');
   const b=bounds(id%NX,Math.floor(id/NX));total++;
   if(kind===1){full++;tiles[id]={full:true,box:b};if(render)polygons.push({box:b,rings:[rectRing(b)],tileBounds:b});continue;}
   const tile={full:false,box:b,edges:[]};tiles[id]=tile;
   const n=u();if(!n||n>50000)throw Error('Neispravni otoci');features+=n;
   for(let f=0;f<n;f++){
    const rc=u(),rings=[];if(!rc||rc>10000)throw Error('Neispravni prstenovi');
    for(let r=0;r<rc;r++){
     const nv=u();if(nv<4||vertices+nv>manifest.vertices)throw Error('Neispravni vrhovi obale');vertices+=nv;
     let x=Math.round(b[0]*Q),y=Math.round(b[1]*Q),ring=[];
     for(let v=0;v<nv;v++){x+=s();y+=s();const xx=x/Q,yy=y/Q;if(xx<b[0]-EPS||xx>b[2]+EPS||yy<b[1]-EPS||yy>b[3]+EPS)throw Error('Obala izvan ćelije');ring.push([xx,yy]);}
     if(ring[0][0]!==ring[nv-1][0]||ring[0][1]!==ring[nv-1][1])throw Error('Nezatvorena obala');
     for(let z=1;z<nv;z++){const a=ring[z-1],c=ring[z];tile.edges.push(a[0],a[1],c[0],c[1]);}rings.push(ring);
    }
    if(render)polygons.push({rings,box:bbox(rings),tileBounds:b});
   }
   tile.edges=new Float64Array(tile.edges);indexTile(tile);
  }
  if(i!==bytes.length)throw Error('Višak podataka obale');
 }
 if(total!==manifest.tiles||features!==manifest.features||vertices!==manifest.vertices||full!==manifest.full)throw Error('Nedostaje obala Svalbarda');
 return {tiles,polygons};
}
function rangeX(x){return Math.max(0,Math.min(NX-1,Math.floor((x-W)/STEP)));}
function rangeY(y){return Math.max(0,Math.min(NY-1,Math.floor((y-S)/STEP)));}
const SUB=10,SUBSTEP=STEP/SUB;
const micro=(v,o)=>Math.max(0,Math.min(SUB-1,Math.floor((v-o)/SUBSTEP)));
function indexTile(tile){const b=tile.box,e=tile.edges;tile.bins=new Array(SUB*SUB);tile.rows=new Array(SUB);tile.cache=new Uint8Array(SUB*SUB);
 for(let i=0;i<e.length;i+=4){const x0=micro(Math.min(e[i],e[i+2])-EPS,b[0]),x1=micro(Math.max(e[i],e[i+2])+EPS,b[0]),y0=micro(Math.min(e[i+1],e[i+3])-EPS,b[1]),y1=micro(Math.max(e[i+1],e[i+3])+EPS,b[1]);
  for(let y=y0;y<=y1;y++){(tile.rows[y]??=[]).push(i);for(let x=x0;x<=x1;x++)(tile.bins[y*SUB+x]??=[]).push(i);}
 }
 tile.bins=tile.bins.map(v=>Uint32Array.from(v));tile.rows=tile.rows.map(v=>Uint32Array.from(v));
}
function tilePoint(tile,x,y){if(!tile)return false;if(tile.full)return true;const b=tile.box,ix=micro(x,b[0]),iy=micro(y,b[1]),k=iy*SUB+ix,hasEdge=!!tile.bins[k];if(!hasEdge&&tile.cache[k])return tile.cache[k]===2;
 let hit=false;const e=tile.edges,row=tile.rows[iy];if(row)for(const i of row){const a=e[i],c=e[i+2],z=e[i+1],d=e[i+3],dx=c-a,dy=d-z;
  if(x>=Math.min(a,c)-EPS&&x<=Math.max(a,c)+EPS&&y>=Math.min(z,d)-EPS&&y<=Math.max(z,d)+EPS&&Math.abs(dx*(y-z)-dy*(x-a))<=EPS*(Math.abs(dx)+Math.abs(dy)))return true;
  if((z>y)!==(d>y)&&x<dx*(y-z)/dy+a)hit=!hit;
 }
 if(!hasEdge)tile.cache[k]=hit?2:1;return hit;
}
function intersect(x,y,X,Y,a,b,c,d,minx,miny,maxx,maxy){
 if(Math.max(a,c)<minx-EPS||Math.min(a,c)>maxx+EPS||Math.max(b,d)<miny-EPS||Math.min(b,d)>maxy+EPS)return false;
 const dx=X-x,dy=Y-y,ex=c-a,ey=d-b,t1=dx*(b-y)-dy*(a-x),t2=dx*(d-y)-dy*(c-x),t3=ex*(y-b)-ey*(x-a),t4=ex*(Y-b)-ey*(X-a);
 const t=EPS*(Math.abs(dx)+Math.abs(dy)),v=EPS*(Math.abs(ex)+Math.abs(ey));
 return !(t1>t&&t2>t||t1< -t&&t2< -t||t3>v&&t4>v||t3< -v&&t4< -v);
}
export function makeSvalbardIndex(decoded){
 const {tiles,polygons}=decoded;
 function point(p){if(!inRegion(p))return false;const {lon:x,lat:y}=p;const x0=rangeX(x-EPS),x1=rangeX(x+EPS),y0=rangeY(y-EPS),y1=rangeY(y+EPS);for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++)if(tilePoint(tiles[iy*NX+ix],x,y))return true;return false;}
 function segment(a,b){
  if(point(a)||point(b))return true;
  const x=a.lon,y=a.lat,X=b.lon,Y=b.lat,minx=Math.min(x,X),maxx=Math.max(x,X),miny=Math.min(y,Y),maxy=Math.max(y,Y);
  const x0=rangeX(minx-EPS),x1=rangeX(maxx+EPS),y0=rangeY(miny-EPS),y1=rangeY(maxy+EPS);
  for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
   const tile=tiles[iy*NX+ix];if(!tile)continue;
   if(tile.full){if(clip(a,b,tile.box))return true;continue;}
   const e=tile.edges,t=tile.box,sx0=micro(minx-EPS,t[0]),sx1=micro(maxx+EPS,t[0]),sy0=micro(miny-EPS,t[1]),sy1=micro(maxy+EPS,t[1]);
   for(let sy=sy0;sy<=sy1;sy++)for(let sx=sx0;sx<=sx1;sx++){const bin=tile.bins[sy*SUB+sx];if(bin)for(const i of bin)if(intersect(x,y,X,Y,e[i],e[i+1],e[i+2],e[i+3],minx,miny,maxx,maxy))return true;}
  }return false;
 }
 // The exact outline is still used for map display and point-in-land.
 // A sailed segment must also leave spatial clearance from every mapped
 // land edge. Work in a conservative local nautical-mile projection.
 function safeSegment(a,b,margin=SVALBARD_CLEARANCE_NM){
  if(segment(a,b))return true;
  if(!(margin>0))return false;
  const latMax=Math.max(Math.abs(a.lat),Math.abs(b.lat))+margin/60;
  const kx=60*Math.max(.01,Math.cos(latMax*Math.PI/180)),ky=60;
  const x=a.lon,y=a.lat,X=b.lon,Y=b.lat,dx=margin/kx,dy=margin/ky;
  const minx=Math.min(x,X)-dx,miny=Math.min(y,Y)-dy,maxx=Math.max(x,X)+dx,maxy=Math.max(y,Y)+dy;
  const bx=(X-x)*kx,by=(Y-y)*ky,m2=margin*margin;
  const pointSeg=(px,py,ax,ay,cx,cy)=>{const u=cx-ax,v=cy-ay,t=Math.max(0,Math.min(1,((px-ax)*u+(py-ay)*v)/Math.max(1e-30,u*u+v*v)));return (px-ax-t*u)**2+(py-ay-t*v)**2};
  function edge(ex,ey,fx,fy){
   if(Math.max(ex,fx)<minx||Math.min(ex,fx)>maxx||Math.max(ey,fy)<miny||Math.min(ey,fy)>maxy)return false;
   const ex0=(ex-x)*kx,ey0=(ey-y)*ky,fx0=(fx-x)*kx,fy0=(fy-y)*ky;
   return Math.min(pointSeg(ex0,ey0,0,0,bx,by),pointSeg(fx0,fy0,0,0,bx,by),pointSeg(0,0,ex0,ey0,fx0,fy0),pointSeg(bx,by,ex0,ey0,fx0,fy0))<=m2;
  }
  for(let iy=rangeY(miny);iy<=rangeY(maxy);iy++)for(let ix=rangeX(minx);ix<=rangeX(maxx);ix++){
   const tile=tiles[iy*NX+ix];if(!tile)continue;
   if(tile.full){const [l,d,r,u]=tile.box;if(edge(l,d,r,d)||edge(r,d,r,u)||edge(r,u,l,u)||edge(l,u,l,d))return true;continue;}
   const q=tile.edges,box=tile.box,sx0=micro(minx,box[0]),sx1=micro(maxx,box[0]),sy0=micro(miny,box[1]),sy1=micro(maxy,box[1]);
   for(let sy=sy0;sy<=sy1;sy++)for(let sx=sx0;sx<=sx1;sx++){const bin=tile.bins[sy*SUB+sx];if(bin)for(const i of bin)if(edge(q[i],q[i+1],q[i+2],q[i+3]))return true;}
  }
  return false;
 }
 return {point,segment:safeSegment,exactSegment:segment,polygons};
}
export function withSvalbardLand(base,detail){
 function point(p){return inRegion(p)?detail.point(p):base.point(p);}
 function segment(a,b){
  if(Math.abs(a.lon-b.lon)>180||apart(a,b))return base.segment(a,b);
  if(inRegion(a)&&inRegion(b))return detail.segment(a,b);
  const q=clip(a,b);if(!q)return base.segment(a,b);const [lo,hi]=q,m=lerp(a,b,lo),n=lerp(a,b,hi);
  return (lo>0&&base.segment(a,m))||detail.segment(m,n)||(hi<1&&base.segment(n,b));
 }
 function regionalHit(a,b){if(base.regionalHit(a,b))return true;if(Math.abs(a.lon-b.lon)>180||apart(a,b))return false;if(inRegion(a)&&inRegion(b))return detail.segment(a,b);const q=clip(a,b);return !!q&&detail.segment(lerp(a,b,q[0]),lerp(a,b,q[1]));}
 return {...base,point,segment,regionalHit,svalbard:true,patches:[...(base.patches??[{bounds:base.patchBounds,polygons:base.detailPolygons}]),{bounds:[...SVALBARD_BOUNDS],polygons:detail.polygons}]};
}
export async function loadSvalbardLand(fetcher=fetch,basePromise=null,render=true){
 const get=async url=>{const r=await fetcher(url);if(!r.ok)throw Error('Detaljna obala Svalbarda: '+r.status+' ('+url+')');return r.json();};
 const [base,manifest]=await Promise.all([basePromise??loadRegionalLand(fetcher),get('./svalbard-coast-71785-manifest.json')]);
 if(!Array.isArray(manifest.parts)||!manifest.parts.length||manifest.parts.some(p=>!/^svalbard-coast-71785-\d{2,3}\.json$/.test(p.file)))throw Error('Neispravan popis obale Svalbarda');
 const parts=await Promise.all(manifest.parts.map(async p=>{
  const packed=await get('./'+p.file);const gz=Uint8Array.from(atob(packed.data),c=>c.charCodeAt(0));
  const bytes=new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if(bytes.length!==p.bytes)throw Error('Nepotpuna obala Svalbarda');
  if(globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==p.sha256)throw Error('Oštećena obala Svalbarda');}
  return bytes;
 }));
 return withSvalbardLand(base,makeSvalbardIndex(decodeSvalbard(manifest,parts,render)));
}

// The dedicated worker and every child use the same immutable regional mask.
export async function loadPolarLand(fetcher=fetch,options={},render=false){
 const base=norwayRelevant(options.start,options.targets)?loadNorwayLand(fetcher,null,render):loadRegionalLand(fetcher);
 return loadSvalbardLand(fetcher,base,render);
}

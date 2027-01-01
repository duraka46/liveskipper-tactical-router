// Display only. The original, full-resolution land index remains untouched.
const R=Math.PI/180,norm=x=>((x+180)%360+360)%360-180;
const cos=lat=>Math.cos(lat*R);
const TILE=0.1;
function makeTiles(patch){
 const [west,south,east,north]=patch.bounds,nx=Math.round((east-west)/TILE),ny=Math.round((north-south)/TILE),cells=new Map();
 for(const p of patch.polygons){if(!p.tileBounds)return null;const [x,y]=p.tileBounds,ix=Math.round((x-west)/TILE),iy=Math.round((y-south)/TILE),id=iy*nx+ix;let list=cells.get(id);if(!list)cells.set(id,list=[]);list.push(p);}
 return {west,south,nx,ny,cells};
}
function visibleTiles(index,lo,hi,bot,top){
 if(!index)return null;const {west,south,nx,ny,cells}=index;
 const x0=Math.max(0,Math.floor((lo-west)/TILE)),x1=Math.min(nx-1,Math.floor((hi-west)/TILE)),y0=Math.max(0,Math.floor((bot-south)/TILE)),y1=Math.min(ny-1,Math.floor((top-south)/TILE));
 const a=[];if(x0>x1||y0>y1)return a;
 if((x1-x0+1)*(y1-y0+1)>cells.size){for(const [id,list] of cells){const x=id%nx,y=Math.floor(id/nx);if(x>=x0&&x<=x1&&y>=y0&&y<=y1)a.push(...list);}}
 else for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const list=cells.get(y*nx+x);if(list)a.push(...list);}
 return a;
}
// Limit visual detail only below subpixel resolution; no geometric data are changed.
function fillRing(c,ring,X,Y,tol2){let px=X(ring[0][0]),py=Y(ring[0][1]);c.moveTo(px,py);for(let i=1;i<ring.length-1;i++){const p=ring[i],x=X(p[0]),y=Y(p[1]);if((x-px)**2+(y-py)**2<tol2)continue;c.lineTo(x,y);px=x;py=y;}c.closePath();}
function shoreRing(c,ring,X,Y,b,tol2){const [w,s,e,n]=b;let ongoing=false,px=0,py=0,lastX=0,lastY=0;
 const flush=()=>{if(ongoing&&(px!==lastX||py!==lastY))c.lineTo(lastX,lastY);ongoing=false;};
 for(let i=1;i<ring.length;i++){const a=ring[i-1],z=ring[i],ax=a[0],ay=a[1],bx=z[0],by=z[1];
  if((ax===bx&&(ax===w||ax===e))||(ay===by&&(ay===s||ay===n))){flush();continue;}
  if(!ongoing){px=X(ax);py=Y(ay);c.moveTo(px,py);ongoing=true;}
  lastX=X(bx);lastY=Y(by);if((lastX-px)**2+(lastY-py)**2>=tol2){c.lineTo(lastX,lastY);px=lastX;py=lastY;}
 }flush();
}
export function createPolarCoastPainter(createCanvas=()=>document.createElement('canvas')){
 const canvas=createCanvas(),c=canvas.getContext('2d');let cache=null,indexedLand=null,indices=new Map(),renders=0,reuses=0,stats=null;
 function build(land,center,scale,W,H){
  const px=scale*cos(center.lat),marginX=Math.min(240,Math.ceil(W*.23)),marginY=Math.min(180,Math.ceil(H*.23));
  const w=Math.ceil(W+2*marginX),h=Math.ceil(H+2*marginY);canvas.width=w;canvas.height=h;
  const patches=land.patches??[{bounds:land.patchBounds,polygons:land.detailPolygons}];
  if(indexedLand!==land){indices=new Map(patches.map(p=>[p,['7,74,35,81.2','105.5,-6.5,108.5,-4.5','-94,-3,-88,2','7.2,38.2,10.5,43.3'].includes(p.bounds.join(','))?makeTiles(p):null]));indexedLand=land;}
  const xLon=lon=>w/2+norm(lon-center.lon)*px,Y=lat=>h/2-(lat-center.lat)*scale;
  const rect=([west,south,east,north])=>[xLon((west+east)/2)-(east-west)*px/2,Y(north),(east-west)*px,(north-south)*scale];
  const lo=center.lon-w/(2*px),hi=center.lon+w/(2*px),bot=center.lat-h/(2*scale),top=center.lat+h/(2*scale);
  stats={visited:0,drawn:0,vertices:0};c.fillStyle='#35464a';c.strokeStyle='#819994';c.lineWidth=.65;
  function paint(polygons,detailBounds=null,tiled=false){
   // At close zoom every original vertex is retained. The tiny tolerance
   // at overview scales cannot affect any routing or collision check.
   const tol2=tiled&&scale<2500?.25**2:0;
   for(const p of polygons){stats.visited++;const b=p.box,y1=Y(b[3]),y2=Y(b[1]);if(y2<0||y1>h)continue;const m=(b[0]+b[2])/2,xm=xLon(m),half=(b[2]-b[0])*px/2;if(xm+half<0||xm-half>w)continue;
    if(p.tileBounds&&half<.16&&y2-y1<.32)continue;
    stats.drawn++;const X=lon=>xm+(lon-m)*px;c.beginPath();for(const ring of p.rings){stats.vertices+=ring.length;fillRing(c,ring,X,Y,tol2);}c.fill('evenodd');
    if(!detailBounds){c.stroke();continue;}
    const bounds=p.tileBounds??detailBounds;c.beginPath();for(const ring of p.rings)shoreRing(c,ring,X,Y,bounds,tol2);c.stroke();
   }
  }
  c.save();c.beginPath();c.rect(0,0,w,h);for(const p of patches)c.rect(...rect(p.bounds));c.clip('evenodd');paint(land.polygons);c.restore();
  for(const p of patches){const r=rect(p.bounds);if(r[0]>w||r[1]>h||r[0]+r[2]<0||r[1]+r[3]<0)continue;const index=indices.get(p),polys=index?visibleTiles(index,lo,hi,bot,top):p.polygons;c.save();c.beginPath();c.rect(...r);c.clip();paint(polys,p.bounds,!!index);c.restore();}
  cache={land,center:{...center},scale,w,h,px};renders++;
 }
 function paint(target,land,center,scale,W,H){
  const px=scale*cos(center.lat);if(!Number.isFinite(px)||px<=0||!W||!H)return false;
  // Avoid the wrap seam entirely, falling back to the original map there.
  const span=(W/2+Math.min(240,Math.ceil(W*.23)))/px;
  if(span>=90||center.lon-span<=-180||center.lon+span>=180)return false;
  const bounds=()=>{const rx=px/cache.px;return {rx,x:W/2+norm(cache.center.lon-center.lon)*px-cache.w*rx/2,y:H/2-(cache.center.lat-center.lat)*scale-cache.h/2};};
  let b=cache&&cache.land===land&&cache.scale===scale?bounds():null;
  if(!b||b.rx<.97||b.rx>1.03||b.x>0||b.y>0||b.x+cache.w*b.rx<W||b.y+cache.h<H){build(land,center,scale,W,H);b=bounds();}else reuses++;
  target.drawImage(canvas,b.x,b.y,cache.w*b.rx,cache.h);return true;
 }
 return {paint,clear(){cache=null;indexedLand=null;indices=new Map();},stats(){return {renders,reuses,...stats};}};
}

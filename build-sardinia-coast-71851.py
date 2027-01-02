"""OSM split land polygons, ODbL 1.0, local Corsica and Sardinia patch.
No geographic simplification. Requires GDAL/OGR with GEOS. The input is
a spatial extract of the split WGS84 land_polygons.shp (source date in
the original README). All tiles are exact clipped union geometry.
"""
import argparse, base64, json, hashlib, gzip
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('out',type=Path);p.add_argument('--source-date',required=True);a=p.parse_args()
W,S,E,N=7.2,38.2,10.5,43.3
STEP=.1; NX=33; NY=51; PREC=100_000_000
out=a.out;out.mkdir(exist_ok=True,parents=True)
def polys(g):
 if not g or g.IsEmpty():return
 name=g.GetGeometryName()
 if name=='POLYGON':
  if g.GetArea()>0:yield g.Clone()
 elif name in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
  for i in range(g.GetGeometryCount()):yield from polys(g.GetGeometryRef(i))
def rect(w,s,e,n):
 ring=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in [(w,s),(e,s),(e,n),(w,n),(w,s)]:ring.AddPoint_2D(x,y)
 poly=ogr.Geometry(ogr.wkbPolygon);poly.AddGeometry(ring);return poly
ds=ogr.Open(a.source);layer=ds.GetLayer(0);layer.SetSpatialFilterRect(W,S,E,N);region=rect(W,S,E,N)
raw=ogr.Geometry(ogr.wkbMultiPolygon)
for f in layer:
 g=f.GetGeometryRef().Clone()
 if not g.IsValid():g=g.MakeValid()
 for q in polys(g.Intersection(region)):raw.AddGeometry(q)
assert raw.GetGeometryCount()
land=raw.UnionCascaded()
if not land.IsValid():land=land.MakeValid()
ls=[(g.GetEnvelope(),g) for g in polys(land)]
if __import__('os').environ.get('SARDINIA_REFERENCE_WKB'):Path(__import__('os').environ['SARDINIA_REFERENCE_WKB']).write_bytes(bytes(land.ExportToWkb()))
print('raw',raw.GetGeometryCount(),'union polygons',len(ls),'area',land.GetArea(),flush=True)
def u(n):
 assert n>=0
 b=bytearray()
 while n>=128:b.append((n&127)|128);n>>=7
 b.append(n);return b
def s(n):return u(2*n if n>=0 else -2*n-1)
def enc_tile(parts,west,south):
 b=bytearray();b+=u(len(parts));v=0
 for f in parts:
  b+=u(f.GetGeometryCount())
  for i in range(f.GetGeometryCount()):
   r=f.GetGeometryRef(i);coords=[(round(r.GetX(j)*PREC),round(r.GetY(j)*PREC)) for j in range(r.GetPointCount())]
   # Round only to 1e-8 degrees, retaining every source vertex.
   assert len(coords)>=4 and coords[0]==coords[-1]
   b+=u(len(coords));x=round(west*PREC);y=round(south*PREC)
   for xx,yy in coords:b+=s(xx-x)+s(yy-y);x,y=xx,yy
   v+=len(coords)
 return b,v,len(parts)
chunks=[];current=[];size=0;vertices=features=full=0;tiles=[]
for iy in range(NY):
 for ix in range(NX):
  west=round(W+ix*STEP,8);south=round(S+iy*STEP,8);east=round(west+STEP,8);north=round(south+STEP,8)
  close=[g for (xmin,xmax,ymin,ymax),g in ls if xmax>=west and xmin<=east and ymax>=south and ymin<=north]
  if not close:continue
  tile=rect(west,south,east,north);parts=[]
  for g in close:
   if g.Intersects(tile):parts.extend(polys(g.Intersection(tile)))
  if not parts:continue
  cid=iy*NX+ix
  if len(parts)==1 and parts[0].Equals(tile):record=u(cid)+u(1);full+=1
  else:
   enc,v,f=enc_tile(parts,west,south);vertices+=v;features+=f;record=u(cid)+u(2)+enc
  if size+len(record)>150_000 and current:chunks.append(current);current=[];size=0
  current.append(record);size+=len(record);tiles.append(cid)
if current:chunks.append(current)
manifest={'format':'coast-tile-varint-1e8-gzip-v1','source':'OpenStreetMap contributors; OSM land polygons, ODbL 1.0','source_date':a.source_date,'source_url':'https://osmdata.openstreetmap.de/data/land-polygons.html','bbox':[W,S,E,N],'step':STEP,'nx':NX,'ny':NY,'tiles':len(tiles),'full':full,'features':features,'vertices':vertices,'islands_and_land_polygons':len(ls),'parts':[]}
for i,records in enumerate(chunks):
 name=f'sardinia-coast-71851-{i:02}.json';payload=bytes(u(len(records))+b''.join(records));(out/name).write_text(json.dumps({'data':base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0)).decode()},separators=(',',':'))+'\n');manifest['parts'].append({'file':name,'records':len(records),'bytes':len(payload),'sha256':hashlib.sha256(payload).hexdigest()})
(out/'sardinia-coast-71851-manifest.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
print(json.dumps(manifest),flush=True)

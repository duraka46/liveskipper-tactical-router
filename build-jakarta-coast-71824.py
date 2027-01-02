"""Extract OSM land polygons (ODbL) in the Jakarta approach, with no geographic simplification.
Source https://osmdata.openstreetmap.de/data/land-polygons.html
Download split WGS84 zip, extract .shp/.shx; dependencies shapely and pyshp.
"""
import argparse, base64, json, math, hashlib, gzip
from pathlib import Path
from shapely import box, clip_by_rect, set_precision, union_all, make_valid, from_wkb
from shapely.geometry import shape, mapping
from shapely.strtree import STRtree
import shapefile
p=argparse.ArgumentParser();p.add_argument('shp');p.add_argument('out',type=Path);p.add_argument('--source-date',required=True);a=p.parse_args()
W,S,E,N=105.5,-6.5,108.5,-4.5
STEP=.1; NX=30; NY=20; PREC=100_000_000
region=box(W,S,E,N);out=a.out;out.mkdir(exist_ok=True,parents=True)
def polygons(g):
 if g.geom_type=='Polygon':
  if not g.is_empty and g.area>0:yield g
 elif hasattr(g,'geoms'):
  for sub in g.geoms:yield from polygons(sub)
raw=[]
if a.shp.endswith('.wkb'):
 source=polygons(from_wkb(Path(a.shp).read_bytes()))
elif a.shp.endswith('.json') or a.shp.endswith('.geojson'):
 source=(shape(f['geometry']) for f in json.loads(Path(a.shp).read_text())['features'])
else:
 rd=shapefile.Reader(shp=a.shp,shx=str(Path(a.shp).with_suffix('.shx')))
 source=(shape(i.__geo_interface__) for i in rd.iterShapes(bbox=(W,S,E,N)))
for g in source:
 if not g.intersects(region):continue
 if not g.is_valid:g=make_valid(g)
 clipped=clip_by_rect(g,W,S,E,N)
 if not clipped.is_valid:clipped=make_valid(clipped)
 raw.extend(polygons(set_precision(clipped,1/PREC)))
print('source shapes',len(raw),flush=True)
assert raw
land=union_all(raw,grid_size=1/PREC);assert land.is_valid
ls=list(polygons(land));tree=STRtree(ls)
print('union polygons',len(ls),'area',land.area,flush=True)
def u(n):
 assert n>=0
 b=bytearray()
 while n>=128:b.append((n&127)|128);n>>=7
 b.append(n);return b
def s(n):return u(2*n if n>=0 else -2*n-1)
def tile_geo(g,west,south):
 b=bytearray();features=list(polygons(g));b+=u(len(features));v=0
 for f in features:
  rings=[f.exterior,*f.interiors];b+=u(len(rings))
  for r in rings:
   coords=list(r.coords);b+=u(len(coords));x=round(west*PREC);y=round(south*PREC)
   for xx,yy in coords:
    x1=round(xx*PREC);y1=round(yy*PREC);b+=s(x1-x)+s(y1-y);x,y=x1,y1
   v+=len(coords)
 return b,v,len(features)
chunks=[];current=[];size=0;vertices=features=full=0;tiles=[]
for iy in range(NY):
 for ix in range(NX):
  west=round(W+ix*STEP,8);south=round(S+iy*STEP,8);east=round(west+STEP,8);north=round(south+STEP,8);tile=box(west,south,east,north)
  idx=tree.query(tile,predicate='intersects')
  if not len(idx):continue
  q=union_all([ls[int(i)].intersection(tile) for i in idx],grid_size=1/PREC)
  parts=list(polygons(q))
  if not parts:continue
  q=union_all(parts,grid_size=1/PREC);assert q.is_valid
  cid=iy*NX+ix
  if q.equals(tile):record=u(cid)+u(1);full+=1
  else:
   enc,v,f=tile_geo(q,west,south);vertices+=v;features+=f;record=u(cid)+u(2)+enc
  if size+len(record)>170_000 and current:chunks.append(current);current=[];size=0
  current.append(record);size+=len(record);tiles.append(cid)
if current:chunks.append(current)
manifest={'format':'coast-tile-varint-1e8-gzip-v1','source':'OpenStreetMap contributors; OSM land polygons, ODbL 1.0','source_date':a.source_date,'bbox':[W,S,E,N],'step':STEP,'nx':NX,'ny':NY,'tiles':len(tiles),'full':full,'features':features,'vertices':vertices,'islands_and_land_polygons':len(ls),'parts':[]}
for i,records in enumerate(chunks):
 name=f'jakarta-coast-71824-{i:02}.json';payload=bytes(u(len(records))+b''.join(records));(out/name).write_text(json.dumps({'data':base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0)).decode()},separators=(',',':'))+'\n');manifest['parts'].append({'file':name,'records':len(records),'bytes':len(payload),'sha256':hashlib.sha256(payload).hexdigest()})
(out/'jakarta-coast-71824-manifest.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
(out.resolve().parent/'jakarta-reference.wkb').write_bytes(land.wkb)
print('manifest',json.dumps({k:v for k,v in manifest.items() if k!='parts'}),'parts',len(chunks),flush=True)

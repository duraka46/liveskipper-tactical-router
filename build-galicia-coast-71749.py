# Reproducible regional extraction from basemap-data-hires 2.0.0 (GSHHG 2.3.6).
# Source: https://pypi.org/project/basemap-data-hires/ ; LGPL-3.0-or-later.
# This derivative keeps the original full-resolution coordinate precision.
import argparse,json,struct
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,box,mapping,shape
from shapely import clip_by_rect,make_valid,union_all
p=argparse.ArgumentParser()
p.add_argument('source',type=Path,help='directory containing gshhs_f.dat and gshhsmeta_f.dat')
p.add_argument('output',type=Path)
args=p.parse_args()
bounds=(-11.0,41.0,-6.8,44.5)
west,south,east,north=bounds
polyclip=box(*bounds)
polys=[]
def polygons(g):
 if g.geom_type=='Polygon':
  if not g.is_empty and g.area>0:yield g
 elif hasattr(g,'geoms'):
  for x in g.geoms:yield from polygons(x)
with open(args.source/'gshhs_f.dat','rb') as binary,open(args.source/'gshhsmeta_f.dat') as meta:
 for line in meta:
  level,area,n,lo,hi,offset,size,*rest=line.split()
  if level!='1' or float(hi)<south or float(lo)>north:continue
  binary.seek(int(offset))
  arr=np.frombuffer(binary.read(int(size)),dtype='<f4').reshape(-1,2).astype('float64')
  if arr[:,0].max()<west or arr[:,0].min()>east:continue
  raw=Polygon(arr)
  region=clip_by_rect(raw,*bounds)
  valid=region if region.is_valid else make_valid(region)
  polys.extend(polygons(valid))
# Union only regional geometry and preserve all islands; no simplification.
region=union_all(polys)
if not region.is_valid:region=make_valid(region)
features=[]
for geom in polygons(region):
 features.append({'type':'Feature','properties':{'source':'GSHHG 2.3.6 full; basemap-data-hires 2.0.0'},'geometry':mapping(geom)})
result={'type':'FeatureCollection','bbox':list(bounds),'features':features,'source':'GSHHG 2.3.6 full-resolution land polygons via basemap-data-hires 2.0.0, LGPL-3.0-or-later'}
args.output.write_text(json.dumps(result,separators=(',',':'))+'\n')
print('features',len(features),'vertices',sum(len(r) for f in features for r in f['geometry']['coordinates']),'size',args.output.stat().st_size)

# SPDX-License-Identifier: LGPL-3.0-or-later
# Encode every vertex of the GSHHG regional extract, without simplification.
import json,base64,sys
d=json.load(open(sys.argv[1])); out=bytearray()
def varint(n):
 while n>=128:out.append((n&127)|128);n>>=7
 out.append(n)
def signed(n):varint(2*n if n>=0 else -2*n-1)
varint(len(d['features']))
vertices=0
for f in d['features']:
 rings=f['geometry']['coordinates'];varint(len(rings))
 for ring in rings:
  varint(len(ring));vertices+=len(ring);x=y=0
  for lon,lat in ring:
   a,b=round(lon*1e7),round(lat*1e7);signed(a-x);signed(b-y);x,y=a,b
q={'format':'delta-varint-1e7','bbox':d['bbox'],'features':len(d['features']),'vertices':vertices,'source':d['source'],'data':base64.b64encode(out).decode()}
open(sys.argv[2],'w').write(json.dumps(q,separators=(',',':'))+'\n')
print('encoded bytes',len(out),'base64 chars',len(q['data']))

#!/usr/bin/env python3
"""Read-only monitor: publishes fingerprints and format checks, never game code or boat data."""
import datetime as dt
import hashlib
import json
import re
import struct
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ORIGIN = 'https://www.liveskipper.com'
DATA = 'https://storage.googleapis.com/liveskipper-data/'
CATALOG = 'https://liveskipper-race-mmmd7dzuaa-od.a.run.app/api/races'
TESTED_WASM = '3e0f25dbbafad18bde4cd49963f971497ca3b2c89b28c12a8ec8a03de1bf36d5'
ROUTER_WASM = '1298875f290aff03839e41acd77cbf8b72ee4fc1d9add96d95751fc041c513eb'
MAX_FILE = 10*1024*1024
PATH = re.compile(r'/assets/[A-Za-z0-9._/-]+\.(?:m?js|wasm|css|json)\Z')
IMPORT = re.compile(r'''(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\bnew\s+URL\s*\(\s*)["']([^"'\n]+?)["']''')
ASSET = re.compile(r'''["'](/assets/[A-Za-z0-9._/-]+\.(?:m?js|wasm|css|json))["']''')
SLUG = re.compile(r'[a-z0-9][a-z0-9-]{0,119}\Z')
class FormatError(Exception): pass

def require(condition, label):
    if not condition: raise FormatError(label)

def now(): return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')

def sha(data): return hashlib.sha256(data).hexdigest()

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc != urllib.parse.urlsplit(req.full_url).netloc or not newurl.startswith('https://'):
            raise ValueError('Unexpected redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

OPENER = urllib.request.build_opener(SafeRedirect())
def fetch(url, limit=MAX_FILE):
    with OPENER.open(urllib.request.Request(url,headers={'User-Agent':'LiveSkipper-router-compatibility-monitor/1','Cache-Control':'no-cache','Accept-Encoding':'identity'}),timeout=10) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError('Response too large')
    return data

def get_json(url):
    try: return json.loads(fetch(url,2*1024*1024))
    except (ValueError,TypeError) as e: raise FormatError('Invalid JSON') from e

class Assets(HTMLParser):
    def __init__(self): super().__init__(); self.paths=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='script' and a.get('src'): self.paths.append(a['src'])
        if tag=='link' and a.get('href') and set((a.get('rel') or '').split()) & {'modulepreload','preload','stylesheet'}: self.paths.append(a['href'])

def asset_path(base,name):
    u=urllib.parse.urlsplit(urllib.parse.urljoin(ORIGIN+base,name))
    if u.scheme=='https' and u.netloc=='www.liveskipper.com' and not u.query and not u.fragment and PATH.fullmatch(u.path) and '..' not in u.path.split('/'):
        return u.path
    return None

def snapshot(read=fetch):
    html=read(ORIGIN+'/'); p=Assets(); p.feed(html.decode('utf-8')); queue={asset_path('/',x) for x in p.paths}-{None}; result={}; total=len(html)
    require(any(x.endswith('.js') for x in queue),'No public entry script found')
    while queue:
        require(len(result)<60,'Asset scan limit exceeded')
        path=min(queue); queue.remove(path)
        if path in result: continue
        raw=read(ORIGIN+path); total+=len(raw); require(total<=40*1024*1024,'Asset size budget exceeded')
        suffix=path.rsplit('.',1)[1]
        if suffix=='wasm': require(raw.startswith(b'\x00asm'),'Invalid WASM response')
        require(not raw.lstrip().lower().startswith((b'<!doctype html',b'<html')),'Asset returned HTML')
        result[path]={'sha256':sha(raw),'bytes':len(raw),'kind':suffix}
        if suffix in ('js','mjs'):
            js=raw.decode('utf-8'); queue.update(x for n in IMPORT.findall(js)+ASSET.findall(js) if (x:=asset_path(path,n)) and x not in result)
    require(any(x['kind']=='wasm' for x in result.values()),'No WASM discovered; inspect new loading mechanism')
    return {'html_sha256':sha(html),'assets':dict(sorted(result.items()))}

def diff(old,new):
    a=old['assets']; b=new['assets']; return {'added':sorted(b.keys()-a.keys()),'removed':sorted(a.keys()-b.keys()),'modified':sorted(k for k in a.keys()&b.keys() if a[k]['sha256']!=b[k]['sha256']),'html_changed':old['html_sha256']!=new['html_sha256']}

def num(x): return type(x) is int and x>=0

def gfs_manifest_path(latest):
    """Only the two publicly confirmed, run-relative manifest layouts."""
    run=latest.get('run_id')
    require(isinstance(run,str) and re.fullmatch(r'\d{10}',run),'GFS latest.json: run_id')
    path=latest.get('manifest_url')
    require(path in (f'runs/{run}/manifest.json',f'runs/{run}/manifest_384.json'),'GFS latest.json: manifest_url')
    if path.endswith('/manifest_384.json'):
        require(type(latest.get('forecast_max_hour')) is int and latest['forecast_max_hour']==384 and isinstance(latest.get('forecast_hours'),list),'GFS latest.json: 384h metadata')
    return path

def check_gfs(latest,m):
    path=gfs_manifest_path(latest); run=latest['run_id']
    require(m.get('run_id')==run and latest.get('schema_version')==m.get('schema_version')==1,'GFS schema/run')
    require(m.get('grid')=={'width':720,'height':361,'lat0':90,'lon0':-180,'dlat':-.5,'dlon':.5,'wrap_longitude':True},'GFS grid')
    enc=m.get('encoding',{}); exp={'format':'uint8_interleaved_uv','compression':'gzip','unit':'m/s','scale':.3,'offset':128,'raw_byte_length':519840}
    require(all(enc.get(k)==v for k,v in exp.items()),'GFS encoding')
    extended=path.endswith('/manifest_384.json')
    if extended:
        for key in ('init_time','published_at'):
            require(isinstance(latest.get(key),str) and latest[key]==m.get(key),'GFS latest/manifest '+key)
    steps=m.get('steps'); require(isinstance(steps,list) and len(steps)>=2 and len(steps)==latest.get('steps_count'),'GFS steps')
    init=dt.datetime.fromisoformat(m['init_time'].replace('Z','+00:00')); prev=-1; hours=[]
    for s in steps:
        hour=s.get('hour'); require(num(hour) and hour>prev and dt.datetime.fromisoformat(s['valid_time'].replace('Z','+00:00'))==init+dt.timedelta(hours=hour) and s.get('path')==f'runs/{run}/f{hour:03d}.bin','GFS step format'); prev=hour; hours.append(hour)
    if extended:
        require(isinstance(latest['forecast_hours'],list) and all(num(h) for h in latest['forecast_hours']) and latest['forecast_hours']==hours,'GFS forecast_hours')
    if extended:
        require(num(latest['forecast_max_hour']) and latest['forecast_max_hour']==hours[-1],'GFS forecast_max_hour')
    if extended:
        require(hours[0]==0 and hours[-1]==384,'GFS 384h range')
    if extended:
        require(all(num(s.get('compressed_bytes')) and s['compressed_bytes']>0 for s in steps) and num(latest.get('total_compressed_bytes')) and latest['total_compressed_bytes']==sum(s['compressed_bytes'] for s in steps),'GFS compressed sizes')
    return f'GFS grid / UV encoding / time sequence · {hours[-1]} h · {len(hours)} koraka'

def forecast():
    latest=get_json(DATA+'forecast/latest.json'); path=gfs_manifest_path(latest)
    return check_gfs(latest,get_json(DATA+'forecast/'+path))

def validate_state(s,race):
    require(s.get('race_id')==race and all(num(s.get(k)) for k in ('tick','fleet_tick','boat_count','delta_seq','roster_seq')) and s['fleet_tick']<=s['tick'] and s.get('fleet_url')==f"fleet_{s['fleet_tick']}.bin" and isinstance(s.get('recent_deltas'),list),'state.json format')
    prev=None
    for d in s['recent_deltas']:
        require(num(d.get('seq')) and num(d.get('tick')) and d['tick']<=s['tick'] and d['seq']<=s['delta_seq'] and d.get('url')==f"delta_{d['seq']}.bin" and (prev is None or d['seq']==prev['seq']+1 and d['tick']>=prev['tick']),'state.json delta sequence'); prev=d
    require(prev is None or prev['seq']==s['delta_seq'],'Missing latest delta')

def validate_roster(r,race):
    require(r.get('race_id')==race and num(r.get('roster_seq')) and isinstance(r.get('boats'),list),'roster.json format')
    slots=set()
    for b in r['boats']:
        require(num(b.get('slot')) and b['slot']<100000 and b['slot'] not in slots and isinstance(b.get('pseudo'),str) and isinstance(b.get('sail'),str) and num(b.get('next_gate_idx')) and num(b.get('last_order_tick')) and (b.get('finished_at_ms') is None or num(b['finished_at_ms'])),'roster boat format'); slots.add(b['slot'])

def header(raw,magic,stride,tick):
    require(len(raw)>=16 and raw[:4]==magic,'Unknown binary header'); t,n=struct.unpack_from('<QI',raw,4)
    require(t==tick and n<=100000 and len(raw)==16+n*stride,'Binary length / tick')

def sample_race():
    candidates=[]
    try:
        catalog=get_json(CATALOG)
        active=[]
        for item in catalog.get('races',[]):
            c=item.get('course',{}); rid=c.get('race_id','')
            if c.get('visibility') not in ('official','public') or c.get('is_challenge') or c.get('status') not in ('open','running','active','started','closing') or not SLUG.fullmatch(rid): continue
            start=dt.datetime.fromisoformat(c['start_time'].replace('Z','+00:00'))
            if start<=dt.datetime.now(dt.timezone.utc): active.append((start,rid))
        candidates=[rid for _,rid in sorted(active,reverse=True)[:3]]
    except Exception: pass
    candidates+=['la-route-du-pere-noel-etape-2','friday-race-1-s1','world-tour-leg-1-lorient-mindelo']
    # The public listing may be temporarily unavailable; use recent public samples as fallback.
    for race in dict.fromkeys(candidates[:6]):
        base=DATA+'races/'+race+'/'
        try: s=get_json(base+'state.json')
        except (urllib.error.URLError,TimeoutError): continue
        validate_state(s,race)
        validate_roster(get_json(base+'roster.json'),race)
        header(fetch(base+s['fleet_url'],2*1024*1024),b'LSF2',11,s['fleet_tick'])
        if not s['recent_deltas']: continue
        d=s['recent_deltas'][-1]; header(fetch(base+d['url'],2*1024*1024),b'LSD2',15,d['tick'])
        return race+' · state / roster / LSF2 / LSD2'
    raise RuntimeError('No available public race with delta sample')

def check(fn):
    try: return {'status':'ok','detail':fn()}
    except (FormatError,KeyError,TypeError,AttributeError,ValueError) as e: return {'status':'incompatible','detail':str(e)[:160]}
    except Exception as e: return {'status':'unavailable','detail':type(e).__name__}

def build(old,scan=snapshot,gfs=forecast,race=sample_race):
    stamp=now(); report={'version':1,'checked_at':stamp,'last_good_at':old.get('last_good_at'),'snapshot':old.get('snapshot'),'events':old.get('events',[])[:10], 'assets_status':'unavailable','checks':{},'polar_sample':{'tested_sha256':TESTED_WASM,'router_reference_sha256':ROUTER_WASM,'samples':346080,'tested_date':'2026-12-22'}}
    try:
        new=scan(); prior=report['snapshot']; report.update(snapshot=new,last_good_at=stamp,assets_status='ok')
        if prior:
            delta=diff(prior,new)
            if any(delta.values()): report['events']=[{'id':sha((stamp+json.dumps(new,sort_keys=True)).encode()),'at':stamp,**delta}]+report['events'][:9]
    except Exception as e: report['assets_error']=type(e).__name__+': '+str(e)[:160] if isinstance(e,FormatError) else type(e).__name__
    report['checks']={'gfs':check(gfs),'public_race':check(race)}
    return report

def main(path):
    path=Path(path); old=json.loads(path.read_text()) if path.exists() else {}
    report=build(old); temp=path.with_suffix('.tmp'); temp.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n'); temp.replace(path)
    print('Assets:',report['assets_status'],len((report['snapshot'] or {}).get('assets',{})),'checks:',report['checks'])

if __name__=='__main__': main(sys.argv[1])

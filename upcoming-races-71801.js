/* Official public race catalogue and expiring started-course archive. No solver changes. */
(function(root){
 'use strict';
 const API='https://liveskipper-race-mmmd7dzuaa-od.a.run.app/api/races';
 const MIRROR='https://raw.githubusercontent.com/duraka46/liveskipper-tactical-router/race-catalog-data/race-catalog.json';
 const SEED='race-catalog.json';
 const STALE_MS=8*60*60*1000;
 const REFRESH_MS=6*60*60*1000;
 const ARCHIVE_MS=60*86400000, CACHE_KEY='ls-course-catalog-cache-71795';
 const FUTURE=new Set(['open','scheduled','upcoming','published']);
 const STARTED=new Set([...FUTURE,'started','running','active','in_progress','closed','finished','completed','ended']);
 const START_KEY='ls-alert-race-start-71756';
 const CHALLENGE_ID='defi-marseille-carthage';
 const ships={1:['lskmono','LSK Mono'],2:['imoca2018','Imoca 2018'],3:[null,'Figaro Beneteau 2'],4:['class40','Class40'],5:['vor65','VOR65'],6:[null,'Pogo 3'],7:['soloceans','SolOceans'],8:[null,'MW680F'],9:[null,'Multi50'],10:['mod70','MOD70'],11:[null,'LSK Maxi-Trimaran XXL'],12:['foilmax','Foil MAX'],13:[null,'AC72'],14:[null,'Multi 6.4m'],15:['tallship','Tall Ship'],16:['naish','Naish Windsurf'],17:['xmaswhale','Xmas Whale']};
 const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
 const point=p=>({lat:p.lat,lon:p.lon});
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(id);
 const dateTimeLocal=t=>{const d=new Date(t);return new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,19)};

 function normalize(row,now=Date.now(),includeStarted=false){
  const c=row?.course??row;
  if(!c||!validId(c.race_id)||typeof c.name!=='string'||!c.name.trim())return null;
  const challenge=c.is_challenge===true;
  if(challenge&&(c.race_id!==CHALLENGE_ID||!['official','public'].includes(c.visibility)))return null;
  if(c.visibility&& !['official','public'].includes(c.visibility))return null;
  const instantChallenge=challenge&&c.start_time==null;
  if(!instantChallenge&&(typeof c.start_time!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/i.test(c.start_time)))return null;
  const startTime=instantChallenge?null:Date.parse(c.start_time),started=!challenge&&startTime<=now;
  const endTime=challenge&&typeof c.end_time==='string'&&/(?:Z|[+-]\d\d:\d\d)$/i.test(c.end_time)?Date.parse(c.end_time):null;
  if((!instantChallenge&&!Number.isFinite(startTime))||(challenge&&(!Number.isFinite(endTime)||endTime<=now||startTime!==null&&startTime>=endTime))||(started&&(!includeStarted||now-startTime>=ARCHIVE_MS))||!validPoint(c.start)||!Array.isArray(c.gates)||!c.gates.length||c.gates.length>100)return null;
  if(c.status&& !(started?STARTED:FUTURE).has(c.status))return null;
  const gates=[];
  for(const [i,g] of c.gates.entries()){
   const last=i===c.gates.length-1;
   if(!g||g.kind!==(last?'finish':'gate')||!validPoint(g.a)||!validPoint(g.b)||(g.a.lat===g.b.lat&&g.a.lon===g.b.lon))return null;
   // Official endpoint order, full decimals and mark order are preserved.
   gates.push({type:'gate',role:last?'finish':'via',passMode:'line',name:typeof g.name==='string'?g.name.slice(0,180):'',a:point(g.a),b:point(g.b)});
  }
  const boatId=Number.isInteger(c.boat_id)?c.boat_id:null;
  const [boat,boatName]=ships[boatId]??[null,'Nepoznata klasa'];
  const factor=c.simulation_speed??1,supported=!!boat&&Number.isFinite(factor)&&factor>=.1&&factor<=100;
  return {id:c.race_id,name:c.name.trim().slice(0,180),startTime,start:point(c.start),radius:Number.isFinite(c.start.radius_nm)?c.start.radius_nm:null,boatId,boat,boatName,factor,supported,gates,status:c.status||'open',visibility:c.visibility||'public',...(challenge?{challenge:true,endTime}: {})};
 }
 const sorted=rows=>[...rows].sort((a,b)=>a.startTime-b.startTime||a.name.localeCompare(b.name));
 const keep=(r,now)=>r?.challenge===true?Number.isFinite(r.endTime)&&r.endTime>now:Number.isFinite(r?.startTime)&&r.startTime>now-ARCHIVE_MS;
 const futureRow=(r,now)=>r.challenge===true||r.startTime>now;
 function catalogueRows(data,now=Date.now(),includeStarted=true){
  if(!Array.isArray(data?.races))throw Error('Neočekivan format kataloga.');
  const found=new Map();for(const row of data.races){const r=normalize(row,now,includeStarted);if(r)found.set(r.id,r);}
  return sorted(found.values());
 }
 const upcoming=(data,now=Date.now())=>catalogueRows(data,now,false);
 // Use only the authoritative list for future entries. Supplement started
 // entries using previously public definitions, never overriding more recent
 // coordinates, a rescheduled race or a currently withdrawn course.
 function mergeRows(primary,other=[],now=Date.now(),blocked=new Set(),challengeFallback=false){
  const found=new Map();
  for(const r of primary)if(keep(r,now)&&!blocked.has(r.id))found.set(r.id,r);
  for(const r of other)if(keep(r,now)&&(r.challenge===true?challengeFallback:r.startTime<=now)&&!blocked.has(r.id)&&!found.has(r.id))found.set(r.id,r);
  return sorted(found.values());
 }
 function rawCourse(r){return {course:{race_id:r.id,name:r.name,boat_id:r.boatId,status:r.status,visibility:r.visibility,is_challenge:r.challenge===true,...(r.startTime===null?{}:{start_time:new Date(r.startTime).toISOString()}),...(r.challenge?{end_time:new Date(r.endTime).toISOString()}:{}),simulation_speed:r.factor,start:{...r.start,radius_nm:r.radius},gates:r.gates.map(g=>({kind:g.role==='finish'?'finish':'gate',name:g.name,a:point(g.a),b:point(g.b)}))}};}
 function readCache(storage,now=Date.now()){try{const x=JSON.parse(storage?.getItem(CACHE_KEY)||'null');return x?.version===1?catalogueRows(x,now):[];}catch{return [];}}
 function writeCache(storage,rows,now=Date.now()){try{storage?.setItem(CACHE_KEY,JSON.stringify({version:1,races:rows.filter(r=>keep(r,now)).map(rawCourse)}));}catch{}}
 function raceId(r){return 'ls-course-'+r.id}
 function caption(r,now=Date.now()){return r.challenge?'Ponovljivi challenge · polazak po izboru. Provjeri stvarnu poziciju broda.':r.startTime<=now?'Učitaj stvarnu poziciju broda i ukloni već prođene gateove.':r.startTime-now>7*86400000?'Start izvan trenutačnog horizonta GFS-a.':'Provjeri položaj broda prije starta.'}
 function snapshot(r,now=Date.now()){
  if(!r?.supported||!validId(r.id)||!keep(r,now)||!validPoint(r.start)||!Array.isArray(r.gates)||!r.gates.length)throw Error('Regata više nije dostupna ili klasa nije podržana.');
  const started=!r.challenge&&r.startTime<=now,departure=r.challenge?Math.max(now,r.startTime??now):started?now:r.startTime;
  // A started course is restored with exact marks but WITHOUT a fabricated
  // boat fix or an obsolete departure from the official start zone.
  const fields={sLat:started?'':String(r.start.lat),sLon:started?'':String(r.start.lon),boat:r.boat,sailChoice:'auto',simulationSpeed:String(r.factor),departure:dateTimeLocal(departure),quality:'adaptive',step:'15',horizon:'72',avoid:true,monitorAlerts:true,routeStrategy:'race'};
  return {physicsVersion:716,fields,points:r.gates.map(g=>({...g,a:point(g.a),b:point(g.b)})),center:point(r.start),scale:44,instantDeparture:started||r.challenge===true&&departure===now,routeOptions:[],activeRoute:-1,routeForecast:null,routeStale:false};
 }
 function seed(storage,r,now=Date.now()){
  const id=raceId(r),prefix='lsrace:'+id+':',key=prefix+'ls-snapshot-51',startKey=prefix+START_KEY;
  if(storage.getItem(key)!==null)return id; // never overwrite an already prepared race
  const snap=snapshot(r,now),existingStart=storage.getItem(startKey);
  try{
   storage.setItem(key,JSON.stringify(snap));
   if(existingStart===null&&!r.challenge)storage.setItem(startKey,JSON.stringify({time:r.startTime,source:'manual'}));
  }catch(e){try{storage.removeItem(key);if(existingStart===null)storage.removeItem(startKey)}catch{}throw e;}
  return id;
 }
 async function json(fetcher,url,timeout=5000){
  const c=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=c?setTimeout(()=>c.abort(),timeout):null;
  try{const r=await fetcher(url,{cache:'no-store',credentials:'omit',...(c?{signal:c.signal}:{})});if(!r.ok)throw Error('HTTP '+r.status);return await r.json();}
  finally{if(timer!==null)clearTimeout(timer)}
 }
 function sourceRows(data,now,source,checkedAt){
  const rows=catalogueRows(data,now),valid=new Set(rows.map(r=>r.id)),blocked=new Set();
  for(const item of data.races){const c=item?.course??item;if(validId(c?.race_id)&&!valid.has(c.race_id))blocked.add(c.race_id);}
  return {rows,source,checkedAt,blocked};
 }
 function readMirror(data,now,source){
  if(data?.source!=='LiveSkipper API'||typeof data.checked_at!=='string')throw Error('Neispravan format sinkroniziranog kataloga.');
  const checkedAt=Date.parse(data.checked_at);
  if(!Number.isFinite(checkedAt)||checkedAt>now+5*60000)throw Error('Neispravno vrijeme sinkronizacije.');
  return sourceRows(data,now,source,checkedAt);
 }
 async function fetchCatalog(fetcher,now=Date.now(),cached=[]){
  // Fetch archived public definitions even if the live API is reachable:
  // a race may have disappeared from the latest list after starting.
  const [live,mirror,seedData]=await Promise.all([
   json(fetcher,API).then(d=>{if(!Array.isArray(d?.races)||!d.races.length)throw Error('Prazan odgovor API-ja.');return sourceRows(d,now,'LiveSkipper API',now)}).catch(()=>null),
   json(fetcher,MIRROR,7000).then(d=>readMirror(d,now,'LiveSkipper · sinkronizirani katalog')).catch(()=>null),
   json(fetcher,SEED).then(d=>readMirror(d,now,'LiveSkipper · spremljeni katalog')).catch(()=>null)
  ]);
  const primary=live||mirror||seedData;if(!primary)throw Error('Nije moguće potvrditi aktualne najave. Pokušaj ponovno ili uvezi službeni JSON.');
  const rest=[mirror,seedData].filter(x=>x&&x!==primary).flatMap(x=>x.rows);
  return {...primary,rows:mergeRows(primary.rows,[...rest,...cached],now,primary.blocked,!live)};
 }
 function mount({document,fetcher,prepare,exists,storage}){
  const button=document.getElementById('upcomingButton'),dialog=document.getElementById('upcomingDialog'),list=document.getElementById('upcomingList'),status=document.getElementById('upcomingStatus'),refresh=document.getElementById('upcomingRefresh'),file=document.getElementById('upcomingFile'),futureTab=document.getElementById('upcomingTab'),archiveTab=document.getElementById('archiveTab');
  let rows=readCache(storage),last=null,checkedAt=null,source='',busy=false,failure='',view='future';
  writeCache(storage,rows);
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
  const prune=now=>{const keepRows=rows.filter(r=>keep(r,now));if(keepRows.length!==rows.length){rows=keepRows;writeCache(storage,rows,now);}};
  function render(){
   const now=Date.now();prune(now);
   const future=rows.filter(r=>futureRow(r,now)),archive=rows.filter(r=>!futureRow(r,now)).sort((a,b)=>b.startTime-a.startTime||a.name.localeCompare(b.name));
   const stale=checkedAt===null||now-checkedAt>=STALE_MS,visible=view==='future'?future:archive;
   button.textContent='Nadolazeće'+((last!==null||rows.length)?' · '+future.length:'');
   futureTab.textContent='Nadolazeće · '+future.length;archiveTab.textContent='Započete / arhiva · '+archive.length;
   futureTab.setAttribute('aria-pressed',String(view==='future'));archiveTab.setAttribute('aria-pressed',String(view==='archive'));
   if(busy)status.textContent='Dohvaćam objavljene regate…';
   else if(failure)status.textContent=failure+(rows.length?' Prikazan je zadnji učitani popis.':'');
   else status.textContent=last===null?(rows.length?'Spremljeni katalog · provjera u tijeku':'Učitavanje kataloga…'):source+' · provjereno '+new Date(checkedAt).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+(stale?' · moguća zastarjelost':'');
   list.replaceChildren();
   if(!visible.length){list.append(el('div','upcoming-empty',busy?'Učitavanje…':view==='archive'?'Nema spremljenih regata startanih u posljednjih 60 dana.':(failure||stale)?'Nije moguće potvrditi aktualne najave. Osvježi katalog.':'Nema najavljenih regata koje još nisu startale.'));return;}
   for(const r of visible){
    const row=el('article','upcoming-row'),info=el('div','upcoming-info'),name=el('strong','',r.name),started=!r.challenge&&r.startTime<=now;
    const time=r.challenge?'Challenge · do '+new Date(r.endTime).toLocaleDateString('hr-HR'):new Date(r.startTime).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
    info.append(name,el('small','upcoming-meta', (started?'Startala ':'')+time+' · '+r.boatName+' · '+(r.gates.length-1)+' gateova + cilj'),el('small','upcoming-note',r.supported?caption(r,now):'Klasa još nije podržana u ruteru.'));
    const open=el('button','upcoming-open',exists(r)?'Otvori':r.challenge?'Postavi challenge':started?'Vrati regatu':'Postavi regatu');open.type='button';open.disabled=!r.supported;
    open.onclick=()=>{try{if(!keep(r,Date.now())){render();return;}prepare(r);dialog.close();}catch(e){failure=e.message;render();}};
    row.append(info,open);list.append(row);
   }
  }
  async function load(force=false){
   if(busy||(!force&&last!==null&&Date.now()-last<REFRESH_MS))return;
   busy=true;failure='';refresh.disabled=true;render();
   try{const data=await fetchCatalog(fetcher,Date.now(),rows);rows=data.rows;last=Date.now();checkedAt=data.checkedAt;source=data.source;writeCache(storage,rows,last);}
   catch(e){failure=e.message;}
   finally{busy=false;refresh.disabled=false;render();}
  }
  futureTab.addEventListener('click',()=>{view='future';render();});
  archiveTab.addEventListener('click',()=>{view='archive';render();});
  button.addEventListener('click',()=>{render();if(!dialog.open)dialog.showModal();void load();});
  document.getElementById('upcomingClose').addEventListener('click',()=>dialog.close());
  refresh.addEventListener('click',()=>void load(true));
  file.addEventListener('change',async()=>{try{const f=file.files?.[0];if(!f)return;if(f.size>5*1024*1024)throw Error('JSON je prevelik.');const now=Date.now(),data=sourceRows(JSON.parse(await f.text()),now,'Uvezeni službeni JSON',now);rows=mergeRows(data.rows,rows,now,data.blocked);last=now;checkedAt=last;source=data.source;failure='';writeCache(storage,rows,now);render();}catch(e){failure=e.message;render()}finally{file.value='';}});
  // Light catalogue refresh; no solver/worker calls. Expiry only removes
  // catalogue entries, never local race tab snapshots or route histories.
  const timer=setInterval(()=>{render();void load(true)},REFRESH_MS);
  let signature='';
  const expiryTimer=setInterval(()=>{const now=Date.now(),s=rows.map(r=>r.id+':'+(!keep(r,now)?'x':futureRow(r,now)?'f':'a')).join('|');if(s!==signature){signature=s;render()}},30000);
  void load(true);
  return {render,stop:()=>{clearInterval(timer);clearInterval(expiryTimer)}};
 }
 const api={API,MIRROR,SEED,STALE_MS,REFRESH_MS,ARCHIVE_MS,CACHE_KEY,normalize,upcoming,catalogueRows,mergeRows,readCache,writeCache,raceId,snapshot,seed,fetchCatalog,mount};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LSUpcomingRaces=api;
})(globalThis);

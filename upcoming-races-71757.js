/* Upcoming races: official public, read-only catalogue. No solver changes. */
(function(root){
 'use strict';
 const API='https://liveskipper-race-mmmd7dzuaa-od.a.run.app/api/races';
 const MIRROR='https://raw.githubusercontent.com/duraka46/liveskipper-tactical-router/race-catalog-data/race-catalog.json';
 const SEED='race-catalog.json';
 const STALE_MS=8*60*60*1000;
 const REFRESH_MS=6*60*60*1000;
 const START_KEY='ls-alert-race-start-71756';
 const ships={1:['lskmono','LSK Mono'],2:['imoca2018','Imoca 2018'],3:[null,'Figaro Beneteau 2'],4:['class40','Class40'],5:['vor65','VOR65'],6:[null,'Pogo 3'],7:[null,'SolOceans'],8:[null,'MW680F'],9:[null,'Multi50'],10:['mod70','MOD70'],11:[null,'LSK Maxi-Trimaran XXL'],12:['foilmax','Foil MAX'],13:[null,'AC72'],14:[null,'Multi 6.4m'],15:[null,'Tall Ship'],16:['naish','Naish Windsurf'],17:['xmaswhale','Xmas Whale']};
 const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
 const point=p=>({lat:p.lat,lon:p.lon});
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(id);
 const dateTimeLocal=t=>{const d=new Date(t);return new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,19)};
 function normalize(row,now=Date.now()){
  const c=row?.course??row;
  if(!c||!validId(c.race_id)||typeof c.name!=='string'||!c.name.trim()||c.is_challenge===true)return null;
  if(c.visibility&& !['official','public'].includes(c.visibility))return null;
  if(c.status&& !['open','scheduled','upcoming','published'].includes(c.status))return null;
  if(typeof c.start_time!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/i.test(c.start_time))return null;
  const startTime=Date.parse(c.start_time);
  if(!Number.isFinite(startTime)||startTime<=now||!validPoint(c.start)||!Array.isArray(c.gates)||!c.gates.length||c.gates.length>100)return null;
  const gates=[];
  for(const [i,g] of c.gates.entries()){
   const last=i===c.gates.length-1;
   if(!g||g.kind!==(last?'finish':'gate')||!validPoint(g.a)||!validPoint(g.b)||(g.a.lat===g.b.lat&&g.a.lon===g.b.lon))return null;
   // Preserve the supplied endpoint order exactly. Never reduce a gate to a point.
   gates.push({type:'gate',role:last?'finish':'via',passMode:'line',name:typeof g.name==='string'?g.name.slice(0,180):'',a:point(g.a),b:point(g.b)});
  }
  const [boat,boatName]=(Number.isInteger(c.boat_id)?ships[c.boat_id]:null)??[null,'Nepoznata klasa'];
  const factor=c.simulation_speed??1,supported=!!boat&&Number.isFinite(factor)&&factor>=.1&&factor<=100;
  return {id:c.race_id,name:c.name.trim().slice(0,180),startTime,start:point(c.start),radius:Number.isFinite(c.start.radius_nm)?c.start.radius_nm:null,boat,boatName,factor,supported,gates};
 }
 function upcoming(data,now=Date.now()){
  if(!Array.isArray(data?.races))throw Error('Neočekivan format kataloga.');
  const found=new Map();
  for(const row of data.races){const r=normalize(row,now);if(r)found.set(r.id,r);}
  return [...found.values()].sort((a,b)=>a.startTime-b.startTime||a.name.localeCompare(b.name));
 }
 function raceId(r){return 'ls-course-'+r.id}
 function caption(r,now=Date.now()){return r.startTime-now>7*86400000?'Start izvan trenutačnog horizonta GFS-a.':'Provjeri položaj broda prije starta.'}
 function snapshot(r,now=Date.now()){
  if(!r?.supported||!validId(r.id)||r.startTime<=now||!validPoint(r.start)||!Array.isArray(r.gates)||!r.gates.length)throw Error('Regata više nije dostupna za pripremu ili klasa nije podržana.');
  const fields={sLat:String(r.start.lat),sLon:String(r.start.lon),boat:r.boat,sailChoice:'auto',simulationSpeed:String(r.factor),departure:dateTimeLocal(r.startTime),quality:'adaptive',step:'15',horizon:'72',avoid:true,monitorAlerts:true,routeStrategy:'race'};
  return {physicsVersion:716,fields,points:r.gates.map(g=>({...g,a:point(g.a),b:point(g.b)})),center:point(r.start),scale:44,instantDeparture:false,routeOptions:[],activeRoute:-1,routeForecast:null,routeStale:false};
 }
 function seed(storage,r,now=Date.now()){
  const id=raceId(r),prefix='lsrace:'+id+':',key=prefix+'ls-snapshot-51',startKey=prefix+START_KEY;
  if(storage.getItem(key)!==null)return id; // never overwrite an already prepared race
  const snap=snapshot(r,now),existingStart=storage.getItem(startKey);
  try{
   storage.setItem(key,JSON.stringify(snap));
   if(existingStart===null)storage.setItem(startKey,JSON.stringify({time:r.startTime,source:'manual'}));
  }catch(e){try{storage.removeItem(key);if(existingStart===null)storage.removeItem(startKey)}catch{}throw e;}
  return id;
 }
 async function json(fetcher,url,timeout=5000){
  const c=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=c?setTimeout(()=>c.abort(),timeout):null;
  try{const r=await fetcher(url,{cache:'no-store',credentials:'omit',...(c?{signal:c.signal}:{})});if(!r.ok)throw Error('HTTP '+r.status);return await r.json();}
  finally{if(timer!==null)clearTimeout(timer)}
 }
 function readMirror(data,now,source){
  if(data?.source!=='LiveSkipper API'||typeof data.checked_at!=='string')throw Error('Neispravan format sinkroniziranog kataloga.');
  const checkedAt=Date.parse(data.checked_at);
  if(!Number.isFinite(checkedAt)||checkedAt>now+5*60000)throw Error('Neispravno vrijeme sinkronizacije.');
  return {rows:upcoming(data,now),source,checkedAt};
 }
 async function fetchCatalog(fetcher,now=Date.now()){
  // GitHub Pages cannot reliably perform cross-origin requests to the race API.
  // The isolated data branch is refreshed by a public, credential-free server job.
  try{
   const data=await json(fetcher,API);
   if(!Array.isArray(data?.races)||!data.races.length)throw Error('Prazan odgovor API-ja.');
   return {rows:upcoming(data,now),source:'LiveSkipper API',checkedAt:now};
  }catch{
   try{return readMirror(await json(fetcher,MIRROR,7000),now,'LiveSkipper · sinkronizirani katalog');}
   catch{
    try{return readMirror(await json(fetcher,SEED,5000),now,'LiveSkipper · spremljeni katalog');}
    catch{throw Error('Nije moguće potvrditi aktualne najave. Pokušaj ponovno ili uvezi službeni JSON.');}
   }
  }
 }
 function mount({document,fetcher,prepare,exists}){
  const button=document.getElementById('upcomingButton'),dialog=document.getElementById('upcomingDialog'),list=document.getElementById('upcomingList'),status=document.getElementById('upcomingStatus'),refresh=document.getElementById('upcomingRefresh'),file=document.getElementById('upcomingFile');
  let rows=[],last=null,checkedAt=null,source='',busy=false,failure='';
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
  function render(){
   const now=Date.now(),future=rows.filter(r=>r.startTime>now),stale=checkedAt===null||now-checkedAt>=STALE_MS;
   button.textContent='Nadolazeće'+(last!==null?' · '+future.length:'');
   if(busy)status.textContent='Dohvaćam objavljene regate…';
   else if(failure)status.textContent=failure+(last?' Prikazan je zadnji učitani popis.':'');
   else status.textContent=last===null?'Učitavanje kataloga…':source+' · provjereno '+new Date(checkedAt).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+future.length+' nadolazećih'+(stale?' · moguća zastarjelost':'');
   list.replaceChildren();
   if(!future.length){list.append(el('div','upcoming-empty',busy?'Učitavanje…':(failure||stale)?'Nije moguće potvrditi aktualne najave. Osvježi katalog.':'Nema najavljenih regata koje još nisu startale.'));return;}
   for(const r of future){
    const row=el('article','upcoming-row'),info=el('div','upcoming-info'),name=el('strong','',r.name);
    const time=new Date(r.startTime).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
    info.append(name,el('small','upcoming-meta',time+' · '+r.boatName+' · '+(r.gates.length-1)+' gateova + cilj'),el('small','upcoming-note',r.supported?caption(r,now):'Klasa još nije podržana u ruteru.'));
    const open=el('button','upcoming-open',exists(r)?'Otvori':'Postavi regatu');open.type='button';open.disabled=!r.supported;
    open.onclick=()=>{try{if(r.startTime<=Date.now()){render();return;}prepare(r);dialog.close();}catch(e){failure=e.message;render();}};
    row.append(info,open);list.append(row);
   }
  }
  async function load(force=false){
   if(busy||(!force&&last!==null&&Date.now()-last<REFRESH_MS))return;
   busy=true;failure='';refresh.disabled=true;render();
   try{const data=await fetchCatalog(fetcher);rows=data.rows;last=Date.now();checkedAt=data.checkedAt;source=data.source;}
   catch(e){failure=e.message;}
   finally{busy=false;refresh.disabled=false;render();}
  }
  button.addEventListener('click',()=>{render();if(!dialog.open)dialog.showModal();void load();});
  document.getElementById('upcomingClose').addEventListener('click',()=>dialog.close());
  refresh.addEventListener('click',()=>void load(true));
  file.addEventListener('change',async()=>{try{const f=file.files?.[0];if(!f)return;if(f.size>5*1024*1024)throw Error('JSON je prevelik.');rows=upcoming(JSON.parse(await f.text()));last=Date.now();checkedAt=last;source='Uvezeni službeni JSON';failure='';render();}catch(e){failure=e.message;render()}finally{file.value='';}});
  // One lightweight HTTP poll per six hours; no workers or routing computation.
  const timer=setInterval(()=>{render();void load(true)},REFRESH_MS);
  let futureCount=-1;
  const expiryTimer=setInterval(()=>{const n=rows.filter(r=>r.startTime>Date.now()).length;if(n!==futureCount){futureCount=n;render()}},30000);
  void load(true);
  return {render,stop:()=>{clearInterval(timer);clearInterval(expiryTimer)}};
 }
 const api={API,MIRROR,SEED,STALE_MS,REFRESH_MS,normalize,upcoming,raceId,snapshot,seed,fetchCatalog,mount};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LSUpcomingRaces=api;
})(globalThis);

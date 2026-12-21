import {LiveFleet,raceSlug,freshOwnFix} from './own-position-source-71769.js';
const KEY='ls-own-position-71769',SOURCE_KEY='ls-own-position-selection-71770',CATALOG='own-race-catalog-71769.json',MIRROR='https://raw.githubusercontent.com/duraka46/liveskipper-tactical-router/race-catalog-data/race-catalog.json';
const classes={1:'lskmono',2:'imoca2018',4:'class40',5:'vor65',10:'mod70',12:'foilmax',16:'naish',17:'xmaswhale'};
const validFix=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180&&Number.isSafeInteger(p.tick)&&p.tick>=1000000000&&p.tick<3000000000;
const clockText=t=>new Date(t*1000).toLocaleString('hr-HR',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
export function mountOwnPosition({storage,raceId,readInputs,isBusy,selectedClass,onChanged,doc=document,makeClient=id=>new LiveFleet(id),getFix=freshOwnFix,fetcher=(...args)=>fetch(...args)}){
 const $=id=>doc.getElementById(id);
 const btn=$('ownFix'),config=$('ownFixConfig'),catalog=$('ownFixCatalog'),race=$('ownFixRace'),nick=$('ownFixNick'),status=$('ownFixStatus'),manual=$('positionManual'),game=$('positionGame');
 const label=btn.textContent;let saved={},savedSource={};
 try{saved=JSON.parse(storage.getItem(KEY)||'{}')||{};savedSource=JSON.parse(storage.getItem(SOURCE_KEY)||'{}')||{}}catch{}
 const linked=raceId.startsWith('ls-course-')?raceSlug(raceId.slice(10)):null;
 race.value=linked||raceSlug(saved.race)||'';nick.value=typeof saved.nick==='string'?saved.nick:'';
 let mode=savedSource.mode==='game'?'game':'manual',fix=validFix(savedSource.fix)&&savedSource.fix.race===race.value&&savedSource.fix.nick===nick.value.trim()?savedSource.fix:null;
 let working=null,catalogue=new Map,catalogPromise=null;
 const message=s=>{status.textContent=s};
 function persist(){try{storage.setItem(KEY,JSON.stringify({race:raceSlug(race.value)||'',nick:nick.value.trim()}));storage.setItem(SOURCE_KEY,JSON.stringify({mode,fix}))}catch{}}
 function render(){const auto=mode==='game';manual.setAttribute('aria-pressed',String(!auto));game.setAttribute('aria-pressed',String(auto));$('manualPositionPanel').hidden=auto;$('manualDeparturePanel').hidden=auto;$('gamePositionPanel').hidden=!auto;$('gameDeparturePanel').hidden=!auto;$('gameLat').value=fix?fix.lat.toFixed(6):'';$('gameLon').value=fix?fix.lon.toFixed(6):'';$('gameTime').value=fix?clockText(fix.tick):'';}
 function stop(){if(working){working.controller.abort();working.client.close()}}
 function selectMode(next,{silent=false}={}){if(!['manual','game'].includes(next)||next===mode)return true;if(isBusy()&&!silent){message('Pričekaj završetak izračuna.');return false}if(next==='manual')stop();mode=next;persist();render();if(!silent)onChanged();if(mode==='game'&&!fix&&!working){message('Učitaj točne koordinate iz igre prije izračuna.');if(!race.value||!nick.value)config.open=true}return true}
 function configurationChanged(){stop();fix=null;persist();render();if(mode==='game')onChanged();message('Postavke broda promijenjene. Učitaj koordinate.')}
 function add(obj){for(const row of [...(obj?.races||[]),...(obj?.live_races||[])]){const c=row?.course??row;if(!raceSlug(c?.race_id)||typeof c.name!=='string'||c.is_challenge===true||c.visibility&&!['official','public'].includes(c.visibility))continue;catalogue.set(c.race_id,c)}}
 function populate(){const entries=[...catalogue.values()].sort((a,b)=>a.name.localeCompare(b.name));catalog.replaceChildren();for(const [name,value] of [['Odaberi regatu iz igre',''],...entries.map(c=>[c.name,c.race_id])]){const opt=doc.createElement('option');opt.value=value;opt.textContent=name;catalog.append(opt)}catalog.value=raceSlug(race.value)||'';if(!catalog.value)catalog.selectedIndex=0}
 function getCatalogue(){if(catalogPromise)return catalogPromise;catalogPromise=(async()=>{const load=async u=>{try{const r=await fetcher(u,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(6000)});return r.ok?await r.json():null}catch{return null}};add(await load(CATALOG));if(catalogue.size)populate();add(await load(MIRROR));if(catalogue.size)populate();return catalogue})().catch(()=>catalogue);return catalogPromise}
 config.addEventListener('toggle',()=>{if(config.open)void getCatalogue()});
 catalog.addEventListener('change',()=>{if(catalog.value)race.value=catalog.value;configurationChanged()});
 race.addEventListener('change',()=>{catalog.value=raceSlug(race.value)||'';configurationChanged()});nick.addEventListener('change',configurationChanged);
 manual.addEventListener('click',()=>selectMode('manual'));game.addEventListener('click',()=>selectMode('game'));
 async function go(){
  if(working){stop();message('Učitavanje prekinuto.');return}
  if(mode!=='game'&&!selectMode('game'))return;
  const id=raceSlug(race.value),name=nick.value.trim();
  if(!id||!name){config.open=true;void getCatalogue();message('Odaberi regatu i upiši točan nadimak.');return}
  if(isBusy()){message('Pričekaj završetak izračuna rute.');return}
  fix=null;persist();render();
  const before=readInputs(),controller=new AbortController(),client=makeClient(id);working={controller,client};btn.textContent='✕ Prekini učitavanje';race.disabled=nick.disabled=catalog.disabled=true;
  message('Tražim najnoviju potvrđenu poziciju…');
  try{
   const cat=await getCatalogue();if(controller.signal.aborted)throw Error('Učitavanje prekinuto.');
   const c=cat.get(id);if(c&&classes[c.boat_id]&&classes[c.boat_id]!==selectedClass())throw Error('Klasa broda ne odgovara odabranoj regati.');
   const p=await getFix(client,name,{signal:controller.signal,onStatus:message});
   if(controller.signal.aborted||mode!=='game')throw Error('Učitavanje prekinuto.');
   if(isBusy()||before!==readInputs())throw Error('Postavke su se promijenile. Ponovno učitaj koordinate.');
   if(!validFix(p))throw Error('Neispravne koordinate iz igre.');
   fix={lat:p.lat,lon:p.lon,tick:p.tick,race:id,nick:name,boat:selectedClass(),age:p.age};working=null;persist();render();config.open=false;onChanged();
   message('Očitano '+clockText(p.tick)+' · starost '+Math.ceil(p.age)+' s. Izračun koristi ovu poziciju.');
  }catch(e){message(e?.message||'Učitavanje nije uspjelo.')}
  finally{client.close();working=null;btn.textContent=label;race.disabled=nick.disabled=catalog.disabled=false}
 }
 function check(){if(mode==='manual')return null;if(working)throw Error('Pričekaj svježe očitanje iz igre ili odaberi Ručni unos.');if(!fix||fix.race!==raceSlug(race.value)||fix.nick!==nick.value.trim()||fix.boat!==selectedClass())throw Error('Nema potvrđene pozicije iz igre. Učitaj koordinate ili odaberi Ručni unos.');return {start:{lat:fix.lat,lon:fix.lon},departure:fix.tick*1000,source:'game',tick:fix.tick};}
 function activeStart(){if(mode==='manual')return null;try{return check().start}catch{return {lat:NaN,lon:NaN}}}
 btn.addEventListener('click',()=>{void go()});render();
 if(mode==='game')message(fix?'Posljednje očitanje '+clockText(fix.tick)+' · izračun koristi taj tick.':'Učitaj točne koordinate iz igre prije izračuna.');
 return {go,selectMode,check,activeStart,mode:()=>mode};
}

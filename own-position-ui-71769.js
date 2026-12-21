import {LiveFleet,raceSlug,freshOwnFix} from './own-position-source-71769.js';
const KEY='ls-own-position-71769',CATALOG='own-race-catalog-71769.json',MIRROR='https://raw.githubusercontent.com/duraka46/liveskipper-tactical-router/race-catalog-data/race-catalog.json';
const classes={1:'lskmono',2:'imoca2018',4:'class40',5:'vor65',10:'mod70',12:'foilmax',16:'naish',17:'xmaswhale'};
export function mountOwnPosition({storage,raceId,readInputs,applyFix,isBusy,selectedClass,doc=document,makeClient=id=>new LiveFleet(id),getFix=freshOwnFix,fetcher=(...args)=>fetch(...args)}){
 const $=id=>doc.getElementById(id);
 const btn=$('ownFix'),config=$('ownFixConfig'),catalog=$('ownFixCatalog'),race=$('ownFixRace'),nick=$('ownFixNick'),status=$('ownFixStatus');
 const label=btn.textContent;let saved={};try{saved=JSON.parse(storage.getItem(KEY)||'{}')||{}}catch{}
 const linked=raceId.startsWith('ls-course-')?raceSlug(raceId.slice(10)):null;
 race.value=linked||raceSlug(saved.race)||'';nick.value=typeof saved.nick==='string'?saved.nick:'';
 let working=null,catalogue=new Map,catalogPromise=null;
 const message=s=>{status.textContent=s};
 function persist(){try{storage.setItem(KEY,JSON.stringify({race:raceSlug(race.value)||'',nick:nick.value.trim()}))}catch{}}
 function add(obj){for(const row of [...(obj?.races||[]),...(obj?.live_races||[])]){const c=row?.course??row;if(!raceSlug(c?.race_id)||typeof c.name!=='string'||c.is_challenge===true||c.visibility&&!['official','public'].includes(c.visibility))continue;catalogue.set(c.race_id,c)}}
 function populate(){const entries=[...catalogue.values()].sort((a,b)=>a.name.localeCompare(b.name));catalog.replaceChildren();for(const [name,value] of [['Odaberi regatu iz igre',''],...entries.map(c=>[c.name,c.race_id])]){const opt=doc.createElement('option');opt.value=value;opt.textContent=name;catalog.append(opt)}catalog.value=raceSlug(race.value)||'';if(!catalog.value)catalog.selectedIndex=0}
 function getCatalogue(){if(catalogPromise)return catalogPromise;catalogPromise=(async()=>{const load=async u=>{try{const r=await fetcher(u,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(6000)});return r.ok?await r.json():null}catch{return null}};add(await load(CATALOG));if(catalogue.size)populate();add(await load(MIRROR));if(catalogue.size)populate();return catalogue})().catch(()=>catalogue);return catalogPromise}
 config.addEventListener('toggle',()=>{if(config.open)void getCatalogue()});
 catalog.addEventListener('change',()=>{if(catalog.value)race.value=catalog.value;persist()});
 race.addEventListener('change',()=>{catalog.value=raceSlug(race.value)||'';persist()});nick.addEventListener('change',persist);
 async function go(){
  if(working){working.controller.abort();working.client.close();message('Učitavanje prekinuto.');return}
  const id=raceSlug(race.value),name=nick.value.trim();
  if(!id||!name){config.open=true;void getCatalogue();message('Odaberi regatu i upiši točan nadimak.');return}
  if(isBusy()){message('Pričekaj završetak izračuna rute.');return}
  persist();const before=readInputs(),controller=new AbortController(),client=makeClient(id);working={controller,client};btn.textContent='✕ Prekini učitavanje';race.disabled=nick.disabled=catalog.disabled=true;
  message('Tražim najnoviju potvrđenu poziciju…');
  try{
   // Begin only after the user requests data; fetch no race or fleet data in the background.
   const cat=await getCatalogue();if(controller.signal.aborted)throw Error('Učitavanje prekinuto.');
   const c=cat.get(id);if(c&&classes[c.boat_id]&&classes[c.boat_id]!==selectedClass())throw Error('Klasa broda ne odgovara odabranoj regati.');
   const p=await getFix(client,name,{signal:controller.signal,onStatus:message});
   if(controller.signal.aborted)throw Error('Učitavanje prekinuto.');
   if(isBusy()||before!==readInputs())throw Error('Postavke su se promijenile. Ponovno učitaj koordinate.');
   applyFix(p);config.open=false;
   message('Očitano '+new Date(p.tick*1000).toLocaleTimeString('hr-HR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})+' · starost '+Math.ceil(p.age)+' s. Klikni Izračunaj rutu.');
  }catch(e){message(e?.message||'Učitavanje nije uspjelo.')}
  finally{client.close();working=null;btn.textContent=label;race.disabled=nick.disabled=catalog.disabled=false}
 }
 btn.addEventListener('click',()=>{void go()});
 return {go};
}

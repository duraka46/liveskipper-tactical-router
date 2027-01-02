/* Independent read-only compatibility status. No route, GFS or boat-state writes. */
(() => {
 'use strict';
 const URL='https://raw.githubusercontent.com/duraka46/liveskipper-tactical-router/game-monitor-data/game-monitor-status.json';
 const KEY='ls-game-monitor-seen-v1';
 const $=id=>document.getElementById(id);
 const button=$('gameMonitorButton'), dialog=$('gameMonitorDialog'), body=$('gameMonitorBody');
 if(!button||!dialog||!body)return;
 let report=null,loading=false,received=false;
 const fmt=t=>new Date(t).toLocaleString('hr-HR',{timeZone:'Europe/Zagreb',dateStyle:'short',timeStyle:'short'});
 const safeArray=x=>Array.isArray(x)?x:[];
 function seen(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
 const append=(label,value)=>{const p=document.createElement('p'), b=document.createElement('strong');b.textContent=label+': ';p.append(b,document.createTextNode(String(value)));body.append(p)};
 function model(r, time=Date.now()){
  const t=Date.parse(r?.checked_at||''), stale=!Number.isFinite(t)||t>time+300000||time-t>3*3600000;
  const assets=Object.entries(r?.snapshot?.assets||{}), wasm=assets.filter(([,a])=>a.kind==='wasm');
  const known=wasm.length===1&&wasm[0][1].sha256===r?.polar_sample?.tested_sha256;
  const event=safeArray(r?.events)[0], checks=Object.values(r?.checks||{});
  const incompatible=checks.some(x=>x.status==='incompatible'), partial=r?.assets_status!=='ok'||checks.length!==2||checks.some(x=>x.status!=='ok');
  const unreviewed=event&&event.id!==seen();
  const state=stale||!received?'unknown':incompatible||(!known&&r.assets_status==='ok')||unreviewed?'warn':partial?'unknown':'ok';
  return {state,stale,known,assets,wasm,event,incompatible,partial};
 }
 function render(){
  body.replaceChildren();if(!report){button.textContent='Igra · ?';button.dataset.state='unknown';append('Provjera','Podaci još nisu dostupni. Automatski će se ponoviti.');return}
  const m=model(report);button.dataset.state=m.state;button.textContent=m.state==='warn'?'Igra · !':m.state==='ok'?'Igra · ✓':'Igra · ?';
  button.title=m.state==='warn'?'Otkrivena promjena ili nepoznat format – klikni za pregled':m.state==='ok'?'Zadnja provjera javnih datoteka prošla':'Provjera nije potpuna ili svježa';
  append('Zadnja automatska provjera',fmt(report.checked_at)+(m.stale?' · zastarjelo':''));if(!received)append('Dostupnost','Nije moguće potvrditi svježi izvještaj');
  append('Javne datoteke',report.assets_status==='ok'?m.assets.length+' pronađenih':'Provjera nepotpuna; zadržan zadnji potvrđeni popis');
  const gf=report.checks?.gfs, gfsDetail=String(gf?.detail??'');const horizon=gfsDetail.match(/ · (\d+ h · \d+ koraka)$/)?.[1];
  append('GFS format',gf?.status==='ok'?'U skladu s provjerenim formatom'+(horizon?' · '+horizon:''):gf?.status==='incompatible'?'Promjena / neslaganje formata'+(gfsDetail?' · '+gfsDetail:''):'Nije provjeren');
  append('Javna regata',report.checks?.public_race?.status==='ok'?'State, roster, fleet i delta prošli provjeru formata':report.checks?.public_race?.status==='incompatible'?'Promjena / neslaganje formata':'Nije provjerena');
  append('WASM',m.known?'Isti javni WASM kao u testu 346.080 polarnih vrijednosti (22.12.2026.)':'WASM nije prepoznat kao provjeren; potreban ponovni test');
  if(m.event){append('Zadnja promjena',fmt(m.event.at));for(const [k,l] of [['added','Dodano'],['removed','Uklonjeno'],['modified','Promijenjeno']]){const a=safeArray(m.event[k]);if(a.length)append(l,a.map(x=>String(x).split('/').pop()).join(', '))}if(m.event.html_changed)append('HTML','Promijenjen');}
  else append('Promjene','Nema zabilježenih promjena od početnog popisa');
  const details=document.createElement('details'), summary=document.createElement('summary');summary.textContent='Popis javnih datoteka';details.append(summary);for(const [path,a] of m.assets){const line=document.createElement('p');line.textContent=path.split('/').pop()+' · '+a.sha256.slice(0,12);details.append(line)}body.append(details);
  $('gameMonitorSeen').hidden=!m.event||m.event.id===seen();
 }
 async function update(){if(loading)return;loading=true;try{const r=await fetch(URL,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(data?.version!==1||!Number.isFinite(Date.parse(data.checked_at))||!data.checks||!Array.isArray(data.events)||!Object.values(data.snapshot?.assets||{}).every(a=>typeof a.sha256==='string'&&typeof a.kind==='string'))throw Error('Invalid report');if(!report||Date.parse(data.checked_at)>=Date.parse(report.checked_at)){report=data;received=true}else received=false;}catch{received=false}finally{loading=false;render()}}
 button.addEventListener('click',()=>{render();dialog.showModal()});
 $('gameMonitorClose').addEventListener('click',()=>dialog.close());
 $('gameMonitorSeen').addEventListener('click',()=>{const id=safeArray(report?.events)[0]?.id;if(id)try{localStorage.setItem(KEY,id)}catch{}render()});
 // The server checks independently, even when the router is closed. This only reads its small status report.
 setTimeout(update,2500);setInterval(update,10*60*1000);
})();

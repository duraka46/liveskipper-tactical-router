/* View-only layout controls. All calculations, persistence and data bindings
   continue to run in the unchanged app-7165.js. */
(()=>{
  const $=id=>document.getElementById(id);
  const drawer=$('settingsDrawer');
  let opener=null;
  function openSettings(e){
    opener=e?.currentTarget||$('openSettings');
    if(!drawer.open)drawer.showModal();
  }
  $('openSettings').addEventListener('click',openSettings);
  $('openAdvanced').addEventListener('click',openSettings);
  for(const id of ['closeSettings','doneSettings'])$(id).addEventListener('click',()=>drawer.close());
  drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close()}});
  drawer.addEventListener('close',()=>{if(opener?.getClientRects().length)opener.focus()});
  const routeTab=$('tabRoute'),analysisTab=$('tabAnalysis');
  function selectTab(mode){
    const showRoute=mode==='route';
    $('routePane').hidden=!showRoute;$('analysisPane').hidden=showRoute;
    for(const [tab,active] of [[routeTab,showRoute],[analysisTab,!showRoute]]){
      tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    }
  }
  routeTab.addEventListener('click',()=>selectTab('route'));
  analysisTab.addEventListener('click',()=>selectTab('analysis'));
  for(const tab of [routeTab,analysisTab])tab.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=tab===routeTab?analysisTab:routeTab;next.click();next.focus()}});
  $('showAllManeuvers').addEventListener('click',()=>{selectTab('analysis');$('maneuvers').closest('.table-wrap').scrollIntoView({block:'nearest'});analysisTab.focus()});
  selectTab('route');
  const wind=$('windToggle'),barbs=$('barbsToggle'),options=[...document.querySelectorAll('[data-wind-view]')];
  function syncWind(){
    const mode=wind.checked?(barbs.checked?'barbs':'particles'):'none';
    for(const b of options){const active=b.dataset.windView===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
  }
  for(const b of options)b.addEventListener('click',()=>{
    const mode=b.dataset.windView;
    // Use original native checkboxes and their existing event handlers.
    if(mode==='none'){if(wind.checked)wind.click()}
    else {if(barbs.checked!==(mode==='barbs'))barbs.click();if(!wind.checked)wind.click()}
    syncWind();
  });
  for(const input of [wind,barbs])input.addEventListener('change',syncWind);
  // Snapshot restore runs in the original module. Re-read state after page load.
  window.addEventListener('load',syncWind);syncWind();
  const maneuvers=$('maneuvers'),quick=$('quickRows');
  function updateQuick(){
    const rows=[...maneuvers.querySelectorAll('tr[data-segment]')].filter(row=>!row.cells[1]?.textContent.startsWith('Drži naredbu')).slice(0,4);
    quick.replaceChildren();
    $('quickManeuvers').hidden=!rows.length;
    let lastSail=null;
    for(const row of rows){
      const button=document.createElement('button');button.type='button';button.className='quick-row';
      button.dataset.mode=row.dataset.mode||'HDG';button.dataset.kind=row.dataset.kind||'';
      const time=document.createElement('div');time.className='quick-time';
      const raw=row.cells[0].textContent,m=raw.match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
      const hh=document.createElement('strong');hh.textContent=m?m[0].slice(0,5):raw;hh.title=raw;
      const date=document.createElement('small');date.textContent=m?raw.slice(0,m.index).replace(/[ ,]+$/,''):'';
      time.append(hh,date);
      const main=document.createElement('div');main.className='quick-main';
      const command=document.createElement('span');command.className='quick-command';command.textContent=row.dataset.command||row.cells[1].textContent;
      const meta=document.createElement('span');meta.className='quick-meta';meta.textContent='BSP '+row.cells[5].textContent+' kn · TWS '+row.cells[4].textContent+' kn';
      const badges=document.createElement('div');badges.className='quick-badges';
      const pill=(text,kind='')=>{const el=document.createElement('span');el.className='quick-pill '+kind;el.textContent=text;badges.append(el);return el};
      pill(row.dataset.action||'Naredba',button.dataset.kind);
      const advice=row.dataset.sail||'',sail=advice.split(' · ')[0];
      if(advice.includes(' kn')&&!advice.startsWith('0 kn')&&sail){const manual=advice.includes(' · plan: ');const actual=manual?advice.split(' · plan: ')[1]:sail;const s=pill((manual?'Plan: ':lastSail&&lastSail!==actual?'Procj. ↻ ':'Procj. jedro: ')+actual,'sail');s.title=manual?advice:'Preporučeno jedro iz polara za ovaj segment; nije zakazana promjena jedra.';lastSail=actual;}
      main.append(command,meta,badges);button.title=row.cells[1].textContent;button.append(time,main);button.addEventListener('click',()=>row.click());quick.append(button);
    }
    $('avgBspMini').textContent=rows.length?$('avgBsp').textContent:'—';
  }
  new MutationObserver(updateQuick).observe(maneuvers,{childList:true});
  updateQuick();
  // Only react to the same wind value already rendered by the original app.
  const windValue=$('twd'),dial=$('windDial'),compass=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  function windDial(){const v=parseFloat(windValue.textContent);const valid=Number.isFinite(v);dial.dataset.valid=String(valid);dial.style.setProperty('--wind-direction',valid?v+'deg':'0deg');$('windCardinal').textContent=valid?compass[Math.round(((v%360+360)%360)/22.5)%16]:''}
  new MutationObserver(windDial).observe(windValue,{childList:true});windDial();
  for(const [id,flag,name] of [['uiPlanToggle','hide-plan-ui','plan regate'],['uiResultToggle','hide-results-ui','rezultate']]){
    const button=$(id);
    button?.addEventListener('click',()=>{const collapsed=document.body.classList.toggle(flag);button.setAttribute('aria-pressed',String(collapsed));button.title=(collapsed?'Prikaži ':'Sakrij ')+name;button.setAttribute('aria-label',button.title)});
  }
  const boat=$('boat'),tag=$('boatTag'),icons={class40:'⛵',vor65:'◩',mod70:'≋',imoca2018:'◢',lskmono:'◈',naish:'◿',foilmax:'⟐'};
  function boatIcon(){tag.dataset.icon=icons[boat.value]||'⛵'}
  boat.addEventListener('change',boatIcon);window.addEventListener('load',boatIcon);boatIcon();
})();

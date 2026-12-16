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
    for(const row of rows){
      const button=document.createElement('button');button.type='button';button.className='quick-row';
      const time=document.createElement('strong');time.textContent=row.cells[0].textContent;
      const command=document.createElement('span');command.textContent=row.cells[1].textContent;
      button.append(time,command);button.addEventListener('click',()=>row.click());quick.append(button);
    }
  }
  new MutationObserver(updateQuick).observe(maneuvers,{childList:true});
  updateQuick();
})();

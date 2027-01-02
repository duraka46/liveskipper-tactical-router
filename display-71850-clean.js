/* Shared cosmetic preferences only. No race storage or routing reads. */
(()=>{
 const KEY='ls-display-71756', THEME_KEY='ls-day-palette-71758', root=document.documentElement;
 let state={night:false,holiday:false}, theme='navy';
 function readTheme(){try{theme=localStorage.getItem(THEME_KEY)==='graphite'?'graphite':'navy'}catch{}}
 function read(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');state={night:s?.night===true,holiday:false}}catch{}}
 function render(){
  root.dataset.night=String(state.night);root.dataset.holiday=String(state.holiday);root.dataset.theme=theme;
  const themeButton=document.getElementById('topTheme');if(themeButton){const label=theme==='navy'?'Stari izgled':'Novi izgled';themeButton.textContent=label;themeButton.title=theme==='navy'?'Vrati prijašnji grafitni izgled':'Vrati novi tirkizni izgled';themeButton.setAttribute('aria-label',themeButton.title);themeButton.setAttribute('aria-pressed',String(theme==='graphite'))}
  for(const id of ['topNight','uiNight']){const el=document.getElementById(id);if(!el)continue;el.setAttribute('aria-pressed',String(state.night));el.title=state.night?'Isključi noćni prikaz':'Uključi noćni prikaz';el.setAttribute('aria-label',el.title);el.textContent=state.night?'☀':'☾'}
  const night=document.getElementById('nightAppearance');if(night)night.checked=state.night;
 }
 function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}render()}
 read();readTheme();render();
 function bind(){
  render();document.getElementById('topTheme')?.addEventListener('click',()=>{theme=theme==='navy'?'graphite':'navy';try{localStorage.setItem(THEME_KEY,theme)}catch{}if(state.night){state.night=false;save()}else render()});for(const id of ['topNight','uiNight'])document.getElementById(id)?.addEventListener('click',()=>{state.night=!state.night;save()});
  document.getElementById('nightAppearance')?.addEventListener('change',e=>{state.night=e.target.checked;save()});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 window.addEventListener('storage',e=>{if(e.key===KEY){read();render()}else if(e.key===THEME_KEY){readTheme();render()}else if(e.key===null){read();readTheme();render()}});
})();

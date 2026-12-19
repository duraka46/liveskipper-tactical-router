/* Shared presentation and scheduling preferences. No routing or weather math. */
(function(root){
 'use strict';
 const KEY='ls-monitor-minutes-71756',DEFAULT=10;
 function normalize(value){const n=Number(value);return [5,10,15].includes(n)?n:DEFAULT;}
 function read(storage){try{return normalize(storage.getItem(KEY))}catch{return DEFAULT}}
 function write(storage,value){const n=normalize(value);try{storage.setItem(KEY,String(n))}catch{}return n}
 function due(last,now,forecast,planId,minutes){return !last||last.forecast!==forecast||last.planId!==planId||now-last.time>=normalize(minutes)*60000}
 function formatTime(ms){return new Date(ms).toLocaleTimeString('hr-HR',{hour:'2-digit',minute:'2-digit'})}
 // Only one fallback worker when Web Locks are not available in a multi-race window.
 function createLease(isFrame){let owner=null;return {
  claim(id,source){if(!isFrame(id,source)||owner!==null)return false;owner=id;return true},
  release(id){if(owner===id)owner=null},
  current(){return owner}
 }}
 function createDock({document,openRace}){
  const list=document.getElementById('routeDockList'),count=document.getElementById('routeDockCount');
  let lastKey='';
  function element(tag,cls,content){const node=document.createElement(tag);node.className=cls;if(content!==undefined)node.textContent=content;return node}
  function render(races,alerts,status,active){
   const records=races.filter(r=>alerts.has(r.id)).map(r=>({name:r.name,id:r.id,...alerts.get(r.id)})).sort((a,b)=>b.time-a.time);
   const selectedStatus=status.get(active)||'Izračunaj rutu za početak praćenja.';
   const key=JSON.stringify([records,records.length?null:selectedStatus]);
   if(key===lastKey)return;lastKey=key;
   count.textContent=records.length?`${records.length} ${records.length===1?'nova ruta':'nove rute'}`:'Nema upozorenja';
   list.replaceChildren();if(!records.length){const empty=element('div','route-dock-empty');empty.append(element('strong','','Nema prijavljene brže rute'),element('small','',selectedStatus));list.append(empty);return}
   for(const item of records){
    const card=element('button','route-dock-item');card.type='button';card.title=`${item.name} · ${item.gain} Provjeri stvarne koordinate.`;card.setAttribute('aria-label',`Otvori ${item.name}: ${item.gain}`);card.addEventListener('click',()=>openRace(item.id));
    const head=element('span','route-dock-item-head');head.append(element('strong','',item.name),element('small','',formatTime(item.time)));
    card.append(head,element('span','route-dock-gain',item.gain),element('small','route-dock-note','Procjena · provjeri koordinate'));list.append(card);
   }
  }
  return {render};
 }
 const api={KEY,DEFAULT,normalize,read,write,due,createDock,createLease};root.LSAlertDock=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

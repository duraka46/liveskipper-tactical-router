// Read-only LiveSkipper public race observations. Never mutate the route engine.
const ROOT='https://storage.googleapis.com/liveskipper-data/races/';
const SLUG=/^[a-z0-9][a-z0-9-]{0,119}$/;
const ts=t=>Number.isSafeInteger(t)&&t>=1000000000&&t<3000000000;
const seq=n=>Number.isSafeInteger(n)&&n>=0;
const ok=(b,msg)=>{if(!b)throw Error(msg)};
export function raceSlug(input){const s=String(input??'').trim();if(SLUG.test(s))return s;try{const u=new URL(s);const p=u.pathname.match(/^\/liveskipper-data\/races\/([a-z0-9][a-z0-9-]{0,119})\/state\.json$/);return u.origin==='https://storage.googleapis.com'&&p&&!u.search&&!u.hash?p[1]:null}catch{return null}}
function view(buf){return buf instanceof DataView?buf:buf instanceof ArrayBuffer?new DataView(buf):ArrayBuffer.isView(buf)?new DataView(buf.buffer,buf.byteOffset,buf.byteLength):null}
function header(buf,magic,stride){const v=view(buf);ok(v&&v.byteLength>=16,'Nepotpun paket');ok(String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset,4))===magic,'Nepoznat format paketa');const tick=Number(v.getBigUint64(4,true)),count=v.getUint32(12,true);ok(ts(tick)&&count<=100000&&v.byteLength===16+count*stride,'Neispravna veličina ili tick paketa');return {v,tick,count}}
function observation(slot,lat,lon,h,flag,tick){if(flag===255)return null;ok(seq(slot)&&slot<100000&&Math.abs(lat)<=90000000&&Math.abs(lon)<=180000000&&h<=3600,'Neispravna pozicija u paketu');return {slot,lat:lat/1e6,lon:lon/1e6,heading:(h/10)%360,flag,tick}}
export function decodeFleet(buf){const {v,tick,count}=header(buf,'LSF2',11);const boats=new Map;for(let i=0;i<count;i++){const p=observation(i,v.getInt32(16+i*4,true),v.getInt32(16+4*count+i*4,true),v.getUint16(16+8*count+i*2,true),v.getUint8(16+10*count+i),tick);if(p)boats.set(i,p)}return {tick,boats}}
export function decodeDelta(buf){const {v,tick,count}=header(buf,'LSD2',15),changes=new Map;for(let i=0;i<count;i++){const a=16+15*i,slot=v.getUint32(a,true);ok(slot<100000&&!changes.has(slot),'Neispravan slot u delta paketu');changes.set(slot,observation(slot,v.getInt32(a+4,true),v.getInt32(a+8,true),v.getUint16(a+12,true),v.getUint8(a+14),tick))}return {tick,changes}}
export function validateState(s,race){ok(s?.race_id===race&&ts(s.tick)&&ts(s.fleet_tick)&&s.fleet_tick<=s.tick&&seq(s.delta_seq)&&seq(s.roster_seq)&&seq(s.boat_count)&&s.fleet_url===`fleet_${s.fleet_tick}.bin`&&Array.isArray(s.recent_deltas),'Neispravan state.json');let prev=null;for(const d of s.recent_deltas){ok(seq(d.seq)&&ts(d.tick)&&d.tick<=s.tick&&d.seq<=s.delta_seq&&d.url===`delta_${d.seq}.bin`&&(!prev||d.seq===prev.seq+1&&d.tick>=prev.tick),'Nepotpuna sekvenca delta paketa');prev=d}ok(!prev||prev.seq===s.delta_seq,'Nedostaje zadnja delta');return s}
function rosterMap(r,race,want){ok(r?.race_id===race&&r.roster_seq===want&&Array.isArray(r.boats),'Roster se upravo mijenja');const map=new Map;for(const p of r.boats){ok(seq(p.slot)&&p.slot<100000&&!map.has(p.slot)&&typeof p.pseudo==='string','Neispravan roster');map.set(p.slot,{slot:p.slot,pseudo:p.pseudo,sail:p.sail,next_gate_idx:p.next_gate_idx,finished_at_ms:p.finished_at_ms,last_order_tick:p.last_order_tick})}return map}
function ranks(x,race){ok(x?.race_id===race&&ts(x.tick)&&Array.isArray(x.entries),'Neispravan leaderboard');return {tick:x.tick,entries:new Map(x.entries.filter(p=>seq(p.slot)&&typeof p.pseudo==='string').map(p=>[p.slot,p]))}}
export function applyDelta(boats,d,expected){ok(d.tick===expected.tick,'Tick delta paketa se ne podudara');const next=new Map(boats);for(const [slot,p] of d.changes){const old=next.get(slot);if(old&&old.tick>d.tick)continue;if(p)next.set(slot,p);else next.delete(slot)}return next}
export function deltaPlan(state,current){const reset=!current||state.fleet_tick>current.fleetTick;const list=state.recent_deltas.filter(d=>reset?d.tick>state.fleet_tick:d.seq>current.deltaSeq);if(reset){if(list.length){const before=state.recent_deltas.find(d=>d.seq===list[0].seq-1);// A full fleet snapshot can be taken between two delta ticks. The
 // contiguous retained sequence must straddle the snapshot (the predecessor
 // may be earlier), not coincide with its timestamp. Never accept a missing
 // predecessor or a gap in the sequence.
 ok(before&&before.tick<=state.fleet_tick,'Nedostaju delte od snimke flote')}else ok(state.fleet_tick===state.tick||state.recent_deltas.length>0&&state.recent_deltas.at(-1).seq===state.delta_seq&&state.recent_deltas.at(-1).tick<=state.fleet_tick,'Nedostaju delte od snimke flote')}else if(state.delta_seq>current.deltaSeq)ok(list.length&&list[0].seq===current.deltaSeq+1,'Propuštena delta; čeka se svježa flota');return {reset,list}}
const elapsed=(now,then)=>Math.max(0,(now-then)/1000);
export function observationAge(snapshot,p,now){return Math.max(0,snapshot.serverTick-p.tick)+elapsed(now,snapshot.receivedAt)}
export function freshObservation(snapshot,slot,now,maxAge=45){ok(snapshot,'Nema potvrđene flote');const p=snapshot.boats.get(slot),r=snapshot.roster.get(slot);ok(p&&r&&r.finished_at_ms===null,'Brod nije aktivan');ok(observationAge(snapshot,p,now)<=maxAge&&elapsed(now,snapshot.receivedAt)<=maxAge,'Pozicija nije dovoljno svježa; osvježi praćenje');return {...p,...r,age:observationAge(snapshot,p,now)}}
// Use successive real points to project on the measured course, never claim a prediction is observed.
const R=Math.PI/180, norm=x=>((x+180)%360+360)%360-180;
export function measuredMotion(previous,current){if(!previous||!current||current.tick<=previous.tick||current.tick-previous.tick>120||previous.flag!==current.flag||Math.abs(norm(current.heading-previous.heading))>3)return null;const dy=(current.lat-previous.lat)*60,dx=norm(current.lon-previous.lon)*60*Math.cos((current.lat+previous.lat)/2*R),nm=Math.hypot(dx,dy),speed=nm*3600/(current.tick-previous.tick),heading=(Math.atan2(dx,dy)/R+360)%360;if(speed>100||speed<.1||Math.abs(norm(current.heading-heading))>8)return null;return {speed,heading}}
export function projectObservation(p,previous,atTick){const dt=atTick-p.tick,m=measuredMotion(previous,p);if(dt===0)return {...p,estimate:false};if(dt<0||dt>30||!m)return null;const d=m.speed*dt/3600/3440.065,h=m.heading*R,lat=p.lat*R,lon=p.lon*R,l=Math.asin(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(h));return {...p,lat:l/R,lon:norm((lon+Math.atan2(Math.sin(h)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(l)))/R),estimate:true,projectedTick:atTick,speed:m.speed}}
export class LiveFleet {
 constructor(race,{fetcher=(...args)=>globalThis.fetch(...args),clock=()=>performance.now(),timeout=10000,wallClock=()=>Date.now()}={}){ok(raceSlug(race)===race,'Unesi ID regate ili state.json adresu');this.race=race;this.fetcher=fetcher;this.clock=clock;this.wallClock=wallClock;this.timeout=timeout;this.snapshot=null;this.pending=null;this.controller=null;this.closed=false;this.readSequence=0}
 close(){this.closed=true;this.controller?.abort()}
 async request(path,kind,signal){// Only mutable game metadata must bypass intermediary stale caches.
  // Immutable named fleet/delta files retain normal caching and all original checks.
  const mutable=path==='state.json'||path==='roster.json',suffix=mutable?'?ls_read='+Math.floor(this.wallClock())+'-'+(++this.readSequence):'';
  const r=await this.fetcher(ROOT+this.race+'/'+path+suffix,{cache:mutable?'no-store':path.endsWith('.json')?'no-cache':'default',credentials:'omit',signal});ok(r.ok,`LiveSkipper ${r.status}: ${path}`);return {data:await r[kind](),date:Date.parse(r.headers?.get?.('Date')||'')}}
 poll(){if(this.closed)return Promise.reject(Error('Praćenje zaustavljeno'));if(this.pending)return this.pending;const c=new AbortController;this.controller=c;const timer=setTimeout(()=>c.abort(),this.timeout);const task=this.update(c.signal).finally(()=>{clearTimeout(timer);this.pending=null;this.controller=null});this.pending=task;return task}
 async update(signal){const raw=await this.request('state.json','json',signal),s=validateState(raw.data,this.race),old=this.snapshot;const now=this.clock(),wallAtState=this.wallClock()/1000;if(old&&(s.tick<old.stateTick||s.fleet_tick<old.fleetTick||s.delta_seq<old.deltaSeq||s.roster_seq<old.rosterSeq))throw Error('Stariji ciklus flote odbijen');if(Number.isFinite(raw.date)&&Math.floor(raw.date/1000)-s.tick>60)throw Error('Igra vraća zastarjeli state.json');
  const {reset,list}=deltaPlan(s,old);const rosterPromise=!old||s.roster_seq!==old.rosterSeq?this.request('roster.json','json',signal).then(r=>rosterMap(r.data,this.race,s.roster_seq)):Promise.resolve(old.roster);
  const fleetPromise=reset?this.request(s.fleet_url,'arrayBuffer',signal).then(r=>{const f=decodeFleet(r.data);ok(f.tick===s.fleet_tick,'Tick flote se ne podudara');return f.boats}):Promise.resolve(old.boats);
  const leaderboardPromise=Promise.resolve(null);
  const [roster,initial,deltaFiles,leaderboard]=await Promise.all([rosterPromise,fleetPromise,Promise.all(list.map(d=>this.request(d.url,'arrayBuffer',signal).then(r=>decodeDelta(r.data)))),leaderboardPromise]);
  let boats=initial;const previous=new Map(old?.previous||[]);for(const [slot,p] of boats){const o=old?.boats.get(slot);if(o&&p.tick>o.tick)previous.set(slot,o)}
  for(let i=0;i<list.length;i++){const d=deltaFiles[i];for(const [slot,p] of d.changes){const o=boats.get(slot);if(o&&p&&p.tick>o.tick)previous.set(slot,o);if(!p)previous.delete(slot)}boats=applyDelta(boats,d,list[i])}
  // Slot reuse must not infer motion from a previous sailor.
  for(const [slot,r] of roster)if(old?.roster.get(slot)?.pseudo!==r.pseudo)previous.delete(slot);
  ok(boats.size===s.boat_count&&[...boats.keys()].every(slot=>roster.has(slot)),'Flota i roster još nisu usklađeni');ok(!signal.aborted&&!this.closed,'Praćenje zaustavljeno');
  const latestRanks=leaderboard&&(!old?.leaderboard||leaderboard.tick>=old.leaderboard.tick)?leaderboard:old?.leaderboard||null;
  const wall=wallAtState;ok(s.tick<=wall+2,'Vrijeme uređaja nije usklađeno s igrom.');const serverTick=Math.max(s.tick,wall,Number.isFinite(raw.date)?Math.floor(raw.date/1000):s.tick);const receivedAt=old&&s.tick===old.stateTick?old.receivedAt:now;this.snapshot={race:this.race,stateTick:s.tick,serverTick:old&&s.tick===old.stateTick?old.serverTick:serverTick,receivedAt,fleetTick:s.fleet_tick,deltaSeq:s.delta_seq,rosterSeq:s.roster_seq,boats,roster,previous,leaderboard:latestRanks};return this.snapshot;
 }
}

// An observed timestamp is never rewritten to the current time. Fetch only during explicit user request.
export async function freshOwnFix(client,nickname,{clock=()=>performance.now(),maxAge=5,maxWaitMs=45000,intervalMs=1500,onStatus=()=>{},signal,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const name=String(nickname||'').trim().toLowerCase();ok(name,'Upiši točan nadimak iz igre.');const started=clock();let lastError='Nema dovoljno svježe pozicije.';
 while(!signal?.aborted&&clock()-started<maxWaitMs){
  try{const snap=await client.poll();if(signal?.aborted)throw Error('Učitavanje prekinuto.');const matches=[...snap.roster.values()].filter(r=>r.pseudo.toLowerCase()===name);ok(matches.length===1,'Brod s tim nadimkom nije pronađen u regati.');const own=matches[0];ok(own.finished_at_ms===null,'Brod je završio regatu.');const p=snap.boats.get(own.slot);ok(p,'Brod još nema potvrđenu poziciju.');const age=observationAge(snap,p,clock());if(age<=maxAge)return {...p,...own,age};lastError=`Zadnja pozicija je stara ${Math.ceil(age)} s; nisam primio očitanje staro najviše ${maxAge} s.`;onStatus(`Čekam svježe očitanje · zadnji tick ${new Date(p.tick*1000).toLocaleTimeString('hr-HR')} (${Math.ceil(age)} s).`);
  }catch(e){if(signal?.aborted)throw Error('Učitavanje prekinuto.');lastError=e.message;if(/nadimkom nije pronađen|završio regatu/.test(lastError))throw e;onStatus('Čekam potvrđene podatke iz igre…');}
  if(clock()-started<maxWaitMs)await wait(intervalMs);
 }
 if(signal?.aborted)throw Error('Učitavanje prekinuto.');throw Error(lastError+' Pokušaj ponovo ili uvezi Boat JSON.');
}

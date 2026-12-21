import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeFleet,decodeDelta,validateState,raceSlug,deltaPlan,applyDelta,LiveFleet,observationAge,freshObservation,measuredMotion,projectObservation} from './own-position-source-71769.js';
const base=1797857392,race='la-route-du-pere-noel-etape-2';
if(fs.existsSync('../upload/fleet_1797857392.bin')&&fs.existsSync('../upload/delta_3417.bin')){
const fleetFile=fs.readFileSync('../upload/fleet_1797857392.bin'),deltaFile=fs.readFileSync('../upload/delta_3417.bin');
const actual=decodeFleet(fleetFile),delta=decodeDelta(deltaFile);assert.equal(actual.tick,base);assert.equal(actual.boats.size,41);assert(!actual.boats.has(24));assert.deepEqual(actual.boats.get(21),{slot:21,lat:67.003493,lon:11.325448,heading:24,flag:0,tick:base});assert.equal(delta.tick,base+15);assert.equal(delta.changes.size,10);assert.equal(delta.changes.get(3).heading,25.5);assert.equal(applyDelta(actual.boats,delta,{tick:base+15}).get(0).tick,base);assert.equal(applyDelta(actual.boats,delta,{tick:base+15}).get(3).tick,base+15);assert.throws(()=>decodeFleet(fleetFile.subarray(0,-1)));assert.throws(()=>decodeDelta(fleetFile));assert.throws(()=>applyDelta(actual.boats,delta,{tick:base+14}));
}
assert.equal(raceSlug('https://storage.googleapis.com/liveskipper-data/races/'+race+'/state.json'),race);assert.equal(raceSlug('https://evil.example/'+race),null);assert.equal(raceSlug('../x'),null);assert.equal(raceSlug('https://storage.googleapis.com/liveskipper-data/races/'+race+'/state.json?token=x'),null);
// Synthetic complete, chronological protocol (a 3-slot fleet plus one missing slot).
const t=base+100, names=['Honey Badger','CHARLIE'];function f(tick,shift=0){const n=3,b=Buffer.alloc(16+n*11);b.write('LSF2');b.writeBigUInt64LE(BigInt(tick),4);b.writeUInt32LE(n,12);for(let i=0;i<2;i++){b.writeInt32LE(67000000+i*5000+shift,16+i*4);b.writeInt32LE(11000000+i*5000,16+n*4+i*4);b.writeUInt16LE(0,16+n*8+i*2)}b[16+n*10+2]=255;return b}
function d(tick,slot=0,shift=500){const b=Buffer.alloc(31);b.write('LSD2');b.writeBigUInt64LE(BigInt(tick),4);b.writeUInt32LE(1,12);b.writeUInt32LE(slot,16);b.writeInt32LE(67000000+slot*5000+shift,20);b.writeInt32LE(11000000+slot*5000,24);return b}
function info(seq,tick){return {seq,tick,url:`delta_${seq}.bin`}}
const make=(tick,fleetTick,deltaSeq,rs,ds)=>({race_id:race,tick,boat_count:2,fleet_tick:fleetTick,fleet_url:`fleet_${fleetTick}.bin`,delta_seq:deltaSeq,roster_seq:rs,recent_deltas:ds});
let now=1000,state=make(t+5,t,11,1,[info(10,t),info(11,t+5)]),payload=new Map([[`fleet_${t}.bin`,f(t)],['delta_11.bin',d(t+5)]]),roster={race_id:race,roster_seq:1,boats:names.map((pseudo,slot)=>({slot,pseudo,sail:'standard',next_gate_idx:0,finished_at_ms:null,last_order_tick:t-100}))};let fail='',requests=[];
const fake=async(url,o)=>{const path=url.split('/').at(-1);requests.push(path);assert.equal(o.credentials,'omit');if(fail===path)return {ok:false,status:404};const data=path==='state.json'?state:path==='roster.json'?roster:path==='leaderboard.json'?{race_id:race,tick:state.tick,entries:[]}:payload.get(path);return {ok:!!data,status:data?200:404,headers:new Headers({'Date':new Date(state.tick*1000).toUTCString()}),json:async()=>structuredClone(data),arrayBuffer:async()=>data}};
const client=new LiveFleet(race,{fetcher:fake,clock:()=>now,wallClock:()=>state.tick*1000});const [a,b]=await Promise.all([client.poll(),client.poll()]);assert.equal(a,b);assert.equal(requests.filter(x=>x==='state.json').length,1);assert.equal(a.boats.get(0).tick,t+5);assert.equal(a.boats.get(1).tick,t);assert.equal(a.boats.get(1).lat,67.005);assert.equal(freshObservation(a,0,now).age,0);assert.equal(freshObservation(a,1,now).age,5);assert.throws(()=>freshObservation(a,1,now+41000));
// repeated state cannot renew freshness or re-download the same fleet/delta.
now+=2000;requests=[];const repeat=await client.poll();assert.equal(observationAge(repeat,repeat.boats.get(0),now),2);assert.deepEqual(requests.sort(),['state.json']);
// Missed packets leave last good state untouched, not partially applied.
state=make(t+15,t,13,1,[info(12,t+10),info(13,t+15)]);payload.set('delta_12.bin',d(t+10,1,500));payload.set('delta_13.bin',d(t+15,0,1000));fail='delta_13.bin';await assert.rejects(client.poll());assert.equal(client.snapshot,repeat);fail='';now+=2000;const next=await client.poll();assert.equal(next.boats.get(0).tick,t+15);assert.equal(next.boats.get(1).tick,t+10);assert.equal(next.previous.get(0).tick,t+5);assert.equal(next.previous.get(1).tick,t);
state=make(t+25,t,15,1,[info(15,t+25)]);await assert.rejects(client.poll(),/Propuštena/);assert.equal(client.snapshot,next);
// A new snapshot recovers a gap without trusting old delta packets.
state=make(t+30,t+30,16,1,[info(16,t+30)]);payload.set(`fleet_${t+30}.bin`,f(t+30,2000));const newest=await client.poll();assert.equal(newest.fleetTick,t+30);assert.equal(newest.boats.get(0).tick,t+30);
state=make(t+15,t,13,1,[info(13,t+15)]);await assert.rejects(client.poll(),/Stariji/);assert.equal(client.snapshot,newest);
state=make(t+35,t+30,17,2,[info(16,t+30),info(17,t+35)]);payload.set('delta_17.bin',d(t+35));await assert.rejects(client.poll(),/Roster/);assert.equal(client.snapshot,newest);roster={...roster,roster_seq:2,boats:roster.boats.map((p,i)=>i===0?{...p,pseudo:'New sailor'}:p)};const rejoined=await client.poll();assert.equal(rejoined.roster.get(0).pseudo,'New sailor');assert(!rejoined.previous.has(0));client.close();await assert.rejects(client.poll());
const p={lat:67,lon:11,heading:0,flag:0,tick:t},q={...p,lat:67.001,tick:t+15};assert(Math.abs(measuredMotion(p,q).speed-14.4)<.001);assert.equal(projectObservation(q,p,q.tick+10).estimate,true);assert.equal(projectObservation(q,p,q.tick+31),null);assert.equal(projectObservation({...q,heading:90},p,q.tick+1),null);assert.equal(projectObservation(q,p,q.tick).estimate,false);
assert.throws(()=>validateState({...state,fleet_url:'https://example.org'},race));assert.throws(()=>deltaPlan(make(t+30,t,16,1,[info(16,t+30)]),null));console.log('PASS real fleet/delta, tick preservation, monotonicity, gaps, file corruption, fleet recovery, roster identity, concurrent requests, stale checks, safe projection');
const {freshOwnFix}=await import('./own-position-source-71769.js');
let elapsedMs=0,calls=0;
const mock={poll:async()=>{calls++;return {serverTick:t+10,receivedAt:elapsedMs,boats:new Map([[0,{slot:0,lat:67.123456,lon:11.654321,tick:calls===1?t:t+10}]]),roster:new Map([[0,{slot:0,pseudo:'Honey Badger',finished_at_ms:null}]])}}};
const fix=await freshOwnFix(mock,'honey badger',{clock:()=>elapsedMs,wait:ms=>{elapsedMs+=ms}});
assert.equal(calls,2);assert.equal(fix.tick,t+10);assert.equal(fix.lat,67.123456);assert.equal(fix.lon,11.654321);
const stale={poll:async()=>({serverTick:t+30,receivedAt:elapsedMs,boats:new Map([[0,{slot:0,lat:1,lon:2,tick:t}]]),roster:new Map([[0,{slot:0,pseudo:'Honey Badger',finished_at_ms:null}]])})};
await assert.rejects(freshOwnFix(stale,'Honey Badger',{maxWaitMs:2000,clock:()=>elapsedMs,wait:ms=>{elapsedMs+=ms}}),/star/);
await assert.rejects(freshOwnFix(stale,'Nonexistent',{clock:()=>elapsedMs}),/nije pronađen/);
const abort=new AbortController();abort.abort();await assert.rejects(freshOwnFix(stale,'Honey Badger',{signal:abort.signal,clock:()=>elapsedMs}),/prekinuto/);
console.log('PASS one-shot exact coordinates/tick, stale data waits, timeout, identity and cancellation');

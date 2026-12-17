import {readFileSync} from 'node:fs';
import {boats,route} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {selectEnduranceRoute as oldSelect} from './endurance-select-7174.js';
import {selectEnduranceRoute as newSelect} from '../integration/endurance-select-7174.js';
import {loadReference as loadNew} from '../integration/reference-714.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
import {searchStrategicRoutes as oldScan,fastestStrategic as oldFast} from './strategic-search-7173.js';
import {searchStrategicRoutes as newScan,fastestStrategic as newFast} from '../integration/strategic-search-7173.js';
import assert from 'node:assert/strict';
if(!process.argv[2])throw Error('Provide local reference');
const b=readFileSync(process.argv[2]);await loadReference(b);await loadNew(b);
const t=Date.UTC(2026,0,1),H=3600000,gate=(lon,center=0)=>({type:'gate',a:{lat:center-1.1,lon},b:{lat:center+1.1,lon}});
for(const [key,n,span] of (process.env.FULL_SCAN==='1'?[['class40',5,25]]:[['class40',2,10],['class40',5,25],['vor65',6,32],['imoca2018',5,25]])){
 const wind=(shift)=> (lat,lon,time)=>({tws:17+3*Math.sin(lon/4+(time-t)/H/22)+Math.sin(lat+shift),twd:217+10*Math.sin(lon/5+shift)});
 const o={start:{lat:0,lon:0},targets:Array.from({length:n},(_,i)=>gate((i+1)*span/n,.25*Math.sin(i))),departure:t,boat:{...boats[key],sail:'auto'},land:null,wind:wind(.2),maxTime:t+168*H,step:60,quality:'fast',steeringMode:'auto',smart:true,race:false,refine:false,variant:0};
 const scenarios=[{id:'prev',initTime:t-6*H,wind:wind(-.4),maxTime:o.maxTime},{id:'curr',initTime:t,wind:o.wind,maxTime:o.maxTime}];
 const base=await route(o),immutable=JSON.stringify(base);
 if(base.partial||!makeRouteReference(base,o.targets)){console.log(JSON.stringify({key,n,skip:'Race incomplete'}));continue;}
 const full=process.env.FULL_SCAN==='1';
 const prevScan=full?await oldScan(base,o):null;
 const nextScan=full?await newScan(base,o):null;
 const prevRace=full?oldFast(base,prevScan):base,nextRace=full?newFast(base,nextScan):base;
 const rows=[];
 for(const adaptive of [false,true]){
  const old=await oldSelect(prevRace,[],o,scenarios,{adaptive,strategicScan:prevScan}),next=await newSelect(nextRace,[],o,scenarios,{adaptive,strategicScan:nextScan});
  assert.equal(immutable,JSON.stringify(base));assert.ok(next.ok,next.reason);
  const ref=makeRouteReference(next.result,o.targets),r=await replayPreviousRoute(ref,o);
  assert.ok(r.ok,r.reason);assert.equal(r.gateTimes.length,n);assert.ok(Math.abs(r.eta-next.result.path.at(-1).time)<60000);
  if(n<=3)assert.deepEqual(old,next);
  rows.push({adaptive,oldOk:old.ok,newOk:next.ok,oldCandidates:old.metadata?.candidateCount??1,newCandidates:next.metadata?.candidateCount,oldHours:(old.result.path.at(-1).time-t)/H,newHours:(next.result.path.at(-1).time-t)/H,newAdaptive:next.metadata?.adaptiveConfirmed});
 }
 console.log(JSON.stringify({key,n,full,oldScan:prevScan&&{tested:prevScan.tested,candidates:prevScan.candidates.length},newScan:nextScan&&{tested:nextScan.tested,candidates:nextScan.candidates.length},rows}));
}

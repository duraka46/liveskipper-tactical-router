import {readFileSync} from 'node:fs';
import {boats,integrateCommand,sailingBearing,lonNorm,makeLand} from './core-7176.js';
import {loadReference} from './reference-714.js';
import assert from 'node:assert/strict';
await loadReference(readFileSync(process.argv[2]));
const t=Date.UTC(2026,0,1),MIN=60000;
let seed=20261218;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let checked=0,finished=0,misses=0,windCallsOld=0,windCallsNew=0;
for(const [id,b] of Object.entries(boats)){
 for(let i=0;i<80;i++){
  const p={lat:-65+rnd()*130,lon:i%4===0?178+rnd()*1.5:-165+rnd()*330,time:t};
  const moveLon=lonNorm(p.lon+(rnd()<.5?-1:1)*(1+rnd()*6)),moveLat=p.lat+(rnd()-.5)*8;
  const g={type:'gate',a:{lat:moveLat-.4-rnd(),lon:moveLon},b:{lat:moveLat+.4+rnd(),lon:lonNorm(moveLon+(rnd()-.5)*.8)}};
  let hdg=sailingBearing(p,g.a)+(rnd()-.5)*30;if(i%4===0)hdg=sailingBearing(p,{lat:(g.a.lat+g.b.lat)/2,lon:moveLon});
  const boat={...b,sail:i%3===0?b.sails[i%b.sails.length]:'auto',simulationSpeed:i%5===0?2:1,speedFactor:1};
  const field=(lat,lon,time)=>({tws:Math.max(3,14+10*Math.sin(lon/5+(time-t)/H/30)),twd:(hdg+120+30*Math.sin(lat/6+(time-t)/H/10)+720)%360});
  const H=3600000,mins=96*60,cmd={mode:'HDG',h:hdg};
  const old=integrateCommand(p,cmd,mins,(...a)=>{windCallsOld++;return field(...a)},boat,null,g,true);
  const neu=integrateCommand(p,cmd,mins,(...a)=>{windCallsNew++;return field(...a)},boat,null,g,true,null,true);
  if(old?.finish){assert.deepEqual(neu,old,id+' valid result');finished++}else{assert.ok(!neu?.finish);misses++}checked++;
 }
}
assert.ok(finished>40);assert.ok(windCallsNew<=windCallsOld);
console.log(JSON.stringify({checked,finished,misses,windCallsOld,windCallsNew,reductionPct:100*(1-windCallsNew/windCallsOld)}));

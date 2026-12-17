import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boats,makeLand,lonNorm,gatePoint} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {generateEnduranceDirect} from './endurance-candidates-budget-718.mjs';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
if(process.argv[2])await loadReference(readFileSync(process.argv[2]));
const t=Date.UTC(2026,0,1),H=3600000,gate=(lon)=>({type:'gate',a:{lat:-1,lon:lonNorm(lon)},b:{lat:1,lon:lonNorm(lon)}});
const island=makeLand({features:[{geometry:{type:'Polygon',coordinates:[[[.8,-.25],[1.2,-.25],[1.2,.25],[.8,.25],[.8,-.25]]]}}]});
const base={start:{lat:0,lon:0},targets:[2,4,6,8,10].map(gate),departure:t,maxTime:t+168*H,boat:{...boats.class40,sail:'auto'},wind:()=>({tws:17,twd:220}),land:island,quality:'fast',step:5,steeringMode:'auto'};
const dateline={...base,start:{lat:0,lon:175},targets:[177,179,181,183,185].map(gate),land:null};
for(const [label,o] of [['island with 5 gates',base],['dateline with 5 gates',dateline]]){
 const candidates=await generateEnduranceDirect(o);assert.ok(candidates.length);
 for(const c of candidates){
  const rr=await replayPreviousRoute(makeRouteReference(c.result,o.targets),o);
  assert.ok(rr.ok,rr.reason);assert.equal(rr.gateTimes.length,5);assert.ok(Math.abs(rr.eta-c.result.path.at(-1).time)<60000);
  assert.ok(c.result.path.every((p,i,a)=>i===0||!o.land?.segment(a[i-1],p)));
 }
 console.log(JSON.stringify({label,alternatives:candidates.length,result:'PASS'}));
}

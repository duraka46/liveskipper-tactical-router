import assert from 'node:assert/strict';
import fs from 'node:fs';
import {routeReadout,routeReadoutSource} from './route-readout-71716.js';
import {loadReference,referenceSpeed} from './reference-714.js';
import {diagnosticWind} from './debug-7165.js';
import {boats,diff} from './core-71714.js';
import {sailAdvice} from './sail-advice-7179.js';
const [wasmPath,worldPath,fridayPath]=process.argv.slice(2);
if(!wasmPath||!worldPath||!fridayPath)throw Error('Provide local WASM, World Tour and Friday Race debug JSON inputs');
const wasm=fs.readFileSync(wasmPath);
await loadReference(wasm);
const datasets=[
 [worldPath,'MOD70',270,12.5,38,'Staysail'],
 [fridayPath,'VOR65',197,11.6,47,'J2']
];
for(const [file,name,hdg,bsp,twa,sail] of datasets){
 const d=JSON.parse(fs.readFileSync(file)),path=d.result.path,original=JSON.stringify(path),w=diagnosticWind(d),[a,p]=path;
 const q=routeReadout(a,p,0,w,d.options.boat);
 assert.equal(q.hdg,hdg);assert.equal(Number(q.bsp.toFixed(1)),bsp);assert.equal(Math.round(q.twa),twa);assert.equal(sailAdvice(q,d.options.boat).best.name,sail);assert.equal(q.avgBsp,p.bsp);
 assert.equal(q.time,a.time);assert.equal(JSON.stringify(path),original);
 for(const f of [.25,.5,.75,1]){const v=routeReadout(a,p,f,w,d.options.boat);assert(v);assert.equal(v.bsp,referenceSpeed(v.tws,v.twa,d.options.boat));assert.equal(v.time,a.time+f*(p.time-a.time));}
 console.log(name, 'actual game',bsp,'display',q.bsp.toFixed(1),'TWA',Math.round(q.twa),'wind',q.tws.toFixed(1),'sail',sail,'segment',p.bsp.toFixed(2));
}
const a={lat:0,lon:179.9,time:0},p={lat:1,lon:-179.9,time:300000,hdg:350,actualHdg:350,twa:0,bsp:10,mode:'HDG'};
let visited;
const wind=(lat,lon,t)=>{visited={lat,lon,t};return {tws:22,twd:10}};
let n=0;
for(const b of Object.values(boats))for(const sail of ['auto',...b.sails])for(const mode of ['HDG','TWA']){
 const boat={...b,sail,speedFactor:1.04,simulationSpeed:.9},to={...p,mode,signed:-47};
 const q=routeReadout(a,to,.5,wind,boat);assert(q);
 assert.equal(q.bsp,referenceSpeed(q.tws,q.twa,boat)*1.04*.9);
 assert.equal(q.twa,diff(q.hdg,10));assert.equal(q.hdg,mode==='HDG'?350:57);
 assert(Math.abs(Math.abs(visited.lon)-180)<1e-10);assert.equal(visited.t,150000);
 assert.equal(routeReadout(a,to,.5,()=>null,boat),null);
 n++;
}
const key=m=>m.key,old={manifest:{key:'old'},frames:[1]},current={manifest:{key:'new'},frames:[2]};
assert.equal(routeReadoutSource('old',[current,old],key),old);
assert.equal(routeReadoutSource('unknown',[current,old],key),null);
assert.equal(routeReadoutSource(null,[current,old],key),null);
console.log(n,'class / sail / steering mode tests passed; missing wind and forecast mismatch tested');

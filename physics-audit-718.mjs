// Aggregate comparison of the independent router against an optional local reference.
// No reference binary or individual reference polar tables are written or distributed.
import {readFileSync} from 'node:fs';
import {boats,speed,diff,bestVMG} from './core-7165.js';
import {allSailPolars} from './sail-polars-70.js';
import {loadReference} from './reference-714.js';

const path=process.argv[2];if(!path)throw Error('Provide your own local reference module path');
const wind=[2,4,6,8,12,16,20,23,25,27,30,34,35,37,40,45,50];
const angles=[11,20,26,30,35,40,45,50,60,75,90,100,110,120,125,130,140,145,155,160,170,180];
const cases=[],vmg=[];
for(const [key,b] of Object.entries(boats)){
 for(const sail of ['auto',...b.sails]){
  const boat={...b,sail,polar:allSailPolars[key][sail]||b.polar};
  for(const w of wind)for(const a of angles)cases.push({key,sail,boat,w,a,local:speed(w,a,boat)});
 }
 for(const w of wind)vmg.push({key,w,boat:{...b,sail:'auto'},local:bestVMG(w,b)});
}
const sampleBoat={...boats.class40,sail:'Genoa',polar:allSailPolars.class40.Genoa};
const observations=[{w:4,a:21,observed:1.6},{w:4,a:26,observed:2.3}].map(s=>({...s,local:speed(s.w,s.a,sampleBoat)}));
await loadReference(readFileSync(path));
function metrics(arr){const es=arr.map(r=>r.local-r.ref),n=es.length;return {n,mae:es.reduce((s,x)=>s+Math.abs(x),0)/n,rmse:Math.sqrt(es.reduce((s,x)=>s+x*x,0)/n),bias:es.reduce((s,x)=>s+x,0)/n,max:Math.max(...es.map(Math.abs))}}
for(const c of cases){c.ref=speed(c.w,c.a,c.boat);if(!Number.isFinite(c.ref)||!Number.isFinite(c.local)||c.ref<0||c.local<0)throw Error('Invalid speed');}
for(const c of vmg)c.ref=bestVMG(c.w,c.boat);
const summary=Object.keys(boats).map(key=>{
 const a=cases.filter(c=>c.key===key&&c.sail==='auto'),b=cases.filter(c=>c.key===key&&c.sail!=='auto'),v=vmg.filter(c=>c.key===key);
 return {boat:key,auto:metrics(a),fixed:metrics(b),highWindAuto:metrics(a.filter(c=>c.w>=25)),vmgAngleMAE:['up','down'].map(d=>v.reduce((s,c)=>s+diff(c.local[d].a,c.ref[d].a),0)/v.length)};
});
for(const s of observations) s.ref=speed(s.w,s.a,sampleBoat);
console.log(JSON.stringify({total:cases.length,vmgScenarios:vmg.length,summary,observations:observations.map(s=>({w:s.w,a:s.a,observed:s.observed,absLocalError:Math.abs(s.local-s.observed),absReferenceError:Math.abs(s.ref-s.observed)}))},null,2));

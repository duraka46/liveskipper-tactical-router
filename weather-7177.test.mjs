import assert from 'node:assert/strict';
import {weather as old} from './core-7165.js';
import {weather as next} from './weather-7177.js';
const t0=Date.UTC(2026,11,17),grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={offset:128,scale:.3};
const m={grid,encoding,steps:[0,3,6,9,12].map(h=>({valid_time:new Date(t0+h*3600000).toISOString()}))};let seed=17;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const frames=m.steps.map(()=>Uint8Array.from({length:grid.width*grid.height*2},()=>Math.floor(rand()*256)));
const q=Array.from({length:200000},(_,i)=>[i%11===0?90:i%11===1?-90:rand()*180-90,i%11===2?180:i%11===3?-180:rand()*1080-540,i%5===0?t0+(i%5)*10800000:t0+rand()*43200000]);
for(const a of q)assert.deepEqual(next(m,frames,...a),old(m,frames,...a));
for(const f of [old,next])for(const a of q.slice(0,20000))f(m,frames,...a);
const run=f=>{let s=performance.now(),sum=0;for(let i=0;i<3;i++)for(const a of q)sum+=f(m,frames,...a).tws;return {ms:performance.now()-s,sum}};
let runs=[];for(let i=0;i<3;i++){const a=i%2?run(next):run(old),b=i%2?run(old):run(next);assert.equal(a.sum,b.sum);runs.push(i%2?[b.ms,a.ms]:[a.ms,b.ms]);}
console.log(JSON.stringify({exact:q.length,runs,medianOld:runs.map(x=>x[0]).sort((a,b)=>a-b)[1],medianNew:runs.map(x=>x[1]).sort((a,b)=>a-b)[1]}));

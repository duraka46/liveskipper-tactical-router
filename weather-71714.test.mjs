import assert from 'node:assert/strict';
import {weather} from './weather-7177.js';
import {makeCalibratedWind} from './weather-71714.js';
import {correctedWind} from './performance-716.js';
const H=3600000,departure=Date.UTC(2026,0,1),grid={width:72,height:37,lat0:90,lon0:-180,dlat:-5,dlon:5,wrap_longitude:true},encoding={scale:.3,offset:128};
let seed=123456;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const wrap of [true,false]){
 const manifest={grid:{...grid,wrap_longitude:wrap},encoding,steps:[0,3,6,9,12].map(hour=>({hour,valid_time:new Date(departure+hour*H).toISOString()}))},frames=manifest.steps.map(()=>Uint8Array.from({length:grid.width*grid.height*2},()=>Math.floor(random()*256)));
 for(const calibration of [{windFactor:1,windOffset:0},{windFactor:.8,windOffset:13},{windFactor:1.13,windOffset:-12}]){
  const wind=makeCalibratedWind(manifest,frames,calibration);
  for(let i=0;i<10000;i++){const lat=random()*184-92,lon=random()*740-370,time=departure+(i%3===0?(i%5)*3*H:random()*12*H);assert.deepEqual(wind(lat,lon,time),correctedWind(weather(manifest,frames,lat,lon,time),calibration));}
  assert.equal(wind(0,0,departure-1),null);
  assert.equal(wind(0,0,NaN),null);
 }
}
console.log('PASS 60,000 exact wind comparisons including wrap, grid edges, exact forecast hours, random fractions, calibration, cache eviction and unavailable time');

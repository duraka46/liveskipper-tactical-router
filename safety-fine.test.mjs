import assert from 'node:assert/strict';
import {boats} from './core-7165.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
import {searchStrategicRoutes} from './strategic-search-7173.js';
import {refineStrategicNeighborhood as stable} from './strategic-neighborhood-7174.js';
import {refineStrategicNeighborhood as fine} from './strategic-neighborhood-718-fine.js';
import {selectEnduranceRoute as selectFine} from './endurance-select-718-integrated.js';
const H=3600000,departure=Date.UTC(2026,0,1),gate=lon=>({type:'gate',a:{lat:-.3,lon},b:{lat:.3,lon}});
const opts={start:{lat:0,lon:0},targets:[gate(2.8),gate(4)],departure,maxTime:departure+48*H,boat:{...boats.class40,sail:'auto',simulationSpeed:1,speedFactor:1},wind:()=>({tws:15,twd:220}),steeringMode:'auto',land:null};
const base=(await generateEnduranceDirect(opts))[0].result;
const seed=(await searchStrategicRoutes(base,opts)).candidates.find(c=>c.result.strategic?.leg===0).result;
const before=JSON.stringify(seed),enable={experimentalFine:true};
for(const [label,s,o] of [
 ['no seed',base,opts],['partial',{...seed,partial:true},opts],['TWA',seed,{...opts,steeringMode:'twa'}],['wrong start',seed,{...opts,start:{lat:1,lon:1}}],['wrong departure',seed,{...opts,departure:departure+H}],['one gate',seed,{...opts,targets:opts.targets.slice(0,1)}],['cancel',seed,{...opts,cancel:()=>true}],['short hold',{...seed,strategic:{...seed.strategic,hours:1}},opts],['later leg',{...seed,strategic:{...seed.strategic,leg:1}},opts]
]){const r=await fine(s,o,enable);assert.equal(r.tested,0,label);assert.equal(r.candidates.length,0,label)}
const blocked=await fine(seed,{...opts,land:{segment:()=>true}},enable);assert.equal(blocked.candidates.length,0);
let cancelled=false;
const mid=await fine(seed,{...opts,cancel:()=>cancelled},{...enable,onProgress:()=>{cancelled=true}});
assert.equal(mid.candidates.length,0);assert.equal(JSON.stringify(seed),before);
const fallback=await selectFine(seed,[],opts,[{id:'one',wind:opts.wind}]);assert.equal(fallback.ok,false);assert.equal(fallback.result,seed);
const partial={...seed,partial:true};
const bypass=await selectFine(partial,[],opts,[{id:'a',wind:opts.wind},{id:'b',wind:opts.wind}]);assert.equal(bypass.ok,false);assert.equal(bypass.result,partial);
const userCancel=await selectFine(seed,[],{...opts,cancel:()=>true},[{id:'a',wind:opts.wind},{id:'b',wind:opts.wind}]);assert.equal(userCancel.ok,false);assert.equal(userCancel.result,seed);
console.log('PASS 9 fine bypass conditions, land blocked, mid-cancel, immutability, missing GFS, partial, selector cancellation');

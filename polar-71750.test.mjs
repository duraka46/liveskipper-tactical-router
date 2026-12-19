import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boats,speed,diff} from './core-71750.js';
import {loadReference,boatId} from './reference-714.js';
const bytes=readFileSync(process.argv[2]);await loadReference(bytes);
const imports={'./sim_core_bg.js':{__wbg___wbindgen_throw_be289d5034ed271b(){throw Error('reference error')},__wbg___wbindgen_copy_to_typed_array_fc0809a4dec43528(){throw Error('unexpected operation')},__wbindgen_init_externref_table(){},__wbindgen_cast_0000000000000001(){throw Error('unexpected operation')}}};
const {instance}=await WebAssembly.instantiate(bytes,imports),e=instance.exports;
let n=0,max=0,modes=0,zeros=0;for(const b of Object.values(boats))for(const sail of ['auto',...b.sails]){modes++;const boat={...b,sail},id=boatId(b),sid=b.sails.indexOf(sail)+2;for(let i=0;i<=100;i++)for(let j=0;j<=180;j++){
 const w=i*.5,a=j,actual=speed(w,a,boat),expected=sail==='auto'?e.polar_speed_for_boat_wasm(id,w,a):e.polar_speed_for_boat_and_sail_wasm(id,sid,w,a);
 assert.equal(actual,expected,`${b.name}/${sail} ${w}/${a}`);assert.ok(Number.isFinite(actual)&&actual>=0);max=Math.max(max,Math.abs(actual-expected));if(actual===0)zeros++;n++;
}}
console.log(JSON.stringify({classes:Object.keys(boats).length,modes,cases:n,zeros,maxErrorKn:max,result:'PASS'}));

// Local user-provided WASM only. Cross-check native constant-grid step against
// the existing independent router integration, not the live game server.
import fs from 'node:fs';import {boats,integrateCommand,distance} from './core-7165.js';import {loadReference,boatId} from './reference-714.js';
const bytes=fs.readFileSync(process.argv[2]);await loadReference(bytes);
let e;const read=(p,n)=>new TextDecoder().decode(new Uint8Array(e.memory.buffer,p,n));
const imports={'./sim_core_bg.js':{__wbg___wbindgen_throw_be289d5034ed271b:(p,n)=>{throw Error(read(p,n))},__wbg___wbindgen_copy_to_typed_array_fc0809a4dec43528:(p,n,a)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength).set(new Uint8Array(e.memory.buffer,p,n)),__wbindgen_cast_0000000000000001:read,__wbindgen_init_externref_table:()=>{const t=e.__wbindgen_externrefs,i=t.grow(4);t.set(0,undefined);t.set(i,undefined);t.set(i+1,null);t.set(i+2,true);t.set(i+3,false)}}};
e=(await WebAssembly.instantiate(bytes,imports)).instance.exports;e.__wbindgen_start();
const engine=e.wasmsimengine_new();let maxPos=0,maxSpeed=0,n=0,worst=null;
for(const ms of [2,6,13,20]){
 const grid=new Float32Array(720*361*2);for(let i=0;i<grid.length;i+=2){grid[i]=0;grid[i+1]=-ms;}
 const ptr=e.__wbindgen_malloc(grid.byteLength,4);new Float32Array(e.memory.buffer,ptr,grid.length).set(grid);e.wasmsimengine_set_wind_grid(engine,ptr,grid.length);
 for(const boat of Object.values(boats)){
  const id=boatId(boat);e.wasmsimengine_set_boat_id(engine,id);
  for(const sail of ['auto',...boat.sails])for(const h of [35,60,90,120,160,180]){
   const sid=sail==='auto'?0:boat.sails.indexOf(sail)+2,st={lat:36,lon:-20,time:0},wind=()=>({tws:ms*1.9438444924406,twd:0});
   const [p,l]=e.wasmsimengine_step_boat_with_sail_on_grid(engine,st.lat,st.lon,h,sid,300),arr=new Float64Array(e.memory.buffer,p,l).slice();e.__wbindgen_free(p,l*8,8);
   const z=integrateCommand(st,{mode:'HDG',h},5,wind,{...boat,sail});if(!z||arr.length<3)throw Error('missing result');
   const pos=distance({lat:arr[0],lon:arr[1]},z),v=Math.abs(arr[2]-z.bsp);if(pos>maxPos){maxPos=pos;worst={boat:boat.name,sail,h,ms,arr:[...arr],bsp:z.bsp}}maxSpeed=Math.max(maxSpeed,v);n++;
  }
 }
}
console.log(JSON.stringify({cases:n,maxPositionNM:maxPos,maxSpeedKn:maxSpeed,worst}));

// Optional user-supplied reference module. No third-party binary is distributed.
let engine=null;
export const boatNames=['','LSK Mono','Imoca 2018','Figaro Beneteau 2','Class40','VOR65','Pogo 3','SolOceans','MW680F','Multi50 Trimaran','MOD70','LSK Maxi-Trimaran XXL','Foil MAX','AC72','Multi 6.4m','Tall Ship','Naish Windsurf','Xmas Whale'];
export function boatId(boat){return boatNames.indexOf(boat.name)}
export function hasReference(){return !!engine}
export async function loadReference(bytes){
 const mod=await WebAssembly.compile(bytes);
 const imports={'./sim_core_bg.js':{
 __wbg___wbindgen_throw_be289d5034ed271b(){throw Error('Reference module error')},
 __wbg___wbindgen_copy_to_typed_array_fc0809a4dec43528(){throw Error('Unsupported reference operation')},
 __wbindgen_init_externref_table(){},__wbindgen_cast_0000000000000001(){throw Error('Unsupported reference operation')}
 }};
 const e=(await WebAssembly.instantiate(mod,imports)).exports;
 if(typeof e.polar_speed_for_boat_wasm!=='function'||typeof e.polar_speed_for_boat_and_sail_wasm!=='function'||Math.abs(e.polar_speed_for_boat_wasm(12,23.6,149)-31.7048)>0.001)throw Error('Nepodržana verzija WASM modula');
 engine=e;
}
export function referenceSpeed(w,a,boat){
 const id=boatId(boat);if(!engine||id<1)return null;
 const n=boat.sails.indexOf(boat.sail);
 return n<0?engine.polar_speed_for_boat_wasm(id,w,a):engine.polar_speed_for_boat_and_sail_wasm(id,n+2,w,a);
}

// Treat the optional locally imported module as required for precision routing.
// No binary is embedded, fetched from the game, or distributed.
import {hasReference,boatId,referenceSpeed} from './reference-714.js';
export function referenceAvailable(boat){
 if(!hasReference()||!boat||boatId(boat)<1||!Array.isArray(boat.sails))return false;
 if(boat.sail!=null&&boat.sail!=='auto'&&!boat.sails.includes(boat.sail))return false;
 try{const probe=referenceSpeed(12,90,boat);return Number.isFinite(probe)&&probe>=0}catch{return false}
}
export function requireReference(boat){
 if(!referenceAvailable(boat))throw Error('Precizno rutiranje zahtijeva aktivan WASM za odabrani brod i jedro.');
 return true;
}
export function canCalculate({forecast,loading,routing,referenceState,referenceBytes,boat}){
 return !!forecast&&!loading&&!routing&&referenceState==='ready'&&!!referenceBytes&&referenceAvailable(boat);
}

// Serialize asynchronous IndexedDB restores and manual file imports. No stale
// request can mark the engine ready or overwrite the status of a newer one.
export function createReferenceQueue(onBegin){
 let generation=0,tail=Promise.resolve();
 return {
  begin(){const id=++generation;onBegin();return id;},
  isCurrent(id){return id===generation;},
  enqueue(id,task){
   const run=()=>id===generation?task(()=>id===generation):undefined;
   tail=tail.then(run,run);return tail;
  }
 };
}

import {referenceSpeed,hasReference,boatId} from './reference-714.js';

// Distinguish an unavailable polar from a valid zero-speed result. Do not
// depend on obsolete table names when the validated WASM is active.
export function sailAdvice(p,boat){
 if(!hasReference()||!boat||boatId(boat)<1||!Array.isArray(boat.sails)||!boat.sails.length||!Number.isFinite(p?.tws)||!Number.isFinite(p?.twa))return {status:'unavailable'};
 const rows=[];
 try{
  for(const name of boat.sails){
   const raw=referenceSpeed(p.tws,Math.abs(p.twa),{...boat,sail:name});
   if(!Number.isFinite(raw)||raw<0)return {status:'unavailable'};
   rows.push({name,v:raw*(boat.speedFactor??1)*(boat.simulationSpeed??1)});
  }
 }catch{return {status:'unavailable'};}
 rows.sort((a,b)=>b.v-a.v);
 if(!(rows[0].v>0))return {status:'stopped',rows};
 return {status:'sailing',best:rows[0],rows};
}
export function sailAdviceText(p,boat,format=v=>v.toFixed(1)){
 const result=sailAdvice(p,boat);
 if(result.status==='stopped')return '0 kn · sva jedra na ovom TWA';
 if(result.status==='unavailable')return 'Pojedinačni WASM polari nisu dostupni';
 return result.best.name+' · '+format(result.best.v)+' kn'+(boat.sail&&boat.sail!=='auto'?' · plan: '+boat.sail:'');
}

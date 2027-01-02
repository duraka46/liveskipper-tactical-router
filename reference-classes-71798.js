// New reference-only classes; the verified local LiveSkipper WASM contains
// both IDs already. No approximation or embedded game binary is introduced.
import {referenceSpeed,boatId} from './reference-714.js';
import {referenceAvailable as baseAvailable,canCalculate as baseCanCalculate} from './reference-guard-7175.js';
import {xmasWhale,sailAvailable,referenceAvailable as oldAvailable,requireReference as oldRequire,canCalculate as oldCanCalculate} from './whale-71757.js';
export {xmasWhale,sailAvailable};
export const newReferenceBoats={
 soloceans:{name:'SolOceans',dead:0,max:25.5,sails:['Foresail','Genoa Jib','Code 0','Spinnaker'],polar:null,referenceOnly:true},
 tallship:{name:'Tall Ship',dead:10,max:23.5,sails:['ForeSail','Mizzen','Jigger'],polar:null,referenceOnly:true}
};
const definitions=Object.values(newReferenceBoats);
const find=boat=>definitions.find(b=>b.name===boat?.name);
export const isNewReferenceClass=boat=>!!find(boat);
// Match several distinct sail/angle probes against the verified December 26
// engine. Reject an unknown/changed module rather than silently using a
// different class, default sail, or fallback polar.
const probes={
 'SolOceans':{id:7,rows:[[45,[10.75,10.56,.16,.16]],[90,[9.25,12.76,15.78,14.91]],[150,[5.14,8.7,13.27,17.53]]]},
 'Tall Ship':{id:15,rows:[[45,[7.87,2.45,2.21]],[90,[12.9,13.79,12.41]],[150,[7.31,15.48,15.58]]]}
};
export function referenceAvailable(boat){
 const def=find(boat);
 if(!def)return oldAvailable(boat);
 if(!baseAvailable(boat)||boat.referenceOnly!==true||boat.sails.length!==def.sails.length||boat.sails.some((s,i)=>s!==def.sails[i]))return false;
 try{
  const {id,rows}=probes[def.name];if(boatId(boat)!==id)return false;
  const close=(actual,expected)=>Number.isFinite(actual)&&Math.abs(actual-expected)<.0001;
  for(const [angle,expected] of rows){
   const values=def.sails.map(sail=>referenceSpeed(20,angle,{...boat,sail}));
   if(values.some((v,i)=>!close(v,expected[i]))||!close(referenceSpeed(20,angle,{...boat,sail:'auto'}),Math.max(...expected)))return false;
  }
  return true;
 }catch{return false;}
}
export function requireReference(boat){
 if(!isNewReferenceClass(boat))return oldRequire(boat);
 if(!referenceAvailable(boat))throw Error('Precizno rutiranje ove klase zahtijeva potvrđene WASM polare i jedra.');
 return true;
}
export function canCalculate(args){
 return isNewReferenceClass(args?.boat)?baseCanCalculate(args)&&referenceAvailable(args.boat):oldCanCalculate(args);
}

// Special LiveSkipper class: exact local reference engine only, no fallback polar.
import {referenceSpeed} from './reference-714.js';
import {referenceAvailable as baseAvailable,canCalculate as baseCanCalculate} from './reference-guard-7175.js';
export const xmasWhale={name:'Xmas Whale',dead:0,max:100,sails:['Xmas Star','Xmas Tree'],polar:null,referenceOnly:true};
export function sailAvailable(boat,tables,name){
 return boat.referenceOnly===true?boat.sails.includes(name):Object.hasOwn(tables,name);
}
export function referenceAvailable(boat){
 if(!baseAvailable(boat))return false;
 if(!boat.referenceOnly)return true;
 try{
  // Reject reference engines without the special class or its individual sails.
  const sp=(w,a,sail)=>referenceSpeed(w,a,{...boat,sail});
  const auto=sp(30,180,'auto'),star=sp(30,180,'Xmas Star'),tree=sp(30,180,'Xmas Tree');
  return Math.abs(auto-100)<.001&&Number.isFinite(star)&&star>0&&star<=100&&Math.abs(tree-100)<.001&&sp(20,0,'auto')>0&&sp(20,30,'Xmas Star')>0;
 }catch{return false;}
}
export function requireReference(boat){
 if(!referenceAvailable(boat))throw Error('Precizno rutiranje zahtijeva aktivan WASM za odabrani brod i jedro.');
 return true;
}
export function canCalculate(args){return baseCanCalculate(args)&&(!args.boat.referenceOnly||referenceAvailable(args.boat));}

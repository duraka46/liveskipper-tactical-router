import {evaluateOpportunity} from './route-alert-7173.js';
import {weather,makeLand} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {requireReference} from './reference-guard-7175.js';
import {correctedWind} from './performance-716.js';
self.onmessage=async({data:m})=>{
 try{
  const {reference,manifest,frames,calibration,referenceBytes,options,config}=m;
  if(!referenceBytes)throw Error('WASM nedostaje u pozadinskoj provjeri');await loadReference(referenceBytes);requireReference(options.boat);
  let land=null;
  if(options.avoid){const r=await fetch('./land10.json');if(!r.ok)throw Error('Maska kopna nije dostupna');land=makeLand(await r.json())}
  const wind=(lat,lon,t)=>correctedWind(weather(manifest,frames,lat,lon,t),calibration);
  const result=await evaluateOpportunity(reference,{...options,wind,land},config);
  self.postMessage(result);
 }catch(e){self.postMessage({ok:false,reason:e.message})}
};

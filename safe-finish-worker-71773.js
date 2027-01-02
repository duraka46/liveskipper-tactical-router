import {loadReference} from './reference-714.js';
import {requireReference} from './whale-71757.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadRegionalLand} from './land-galicia-71749.js';
import {loadNorwayLand,norwayRelevant} from './land-north-71771.js';
import {directedTargets} from './gate-direction-71740.js';
import {findSafeFinish,canCheckFinish} from './safe-finish-71773.js';
self.onmessage=async({data:m})=>{
 try{
  const {context:c,base}=m,o={...c.options,targets:directedTargets(c.options.targets),notBefore:m.notBefore};
  if(!canCheckFinish(base,o))return self.postMessage({result:null});
  await loadReference(c.referenceBytes);requireReference(o.boat);
  o.land=await (norwayRelevant(o.start,o.targets)?loadNorwayLand(fetch,null,false):loadRegionalLand());
  o.wind=makeCalibratedWind(c.manifest,c.frames,c.calibration);
  self.postMessage({result:await findSafeFinish(base,o)});
 }catch{self.postMessage({result:null});}
};

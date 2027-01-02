// Retain actual independently calculated routes. Do not equate routes based
// on rounded endpoint/time, or on TWA alone (the actual initial heading
// matters to the game's integer-degree TWA controller).
export const pathKey=path=>JSON.stringify(path.map(p=>[p.lat,p.lon,p.time,p.hdg,p.actualHdg,p.mode,p.signed,p.leg,p.finished,p.gateCrossed,p.buoy]));
const nested=['rawRoute','searchAlternatives','optimizationCandidates','enduranceAlternatives'];
export function collectRoutes(...roots){
 const seen=new Set(),objects=new Set(),out=[];
 function visit(r){
  if(!r||typeof r!=='object'||objects.has(r))return;
  objects.add(r);
  if(Array.isArray(r)){for(const a of r)visit(a);return;}
  if(r.path?.length){
   const key=pathKey(r.path);
   if(!seen.has(key)){
    seen.add(key);
    const {rawRoute,searchAlternatives,optimizationCandidates,enduranceAlternatives,candidates,...clean}=r;
    out.push(clean);
   }
   for(const p of r.candidates??[]){if(Array.isArray(p)&&p.length>1&&!r.partial){const {risk,commandAudit,gateAudit,rawRoute,searchAlternatives,optimizationCandidates,enduranceAlternatives,candidates,...meta}=r;visit({...meta,path:p,iso:[]});}}
  }
  for(const k of nested)visit(r[k]);
 }
 for(const root of roots)visit(root);
 return out;
}

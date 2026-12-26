// The current forecast still follows latest.manifest_url. This helper is
// used solely for the old-cycle map comparison when its legacy filename
// is no longer published; do not alter the solver or the forecast itself.
export async function previousManifest(run,current,get,validate){
 if(typeof run!=='string'||!/^\d{10}$/.test(run))throw Error('Neispravan GFS ciklus');
 const extended=current?.steps?.at(-1)?.hour===384;
 const names=extended?['manifest_384.json','manifest.json']:['manifest.json','manifest_384.json'];
 for(let i=0;i<names.length;i++){
  let manifest;
  try{manifest=await get('runs/'+run+'/'+names[i]);}
  catch(e){if(i===0&&/^HTTP 404$/.test(e?.message??''))continue;throw e;}
  const m=validate(manifest);
  if(m.run_id!==run)throw Error('Neodgovarajući ciklus');
  if(names[i]==='manifest_384.json'&&m.steps.at(-1)?.hour!==384)throw Error('Neodgovarajući GFS horizont');
  return m;
 }
 throw Error('Prethodni GFS nije dostupan');
}
export const horizonLabel=manifest=>{
 const h=manifest?.steps?.at(-1)?.hour;
 return Number.isFinite(h)&&h>0?'Cijela dostupna prognoza ('+(h%24===0?h/24+' dana':h+' h')+')':'Cijela dostupna prognoza';
};

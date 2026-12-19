// Virtual LiveSkipper obstacle patch. Approximate exclusion zone, not surveyed coastline.
// Avgo / Chytra: GTP 36°05′38.74″N 22°59′53″E; Wikimedia 36°05′41.4″N 22°59′51.8″E.
// Conservative radius covers the small rocky island plus clearance for the game.
export const avgoProtection = (() => {
  const lat=36.095, lon=22.998, radiusNM=0.45, ring=[];
  for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32;
    ring.push([lon+radiusNM*Math.cos(a)/(60*Math.cos(lat*Math.PI/180)),lat+radiusNM*Math.sin(a)/60]);
  }
  ring.push([...ring[0]]);
  return {type:'Feature',properties:{name:'Avgo / Chytra',kind:'approximate-exclusion',radiusNM},geometry:{type:'Polygon',coordinates:[ring]}};
})();
export function withIslandProtection(data){
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Neispravna maska kopna');
  if(data.features.some(f=>f.properties?.kind==='approximate-exclusion'&&f.properties?.name===avgoProtection.properties.name))return data;
  return {...data,features:[...data.features,avgoProtection]};
}

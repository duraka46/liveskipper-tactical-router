// Feed verified background plan records back to the exact same locked-TWA
// solver as independent historical hints. Never trust a saved ETA/audit at a
// new fix: all candidates are resailed and audited by the existing solver.
import {liveWhaleSeeds} from './whale-incumbent-71829.js';
import {archivedSeeds} from './stable-history-71761.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {distance} from './core-71750.js';
const isGate=g=>g?.type==='gate';
function same(a,b){
 if(isGate(a)&&isGate(b))return (distance(a.a,b.a)<.00002&&distance(a.b,b.b)<.00002)||(distance(a.a,b.b)<.00002&&distance(a.b,b.a)<.00002);
 return !isGate(a)&&!isGate(b)&&Number.isFinite(a?.lat)&&Number.isFinite(b?.lat)&&!!a.buoy===!!b.buoy&&distance(a,b)<.00002;
}
const matches=(marks,targets)=>marks.length>=targets.length&&marks.some((_,i)=>i+targets.length<=marks.length&&targets.every((g,j)=>same(g,marks[i+j])));
const pure=r=>r?.path?.length>1&&r.path.length<=20000&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180);
const key=r=>JSON.stringify([r.path[0].lat,r.path[0].lon,r.path[0].time,r.path.at(-1).time,displayedGroups(r.path).map(g=>[g.leg,g.key,g.end.time])]);
export function whaleAlertSeedPack(records,opts){
 if(opts?.boat?.name!=='Xmas Whale'||opts.boat.referenceOnly!==true||!opts.targets?.length)return {seeds:[],key:''};
 const seeds=[],seen=new Set(),recordsSeen=new Set();
 for(const r of records??[]){
  if(recordsSeen.size>=2)break;
  try{
   if(r?.version!==1||r.boat!==opts.boat.name||!Array.isArray(r.marks)||!pure(r))continue;
   const targets=[opts.targets,...(opts.targets.length>1?[opts.targets.slice(0,1)]:[])].filter(t=>matches(r.marks,t));
   if(!targets.length)continue;
   const id=key(r);if(recordsSeen.has(id))continue;
   let added=false;
   for(const t of targets){
    const o={...opts,targets:t,steeringMode:'twa'};
    for(const seed of [...liveWhaleSeeds(r,o),...archivedSeeds(r,o).map(v=>v.seed)]){
     if(!pure(seed)||seed.path[0].time!==opts.departure||distance(seed.path[0],opts.start)>.00001)continue;
     const k=key(seed);if(seen.has(k))continue;
     seen.add(k);added=true;seeds.push({...seed,alertSeed:true});
    }
   }
   if(added)recordsSeen.add(id);
  }catch{/* malformed/incompatible archive is only a hint; no effect */}
 }
 // The cache identity changes once when new eligible commands arrive.
 // Subsequent calculations with unchanged inputs and hints can reuse a
 // fully audited cached plan without rerunning the expensive search.
 return {seeds,key:seeds.length?JSON.stringify([...seen].sort()):''};
}

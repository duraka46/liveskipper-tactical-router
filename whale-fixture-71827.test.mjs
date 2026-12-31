import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadRegionalLand} from './land-galicia-71749.js';
import {solvePureWhaleRoute,onlyTwa} from './whale-pure-twa-71827.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {whaleHorizon,exactArchivedRoute,challengeArchivedOcean} from './whale-ocean-71826.js';
import {searchLeg} from './whale-twa-search-71821.js';
const [, , wasm,exportPath,mode='full',previousExport]=process.argv;
if(!wasm||!exportPath){console.log('Usage: node whale-fixture-71827.test.mjs reference.wasm debug.json [full|gate|archived]');process.exit(0);}
const d=JSON.parse(await fs.readFile(exportPath));
await loadReference(await fs.readFile(wasm));
const {rows,cols,frames:packed}=d.crop,g=d.forecast.grid;
const frames=packed.map(f=>{let src=Buffer.from(f,'base64'),out=new Uint8Array(g.width*g.height*2).fill(128),i=0;for(let r of rows)for(let c of cols){let off=2*(r*g.width+c);out[off]=src[i++];out[off+1]=src[i++];}return out;});
const raw=makeCalibratedWind(d.forecast,frames,d.calibration),wind=(lat,lon,t)=>{const x=(lon-g.lon0)/g.dlon,y=(lat-g.lat0)/g.dlat;if(x<cols[0]||x>cols.at(-1)||y<rows[0]||y>rows.at(-1))return null;return raw(lat,lon,t);};
const land=await loadRegionalLand(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))}));
let o={...d.options,land,wind,maxTime:d.options.maxTime},seed=d.result;
const fmt=t=>new Date(t).toLocaleString('hr-HR',{timeZone:'Europe/Zagreb',hour12:false}),eta=r=>r.path.at(-1).time;
if(mode==='gate'||mode==='gate-full'){
 seed={...seed,path:seed.path.slice(0,seed.path.findIndex(p=>p.gateCrossed)+1),partial:false,completedLegs:1,remaining:0};
 o={...o,targets:o.targets.slice(0,1),markSettings:o.markSettings.slice(0,1)};
}
const audit=await verifyFinal(seed,o);assert(audit.checked,JSON.stringify(audit));console.log('SEED',fmt(eta(seed)),JSON.stringify(audit),'max',fmt(o.maxTime));
let last=0;
const progress=p=>{if(Date.now()-last>8000){last=Date.now();console.log('PROGRESS',p.phase,p.leg,p.profile,p.remaining,p.tested,p.eta&&fmt(p.eta));}};
const t=performance.now();
let result;
if(mode==='archived'){const a=await exactArchivedRoute([seed],o);assert(a);result=await challengeArchivedOcean(a,o,searchLeg,progress);}
else result=await solvePureWhaleRoute(o,{seeds:previousExport?[JSON.parse(await fs.readFile(previousExport)).result]:[seed],earlyCorridors:mode==='full'||mode==='gate-full',...(mode==='gate'?{search:async()=>null}:{}),progress});
assert(result);assert(!result.partial);assert(onlyTwa(result));const actual=await verifyFinal(result,o);assert(actual.checked,JSON.stringify(actual));
console.log('RESULT',mode,fmt(eta(result)),Math.round(performance.now()-t),JSON.stringify(actual),JSON.stringify(result.whalePureTwa?.legs?.map(l=>({directGate:l.directGate,searches:l.searches,maneuverOptimization:l.maneuverOptimization}))));
if((mode==='gate'||mode==='gate-full')&&!previousExport)assert(eta(result)<=eta(seed)+1,'verified gate ETA must not worsen');

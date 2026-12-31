// Optional private forecast/WASM regression. Never bundle the game binary
// or a user's debug export in the repository.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadGalapagosContextLand} from './land-galapagos-71830.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {searchLeg} from './whale-twa-search-71821.js';
import {refineWhaleGateTail} from './whale-gate-tail-71831.js';
import {solvePureWhaleRoute,onlyTwa} from './whale-pure-twa-71831.js';
const [, , wasm,exportPath,mode='tail']=process.argv;
if(!wasm||!exportPath){console.log('Usage: node whale-gate-tail-fixture-71831.test.mjs reference.wasm debug.json [tail|solver]');process.exit(0);}
const d=JSON.parse(await fs.readFile(exportPath));
await loadReference(await fs.readFile(wasm));
const {rows,cols,frames:packed}=d.crop,g=d.forecast.grid;
const frames=packed.map(f=>{let src=Buffer.from(f,'base64'),out=new Uint8Array(g.width*g.height*2).fill(128),i=0;for(let r of rows)for(let c of cols){let off=2*(r*g.width+c);out[off]=src[i++];out[off+1]=src[i++];}return out;});
const raw=makeCalibratedWind(d.forecast,frames,d.calibration),wind=(lat,lon,t)=>{const x=(lon-g.lon0)/g.dlon,y=(lat-g.lat0)/g.dlat;if(x<cols[0]||x>cols.at(-1)||y<rows[0]||y>rows.at(-1))return null;return raw(lat,lon,t);};
const load=async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))});
const land=await loadGalapagosContextLand(load,d.options,false);
const p=d.result.path.slice(0,d.result.path.findIndex(x=>x.gateCrossed)+1);
assert(p.length>1&&p.at(-1).gateCrossed,'Need a complete first-gate export');
const baseline={path:p,partial:false,completedLegs:1,remaining:0};
const o={...d.options,targets:d.options.targets.slice(0,1),markSettings:d.options.markSettings.slice(0,1),land,wind,maxTime:p.at(-1).time+7200000};
baseline.commandAudit=await verifyFinal(baseline,o);assert(baseline.commandAudit.checked);
const start=performance.now();
let result;
if(mode==='solver')result=await solvePureWhaleRoute(o,{seeds:[baseline]});
else{
 const a=await refineWhaleGateTail(baseline,o,{search:searchLeg});
 const b=await refineWhaleGateTail(baseline,o,{search:searchLeg});
 assert.deepEqual(a,b);result=a.route;console.log('tail diagnostics:',a.report);
}
assert(onlyTwa(result)&&!result.partial);
const audit=await verifyFinal(result,o);assert(audit.checked,JSON.stringify(audit));
assert(result.path.at(-1).time<=baseline.path.at(-1).time);
console.log('Verified ETA',new Date(result.path.at(-1).time).toISOString(),'saved seconds',(baseline.path.at(-1).time-result.path.at(-1).time)/1000,'ms elapsed',Math.round(performance.now()-start));

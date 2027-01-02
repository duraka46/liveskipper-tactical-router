import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadGalapagosLand} from './land-galapagos-71830.js';
import {solvePureWhaleRoute,onlyTwa} from './whale-pure-twa-71830.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
const [, , wasm,exportPath]=process.argv;
if(!wasm||!exportPath){console.log('Usage: node galapagos-coast-route-71830.test.mjs reference.wasm debug.json');process.exit(0);}
const d=JSON.parse(await fs.readFile(exportPath));
await loadReference(await fs.readFile(wasm));
const {rows,cols,frames:packed}=d.crop,g=d.forecast.grid;
const frames=packed.map(f=>{let src=Buffer.from(f,'base64'),out=new Uint8Array(g.width*g.height*2).fill(128),i=0;for(let r of rows)for(let c of cols){let off=2*(r*g.width+c);out[off]=src[i++];out[off+1]=src[i++];}return out;});
const raw=makeCalibratedWind(d.forecast,frames,d.calibration),wind=(lat,lon,t)=>{const x=(lon-g.lon0)/g.dlon,y=(lat-g.lat0)/g.dlat;if(x<cols[0]||x>cols.at(-1)||y<rows[0]||y>rows.at(-1))return null;return raw(lat,lon,t);};
const load=async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL(p,import.meta.url)))});
const land=await loadGalapagosLand(load,null,false);
const o={...d.options,land,wind},seed=d.result,fmt=t=>new Date(t).toLocaleString('hr-HR',{timeZone:'Europe/Zagreb',hour12:false});
const oldAudit=await verifyFinal(seed,o);console.log('OLD AUDIT',JSON.stringify(oldAudit));
assert(!oldAudit.checked,'old path must be rejected for OSM coastline');
const firstHit=seed.path.findIndex((p,i)=>i>0&&land.segment(seed.path[i-1],p));console.log('HIT',firstHit,fmt(seed.path[firstHit].time),seed.path[firstHit].lat,seed.path[firstHit].lon);
let last=0;
const progress=p=>{if(Date.now()-last>7000){last=Date.now();console.log('PROGRESS',p.phase,p.leg,p.profile,p.remaining,p.tested,p.eta&&fmt(p.eta));}};
const t=performance.now();const result=await solvePureWhaleRoute(o,{seeds:[seed],progress,earlyCorridors:true});
const audit=await verifyFinal(result,o);assert(!result.partial&&onlyTwa(result)&&audit.checked,JSON.stringify(audit));assert(!result.path.some((p,i)=>i>0&&land.segment(result.path[i-1],p)));console.log('RESULT',fmt(result.path.at(-1).time),'elapsed',Math.round(performance.now()-t),JSON.stringify(audit));
for(const gr of displayedGroups(result.path))console.log('CMD',fmt(gr.start.time),result.path[gr.first].signed,fmt(gr.end.time),gr.end.lat,gr.end.lon);


import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bestWhaleIncumbent,whaleInputKey,cachedWhaleRoute,retainWhaleHistory,pinWhalePlan,compactWhalePins,uniqueWhaleSeeds,liveWhaleSeeds,identifyWhalePlan} from './whale-incumbent-71829.js';
import {replayArchived} from './stable-history-71761.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {loadReference} from './reference-714.js';
import {makeCalibratedWind} from './weather-71745.js';
import {loadRegionalLand} from './land-galicia-71749.js';
const H=3600000;
const boat={name:'Xmas Whale',referenceOnly:true},o={boat,start:{lat:1,lon:2},departure:1000,targets:[{type:'gate',a:{lat:0,lon:2},b:{lat:0,lon:3}}],maxTime:H,avoid:true};
const key=whaleInputKey(o,'2026123106@publish',{speedFactor:1});
const sample={path:[{...o.start,time:o.departure},{lat:0,lon:2.5,time:H,mode:'TWA',signed:35,hdg:180,leg:0,finished:true}],partial:false,completedLegs:1,commandAudit:{checked:true},whalePureTwa:{status:'verified'},whaleInputKey:key};
test('five identical input clicks reuse exactly the saved fastest plan',()=>{
 for(let i=0;i<5;i++)assert.equal(cachedWhaleRoute(sample,whaleInputKey({...o},'2026123106@publish',{speedFactor:1})),sample);
 for(const opts of [{...o,departure:1001},{...o,start:{lat:1.00001,lon:2}},{...o,targets:[...o.targets,...o.targets]},{...o,maxTime:H+1},{...o,boat:{...boat,sail:'other'}}])assert.equal(cachedWhaleRoute(sample,whaleInputKey(opts,'2026123106@publish',{speedFactor:1})),null);
 assert.equal(cachedWhaleRoute(sample,whaleInputKey(o,'2026123112@publish',{speedFactor:1})),null);
 assert.equal(cachedWhaleRoute(sample,whaleInputKey(o,'2026123106@publish',{speedFactor:1.01})),null);
 assert.equal(cachedWhaleRoute({...sample,partial:true},key),null);
 assert.equal(cachedWhaleRoute({...sample,commandAudit:{checked:false}},key),null);
 assert.equal(cachedWhaleRoute({...sample,whaleInputKey:null},null),null);
});
test('switching gate/full scope retains prior fastest route in both scopes',()=>{
 const make=(count,i)=>({boat:boat.name,marks:Array.from({length:count},(_,j)=>({lat:j,lon:0})),path:[{lat:0,lon:0,time:i},{lat:0,lon:0,time:1000+i,leg:0,mode:'TWA',signed:35,finished:true}]});
 const full=make(2,0),gate=make(1,1);
 let h=retainWhaleHistory([full],gate);
 for(let i=2;i<12;i++)h=retainWhaleHistory(h,make(1,i));
 assert(h.includes(full));assert(h.includes(gate));assert(h.length<=12);
 h=retainWhaleHistory(h,make(2,13));assert(h.includes(full));assert(h.includes(gate));
});
test('no prior route may win on a different starting position, mixed HDG, or missing crossing',async()=>{
 const r=await bestWhaleIncumbent([sample,{...sample,path:[sample.path[0],{...sample.path[1],mode:'HDG'}]}],{...o,start:{lat:2,lon:2}});
 assert.equal(r.route,null);
});
const fixture=process.env.WHALE_FIXTURE,wasm=process.env.WHALE_WASM;
test('real game export: re-sail multiple complete candidates, choose fastest regardless of order, reject stale ETA',{skip:!fixture||!wasm},async()=>{
 const d=JSON.parse(await readFile(fixture));await loadReference(await readFile(wasm));
 const {rows,cols,frames:packed}=d.crop,g=d.forecast.grid;
 const frames=packed.map(f=>{let src=Buffer.from(f,'base64'),out=new Uint8Array(g.width*g.height*2).fill(128),i=0;for(let r of rows)for(let c of cols){let off=2*(r*g.width+c);out[off]=src[i++];out[off+1]=src[i++];}return out;});
 const wind=makeCalibratedWind(d.forecast,frames,d.calibration),land=await loadRegionalLand(async p=>({ok:true,json:async()=>JSON.parse(await readFile(new URL(p,import.meta.url)))}));
 const opt={...d.options,targets:d.options.targets.slice(0,1),markSettings:d.options.markSettings.slice(0,1),wind,land};
 const seed={...d.result,path:d.result.path.slice(0,d.result.path.findIndex(p=>p.gateCrossed)+1),partial:false,completedLegs:1};
 assert((await verifyFinal(seed,opt)).checked);
 const candidates=[seed];
 for(const file of (process.env.WHALE_ALTERNATIVES??'').split(';').filter(Boolean)){const alt=JSON.parse(await readFile(file));if((await verifyFinal(alt,opt)).checked)candidates.push(alt);}
 // Change earlier hold lengths; re-sail them physically, not just ETA edits.
 const t=seed.path[0].time,first=seed.path[1].signed;
 const i=seed.path.findIndex((p,i)=>i>0&&p.signed!==first);
 for(const delta of [-120000,-60000,60000,120000,240000]){
  const end=seed.path[i-1].time;
  const path=seed.path.map((p,j)=>j===0?p:{...p,time:p.time+(p.time<=end?delta*(p.time-t)/(end-t):delta)});
  const alt=await replayArchived({...seed,path},opt,false);
  if(alt&&(await verifyFinal(alt,opt)).checked)candidates.push(alt);
 }
 assert(candidates.length>1,'need actual competing schedules');
 candidates.sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time);
 const fastest=candidates[0],slowest=candidates.at(-1);
 assert(slowest.path.at(-1).time>fastest.path.at(-1).time+10);
 for(let i=0;i<5;i++){
  const order=i%2?[...candidates]:[...candidates].reverse();
  const r=await bestWhaleIncumbent(order,opt);assert(r.route);assert.equal(r.route.path.at(-1).time,fastest.path.at(-1).time);assert((await verifyFinal(r.route,opt)).checked);
 }
 const shifted={...opt,departure:opt.departure+60000};
 assert.equal((await bestWhaleIncumbent([seed],shifted)).route,null);
 // A time-shifted geometry is not an ETA: returned route must be newly audited.
 const reanchor={...seed,path:seed.path.map(p=>({...p,time:p.time+60000}))};
 const r=await bestWhaleIncumbent([reanchor],shifted);if(r.route)assert((await verifyFinal(r.route,shifted)).checked);
 console.log('REAL CANDIDATES:',candidates.length,'fastest:',new Date(fastest.path.at(-1).time).toISOString(),'slowest:',new Date(slowest.path.at(-1).time).toISOString());
});

test('new release is wired for Whale only',async()=>{
 const files=['app-71829.js','router-worker-71829.js','router-worker-71829-norway.js','router-worker-71829-svalbard.js','router-worker-jakarta-whale-71829.js','route-alert-71829.js'];
 for(const name of files)assert((await readFile(new URL(name,import.meta.url),'utf8')).includes("from './whale-pure-twa-71829.js'"));
 const app=await readFile(new URL('app-71829.js',import.meta.url),'utf8'),old=await readFile(new URL('app-71828.js',import.meta.url),'utf8');
 const selector=s=>s.split('\n').find(l=>l.startsWith('const workerFile='));assert.equal(selector(app).replaceAll('71829','71828'),selector(old));
 assert((await readFile(new URL('race-71829.html',import.meta.url),'utf8')).includes('app-71829.js'));
});

test('lost visible route: persist both best and latest, restore command boundaries, never fake cache hit',()=>{
 const base={...sample,whalePlanScope:'gate-A'},mk=(i)=>({...base,path:[{...base.path[0],time:1000+i},{...base.path[1],time:H+i*1000}]});
 let pins=pinWhalePlan([],base);
 for(let i=1;i<=8;i++)pins=pinWhalePlan(pins,mk(i));
 assert.equal(pins.length,2);assert(pins.some(r=>r.path.at(-1).time===H));assert(pins.some(r=>r.path.at(-1).time===H+8000));
 pins=pinWhalePlan(pins,{...mk(9),whalePlanScope:'full-A'});assert(pins.some(r=>identifyWhalePlan(r)==='gate-A'&&r.path.at(-1).time===H));
 const restored=JSON.parse(JSON.stringify(compactWhalePins(pins)));assert.equal(restored.length,3);assert.equal(cachedWhaleRoute(restored[0],key),null);
 const seeds=uniqueWhaleSeeds([undefined,...restored,...restored]);assert.equal(seeds.length,3);assert(seeds.some(r=>r.path.at(-1).time===H));
});

test('capture before fresh-fix invalidation and preserve on every invalidation',async()=>{
 const code=await readFile(new URL('app-71829.js',import.meta.url),'utf8');
 const click=code.slice(code.indexOf("$('calculate').onclick="));
 assert(click.indexOf('const priorBeforeFix=routeOptions[0]')<click.indexOf('ownPosition?.ensureFresh()'));
 assert(click.includes('uniqueWhaleSeeds([prior,priorBeforeFix,...whalePinned,...whaleCache.values()])'));
 assert(code.includes('function invalidate(){preserveWhale(routeOptions[0]);'));
 assert(code.includes("if(positionPreparing&&identifyWhalePlan(routeOptions[0]))"));
 assert(code.includes('compactWhalePins(whalePinned)'));
});

test('real route clip retains timed turns at the advanced clock, position projection and scope',()=>{
 const p={path:[{lat:1,lon:2,time:0,total:0},{lat:.75,lon:2,time:100000,total:15,mode:'TWA',signed:35,hdg:180,leg:0},{lat:.5,lon:2,time:200000,total:30,mode:'TWA',signed:35,hdg:180,leg:0},{lat:0,lon:2.5,time:400000,total:70,mode:'TWA',signed:-40,hdg:140,leg:0,finished:true},{lat:-1,lon:2.5,time:700000,total:130,mode:'TWA',signed:35,hdg:180,leg:1,finished:true}],partial:false};
 const target={type:'gate',a:{lat:0,lon:2},b:{lat:0,lon:3}},o={start:{lat:.76,lon:2},departure:100000,targets:[target]};
 const a=liveWhaleSeeds(p,o);assert.equal(a.length,2);assert(a.some(r=>r.liveAnchor==='clock'&&r.path.at(-1).time===400000));
 assert(a.every(r=>r.path[0].lat===o.start.lat&&r.path[0].time===o.departure&&r.path.filter(p=>p.finished).length===1));
 const b=liveWhaleSeeds(p,{...o,targets:[target,{type:'gate',a:{lat:-1,lon:2},b:{lat:-1,lon:3}}]});assert(b.length>0&&b.every(r=>r.path.filter(p=>p.finished).length===2));
 assert.equal(liveWhaleSeeds(p,{...o,start:{lat:30,lon:30}}).length,0);
});

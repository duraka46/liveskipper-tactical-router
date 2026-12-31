import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {whaleAlertSeedPack} from './whale-alert-seeds-71833.js';
import {bestWhaleIncumbent,whaleInputKey,cachedWhaleRoute} from './whale-incumbent-71829.js';
import {evaluateOpportunity} from './route-alert-71833.js';
import {stableHistoryRecord} from './stable-history-71761.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {integrateCommand,positionAt} from './core-71750.js';
import {loadReference} from './reference-714.js';
const H=3600000,MIN=60000,departure=Date.UTC(2026,11,31,12),boat={name:'Xmas Whale',referenceOnly:true,dead:0,max:100,sails:['Xmas Star','Xmas Tree'],polar:null,sail:'auto',simulationSpeed:1,speedFactor:1};
const goal={type:'gate',a:{lat:0,lon:-.5},b:{lat:0,lon:.5}},opts={boat,start:{lat:.2,lon:0},departure,targets:[goal],whaleNextGate:true,steeringMode:'twa',routeStrategy:'race',maxTime:departure+24*H,avoid:true,land:{segment:()=>false,point:()=>false},wind:()=>({tws:10,twd:0})};
const record={version:1,boat:boat.name,marks:[goal],path:[{...opts.start,time:departure,total:0},{lat:.1,lon:0,time:departure+H,total:6,mode:'TWA',signed:-180,hdg:180,leg:0},{lat:0,lon:0,time:departure+2*H,total:12,mode:'TWA',signed:-180,hdg:180,leg:0,finished:true}]};
test('alert hint anchors exactly and deterministically; duplicates and wrong class/mark/HDG are rejected',()=>{
 const a=whaleAlertSeedPack([record,record],opts);assert(a.seeds.length>0);assert(a.key);assert.deepEqual(a,whaleAlertSeedPack([record],opts));
 assert(a.seeds.every(p=>p.path[0].time===opts.departure&&p.path[0].lat===opts.start.lat&&!p.commandAudit));
 for(const r of [{...record,boat:'Class40'},{...record,marks:[{...goal,a:{lat:0,lon:-1}}]},{...record,path:[record.path[0],{...record.path[1],mode:'HDG'},record.path[2]]}])assert.equal(whaleAlertSeedPack([r],opts).seeds.length,0);
 assert.equal(whaleAlertSeedPack([record],{...opts,start:{lat:40,lon:40}}).seeds.length,0);
 assert.equal(whaleAlertSeedPack([record],{...opts,boat:{name:'VOR65'}}).seeds.length,0);
 const moved={...opts,start:{lat:.15,lon:0},departure:departure+H/2};assert(whaleAlertSeedPack([record],moved).seeds.every(r=>r.path[0].time===moved.departure&&r.path[0].lat===moved.start.lat));
});
test('new alert invalidates old cache only once for unchanged live inputs',()=>{
 const old=whaleInputKey(opts,'GFS',{}),pack=whaleAlertSeedPack([record],opts),newKey=whaleInputKey({...opts,alertSeedKey:pack.key},'GFS',{});
 const cached={...record,partial:false,commandAudit:{checked:true},whalePureTwa:{status:'verified'},whaleInputKey:old};
 assert.equal(cachedWhaleRoute(cached,newKey),null);
 assert(cachedWhaleRoute({...cached,whaleInputKey:newKey},newKey));
 assert.equal(whaleAlertSeedPack([],opts).key,'');
});
test('background worker receives same alert seed; no effect on other classes or direct steering',async()=>{
 const trace=[];const reference={path:record.path,marks:record.marks};
 const result=await evaluateOpportunity(async(m,k)=>{trace.push(m);if(m.type==='setup')return {referenceActive:true};if(m.type==='monitor-replay')return {ok:true,oldEta:departure+3*H};if(m.type==='whale-pure'){assert(m.seeds.length>0);assert.deepEqual(m.seeds,whaleAlertSeedPack([record],opts).seeds);return {path:record.path,partial:false,completedLegs:1,commandAudit:{checked:true}};}if(m.type==='monitor-compare')return {ok:true,oldEta:departure+3*H,newEta:departure+2*H,deltaMs:H};throw Error(m.type);},{reference,options:opts,alertHistory:[record],routeHistory:[],config:{}});
 assert(result.ok);assert(result.candidate);assert.equal(trace.filter(m=>m.type==='whale-pure').length,1);
});
test('physical replay selects earlier alert candidate at the same tick, never a stale ETA',{skip:!process.env.WHALE_WASM},async()=>{
 await loadReference(await readFile(process.env.WHALE_WASM));
 const build=(commands)=>{let path=[{...opts.start,time:departure,total:0}];for(const [s,m] of commands){const p=path.at(-1),h=((0-s)%360+360)%360,z=integrateCommand(p,{mode:'TWA',signed:s,h},m,opts.wind,boat,opts.land,goal,true);assert(z?.samples?.length);for(let i=0;i<z.samples.length;i++){const a=z.samples[i],done=z.finish&&i===z.samples.length-1;path.push({...a,mode:'TWA',signed:s,hdg:h,actualHdg:a.hdg,leg:0,total:p.total+a.nm,finished:done,gateCrossed:done});}if(z.finish)break;}assert(path.at(-1).finished);return {path,partial:false,completedLegs:1,remaining:0};};
 const fast=build([[-180,1000]]),slow=build([[-35,6],[-180,1000]]);
 for(const r of [fast,slow]){r.commandAudit=await verifyFinal(r,opts);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));}
 assert(fast.path.at(-1).time<slow.path.at(-1).time);
 const row=stableHistoryRecord(fast,opts.targets,boat);assert(row);
 const pack=whaleAlertSeedPack([row],opts);assert(pack.seeds.length);
 const winner=await bestWhaleIncumbent([slow,...pack.seeds],opts);assert(winner.route);assert.equal(winner.route.path.at(-1).time,fast.path.at(-1).time);
 assert((await verifyFinal(winner.route,opts)).checked);
 const shifted={...opts,departure:departure+MIN,start:positionAt(fast.path,departure+MIN)};
 const again=await bestWhaleIncumbent(whaleAlertSeedPack([row],shifted).seeds,shifted);
 assert(again.route);assert((await verifyFinal(again.route,shifted)).checked);
 const blocked=await bestWhaleIncumbent(pack.seeds,{...opts,land:{segment:()=>true}});assert.equal(blocked.route,null);
 console.log('verified alert advantage seconds',(slow.path.at(-1).time-fast.path.at(-1).time)/1000);
});
test('manual cache and background share new memory bridge; original worker selectors unchanged',async()=>{
 const a=await readFile(new URL('app-71832.js',import.meta.url),'utf8'),b=await readFile(new URL('app-71833.js',import.meta.url),'utf8');
 assert.equal(a.split('\n').find(l=>l.startsWith('const workerFile=')),b.split('\n').find(l=>l.startsWith('const workerFile=')));
 assert(b.includes('...alertPack.seeds'));assert(b.includes('alertSeedKey:alertPack.key'));assert(b.includes('...readAlertHistory(raceStorage),...alertHistory'));
 assert((await readFile(new URL('index.html',import.meta.url),'utf8')).includes('race-71833.html'));
});

import {readFileSync} from 'node:fs';
import {boats,route,makeLand,distance,diff,gatePoint} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {generateEnduranceDirect as oldDirect} from './endurance-candidates-7171.js';
import {generateEnduranceDirect as newDirect} from './endurance-candidates-7176.js';
import {searchStrategicRoutes as oldSearch,fastestStrategic as oldFastest} from './strategic-search-7173.js';
import {searchStrategicRoutes as newSearch,fastestStrategic as newFastest} from './strategic-search-7176.js';
import {selectEnduranceRoute as oldSelect} from './endurance-select-7174.js';
import {selectEnduranceRoute as newSelect} from './endurance-select-7176.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import assert from 'node:assert/strict';
const H=3600000,departure=Date.UTC(2026,11,18,11);
await loadReference(readFileSync(process.argv[2]));
const land=makeLand(JSON.parse(readFileSync(new URL('./land10.json',import.meta.url))));
const gate=(a,b)=>({type:'gate',a:{lat:a[0],lon:a[1]},b:{lat:b[0],lon:b[1]}});
const fixtures={
 vor65:{start:{lat:-34.05,lon:18.10},targets:[gate([-35.22,20.05],[-35.75,20.45]),gate([-34.42,26.06],[-34.82,26.47]),gate([-32.42,29.42],[-32.9,29.85]),gate([-30.02,31.54],[-30.36,31.91])]},
 mod70:{start:{lat:48.2,lon:-5.85},targets:[gate([43.7,-10.25],[43.1,-9.6]),gate([17.15,-25.72],[16.92,-25.48])]}
};
const kind=process.argv[3]??'vor65',shape=process.argv[4]??'front',f=fixtures[kind];
const wind=(shift,phase)=> (lat,lon,t)=>{
 const h=(t-departure)/H;
 if(kind==='vor65'){
  const axis=-35.5+.23*(lon-20)+.35*Math.sin(h/15+phase)+shift;
  const tws=shape==='steady'?18:10+13*Math.exp(-((lat-axis)**2)/.85)+3*Math.sin((lon-18)/2-h/24+phase);
  return {tws:Math.max(4,tws),twd:shape==='steady'?255:252+24*Math.sin((lon-20)/3-h/28+phase)};
 }
 const axis=-12-(48-lat)*.42+3*Math.sin(h/28+phase)+shift*3;
 const tws=shape==='steady'?23:shape==='calm'?20-14*Math.exp(-((lon-axis)**2)/9)+4*Math.cos(lat/5-h/30):12+19*Math.exp(-((lon-axis)**2)/12)+3*Math.cos(lat/5-h/30);
 const twd=shape==='steady'?310:310+45*Math.sin((lat-16)/8+h/40+phase);
 return {tws:Math.max(4,tws),twd:(twd+360)%360};
};
const o={...f,departure,boat:{...boats[kind],sail:'auto',simulationSpeed:1,speedFactor:1},land,wind:wind(.2,.1),maxTime:departure+168*H,step:Number(process.env.LS_STEP||30),quality:'fast',steeringMode:'auto',smart:true,race:false,refine:false,variant:0};
const scenarios=[{id:'prev',initTime:departure-6*H,wind:wind(-.4,-.14),maxTime:o.maxTime},{id:'curr',initTime:departure,wind:o.wind,maxTime:o.maxTime}];
const hours=r=>(r.path.at(-1).time-departure)/H;
const commands=r=>r.path.reduce((n,p,i,a)=>n+(i>1&&(p.mode!==a[i-1].mode||(p.mode==='TWA'?p.signed!==a[i-1].signed:diff(p.hdg,a[i-1].hdg)>.25))?1:0),1);
const msg=(stage,extra)=>{console.log(JSON.stringify({kind,shape,stage,...extra}));};
async function validate(r){assert.ok(!r.partial);const ref=makeRouteReference(r,o.targets);assert.ok(ref);const re=await replayPreviousRoute(ref,o);assert.ok(re.ok,re.reason);assert.equal(re.gateTimes.length,o.targets.length);assert.ok(Math.abs(re.eta-r.path.at(-1).time)<=60000);assert.ok(r.path.every((p,i,a)=>i===0||!land.segment(a[i-1],p)));return Math.abs(re.eta-r.path.at(-1).time)/1000;}
assert.ok(!land.point(o.start));assert.ok(o.targets.every(g=>!land.point(g.a)&&!land.point(g.b)));
let nm=0,p=f.start;for(const g of f.targets){const c=gatePoint(g,.5);nm+=distance(p,c);p=c;}msg('fixture',{nm:Math.round(nm),gates:o.targets.length,synthetic:true,step:o.step});
const a=performance.now(),base=await route(o),b=performance.now();
msg('base',{hours:hours(base),partial:base.partial,commands:commands(base),rapid:rapidChanges(base.path),short:shortHolds(base.path),ms:Math.round(b-a)});
if(base.partial)process.exit(0);
const before=JSON.stringify(base);
await validate(base);
const d0=performance.now(),od=await oldDirect(o),d1=performance.now(),nd=await newDirect(o),d2=performance.now();
for(const c of nd)await validate(c.result);
msg('direct',{old:od.length,new:nd.length,oldETA:od[0]?hours(od[0].result):null,newETA:nd[0]?hours(nd[0].result):null,oldMs:Math.round(d1-d0),newMs:Math.round(d2-d1)});
const oldStart=performance.now();
const old=await oldSearch(base,{...o,cancel:()=>performance.now()-oldStart>=(kind==='vor65'?25000:80000)},{onProgress:p=>{if(p.tested%40===0)msg('old-progress',{tested:p.tested,ms:Math.round(performance.now()-oldStart)})}});
const oldMs=Math.round(performance.now()-oldStart),oldRace=oldFastest(base,old);
msg('old-scan',{candidates:old.candidates.length,tested:old.tested,timeMs:oldMs,reason:old.reason??null,eta:hours(oldRace),commands:commands(oldRace),rapid:rapidChanges(oldRace.path),short:shortHolds(oldRace.path)});
const nextStart=performance.now(),scan=await newSearch(base,o,{budgetMs:25000,onProgress:p=>{if(p.tested%24===0&&p.tested>0)msg('new-progress',{tested:p.tested,ms:Math.round(performance.now()-nextStart)})}}),nextMs=Math.round(performance.now()-nextStart);
for(const c of scan.candidates)await validate(c.result);
const newRace=newFastest(base,scan);assert.ok(hours(newRace)<=hours(base));assert.equal(JSON.stringify(base),before);
msg('new-scan',{candidates:scan.candidates.length,tested:scan.tested,timeMs:nextMs,budgetReached:scan.budgetReached??false,eta:hours(newRace),commands:commands(newRace),rapid:rapidChanges(newRace.path),short:shortHolds(newRace.path),hybrids:scan.hybrids,hybridAccepted:scan.hybridAccepted,gainMin:(hours(base)-hours(newRace))*60});
for(const adaptive of [false,true]){
 const oldChoice=await oldSelect(base,[],o,scenarios,{adaptive,strategicScan:old}),newChoice=await newSelect(newRace,[base],o,scenarios,{adaptive,strategicScan:scan,legacyBase:base});
 await validate(newChoice.result);assert.equal(JSON.stringify(base),before);
 msg('selector',{adaptive,oldOk:oldChoice.ok,newOk:newChoice.ok,oldCandidates:oldChoice.metadata?.candidateCount??1,newCandidates:newChoice.metadata?.candidateCount??1,oldHours:hours(oldChoice.result),newHours:hours(newChoice.result),newCommands:commands(newChoice.result),legacyRetained:newChoice.metadata?.legacyRetained??false});
}

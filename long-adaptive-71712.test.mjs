import {rescueStall,firstSustainedStall} from './stall-rescue-71711.js';
import {selectEnduranceRoute as newAdaptiveSelect} from './endurance-select-71712.js';
import {readFileSync} from 'node:fs';
import {boats,route,makeLand,distance,diff,gatePoint} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {generateEnduranceDirect as oldDirect} from './endurance-candidates-7171.js';
import {generateEnduranceDirect as newDirect} from './endurance-candidates-7176.js';
import {searchStrategicRoutes as oldSearch,fastestStrategic as oldFastest} from './strategic-search-7173.js';
import {searchStrategicRoutes as newSearch,fastestStrategic as newFastest} from './strategic-search-7176.js';
import {selectEnduranceRoute as oldSelect} from './endurance-select-7174.js';
import {selectEnduranceRoute as newSelect} from './endurance-select-7176.js';
import {selectEnduranceRoute as finishSelect} from './endurance-select-7178.js';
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

const nextStart=performance.now(),scan=await newSearch(base,o,{budgetMs:25000,onProgress:p=>{}}),nextMs=performance.now()-nextStart;
const newRace=newFastest(base,scan);await validate(newRace);
msg('scan',{tested:scan.tested,candidates:scan.candidates.length,ms:Math.round(nextMs),hours:hours(newRace),budgeted:scan.budgeted});
const cfg={adaptive:false,strategicScan:scan,legacyBase:base};
const oldChoice=await newSelect(newRace,[base],o,scenarios,cfg);
const nextChoice=await finishSelect(newRace,[base],o,scenarios,cfg);
assert.ok(oldChoice.ok);assert.ok(nextChoice.ok);await validate(oldChoice.result);await validate(nextChoice.result);
const e=nextChoice.metadata,selected=e.rows.find(r=>r.id===e.selectedId);
assert.ok(e.finishPolicy);assert.ok(selected.finishEligible);assert.ok(selected.worstFinish<=Math.min(...e.rows.map(r=>r.worstFinish))+60000);
assert.equal(JSON.stringify(base),before);
const oldRow=oldChoice.metadata.rows.find(r=>r.id===oldChoice.metadata.selectedId);
msg('comparison',{oldId:oldRow.id,newId:selected.id,oldHours:hours(oldChoice.result),newHours:hours(nextChoice.result),finishDeltaMin:selected.scenarios.map((v,i)=>(v.eta-oldRow.scenarios[i].eta)/60000),gateDeltaMin:selected.scenarios.map((v,i)=>(v.nextEta-oldRow.scenarios[i].nextEta)/60000),oldCommands:commands(oldChoice.result),newCommands:commands(nextChoice.result),oldRapid:rapidChanges(oldChoice.result.path),newRapid:rapidChanges(nextChoice.result.path),oldShort:shortHolds(oldChoice.result.path),newShort:shortHolds(nextChoice.result.path),chosenCandidates:e.candidateCount,legacyRetained:e.legacyRetained??false,valid:true});


const newEndurance=await newAdaptiveSelect(newRace,[base],o,scenarios,cfg);
assert.deepEqual(newEndurance,nextChoice);msg('endurance-parity',{same:true});
const oldAdaptive=await finishSelect(newRace,[base],o,scenarios,{...cfg,adaptive:true}),newAdaptive=await newAdaptiveSelect(newRace,[base],o,scenarios,{...cfg,adaptive:true});
assert.ok(oldAdaptive.ok);assert.ok(newAdaptive.ok);await validate(newAdaptive.result);
const newMeta=newAdaptive.metadata, oldMeta=oldAdaptive.metadata;
const nrow=newMeta.rows.find(r=>r.id===newMeta.selectedId),orow=oldMeta.rows.find(r=>r.id===oldMeta.selectedId);
assert.ok(nrow.finishEligible);assert.ok(nrow.worstFinish<=Math.min(...newMeta.rows.map(x=>x.worstFinish))+60000);
msg('adaptive-comparison',{oldId:oldMeta.selectedId,newId:newMeta.selectedId,oldHours:hours(oldAdaptive.result),newHours:hours(newAdaptive.result),scenarioFinishDeltaMin:nrow.scenarios.map((v,i)=>(v.eta-orow.scenarios[i].eta)/60000),currentGateDeltaMin:nrow.scenarios.map((v,i)=>(v.nextEta-orow.scenarios[i].nextEta)/60000),adaptiveConfirmed:newMeta.adaptiveConfirmed,oldCandidates:oldMeta.candidateCount,newCandidates:newMeta.candidateCount,eligibles:newMeta.finishPolicy.eligibleCount,oldCommands:commands(oldAdaptive.result),newCommands:commands(newAdaptive.result),oldRapid:rapidChanges(oldAdaptive.result.path),newRapid:rapidChanges(newAdaptive.result.path),valid:true});
const beforeChallenge=nextChoice.result;const afterChallenge=await rescueStall(beforeChallenge,o,scenarios); if(!firstSustainedStall(beforeChallenge))assert.equal(afterChallenge,beforeChallenge);else if(afterChallenge!==beforeChallenge){await validate(afterChallenge);assert.ok(afterChallenge.stallRescue.savedMs>=60000);assert.ok(afterChallenge.stallRescue.scenarioDeltas.every(s=>s.finishSavedMs>=5000));} msg('stall-check',{stalled:firstSustainedStall(beforeChallenge),unchanged:afterChallenge===beforeChallenge,savedMs:afterChallenge.stallRescue?.savedMs});

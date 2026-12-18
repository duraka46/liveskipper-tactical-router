import assert from 'node:assert/strict';
import {boats,integrateCommand,sailingBearing,gatePoint} from './core-7165.js';
import {shortHorizonHeadings,dominatesFinish,repairTacticalGateSchedule,challengeShortHorizon} from './short-horizon-71714.js';
import {replayDisplayedPlan} from './commands-7177.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-71714.js';
const H=3600000,departure=Date.UTC(2026,0,1),start={lat:0,lon:0},gate=(lon)=>({type:'gate',a:{lat:-.03,lon},b:{lat:.03,lon}}),targets=[gate(.5),gate(1)],boat={...boats.class40,sail:'auto',simulationSpeed:1,speedFactor:1},wind=()=>({tws:12,twd:0}),opts={start,departure,targets,boat,wind,land:null,maxTime:departure+24*H,step:5,quality:'adaptive',steeringMode:'auto'};
assert.deepEqual(shortHorizonHeadings({path:[{}, {hdg:105.7}]}),[95,115]);assert.deepEqual(shortHorizonHeadings({path:[{},{hdg:359}]}),[350,10]);assert.deepEqual(shortHorizonHeadings({path:[{}]}),[]);
const row=(a,b)=>({scenarios:[{id:'p',eta:a},{id:'c',eta:b}]});
assert.ok(dominatesFinish(row(90e3,80e3),row(100e3,100e3)));assert.ok(!dominatesFinish(row(90e3,100e3),row(100e3,100e3)));assert.ok(!dominatesFinish(row(110e3,80e3),row(100e3,100e3)));assert.ok(!dominatesFinish(row(99e3,99e3),row(100e3,100e3)));assert.ok(!dominatesFinish({scenarios:[{id:'p',eta:10e3}]},row(100e3,100e3)));
let p={...start,time:departure,total:0},path=[p];
for(const [leg,g] of targets.entries()){
 const h=sailingBearing(p,gatePoint(g,.52)),z=integrateCommand(p,{mode:'HDG',h},600,wind,boat,null,g,true);assert.ok(z.finish);
 const total=p.total;for(const [i,s] of z.samples.entries())path.push({...s,mode:'HDG',hdg:h,actualHdg:h,total:total+s.nm,leg,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1});p=path.at(-1);
}
const base={path,partial:false,completedLegs:2,remaining:0};const copied=JSON.stringify(base);
const repaired=await repairTacticalGateSchedule(base,opts);assert.ok(repaired);assert.equal(repaired.path.filter(p=>p.finished).length,2);assert.ok(repaired.path.slice(1).every(p=>Number.isInteger(p.hdg)));const re=await replayDisplayedPlan(repaired,opts);assert.ok(re.report.checked,re.report.reason);assert.ok(re.report.maxDriftNM<.01);assert.ok((await replayPreviousRoute(makeRouteReference(repaired,targets),opts)).ok);assert.equal(JSON.stringify(base),copied);
const meta={mode:'endurance',scenarioIds:['p','c']},sc=[{id:'p',wind,maxTime:opts.maxTime},{id:'c',wind,maxTime:opts.maxTime}];const rb={...base,endurance:meta};
for(const [b,o,ss] of [[base,opts,sc],[rb,{...opts,quality:'fast'},sc],[rb,{...opts,steeringMode:'twa'},sc],[rb,opts,sc.slice(0,1)],[rb,{...opts,cancel:()=>true},sc],[{...rb,endurance:{...meta,mode:'adaptive'}},opts,sc],[{...rb,partial:true},opts,sc]])assert.equal(await challengeShortHorizon(b,o,ss),b);
assert.equal(await repairTacticalGateSchedule(base,{...opts,land:{segment:()=>true}}),null);
console.log('PASS: symmetrical headings, wrap, strict multi-forecast improvement, integer command crossing, land rejection, unchanged baseline, skip guards and cancellation');

// The former wall-clock check rejected a perfectly valid path on a slow CPU.
// A simulated advancing wall clock must NOT change the replay result.
const realNow=Date.now;try{let fake=realNow();Date.now=()=>fake+=5000;const slow=await replayPreviousRoute(makeRouteReference(repaired,targets),opts);assert.ok(slow.ok,slow.reason);}finally{Date.now=realNow;}
console.log('PASS: replay independent of elapsed wall clock');

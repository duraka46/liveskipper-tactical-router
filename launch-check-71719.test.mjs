// Regressions with user-supplied diagnostic snapshots, never embedded in the site.
// Arguments: local WASM file, local directory of diagnostic exports.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {diagnosticWind} from './debug-7165.js';
import {makeLand,boats,norm,integrateCommand} from './core-71714.js';
import {correctedWind} from './performance-716.js';
import {loadReference} from './reference-714.js';
import {auditPrintedSchedule,verifyAndSelectPlan,displayedGroups} from './commands-71715.js';
import {rapidChanges,shortHolds} from './stability-716.js';
import {steeringMetrics} from './precision-716.js';
import {finalizeExecutablePlan,challengeLaunch,launchHeadings} from './launch-check-71719.js';
const [ref,dir]=process.argv.slice(2);assert.ok(ref&&dir);
await loadReference(fs.readFileSync(ref));
const land=makeLand(JSON.parse(fs.readFileSync(new URL('./land10.json',import.meta.url))));
const read=f=>JSON.parse(fs.readFileSync(dir+'/'+f));
const file=t=>'liveskipper-debug (1)('+t+').json';
const start=Date.now();let counts={real:0,negative:0,classes:0};
async function run(name,oldName,expect){
 const d=read(name),old=oldName?read(oldName):null,scenarios=[old,d].filter(Boolean).map(x=>{const w=diagnosticWind(x);return {id:x.forecast.run_id,wind:(lat,lon,t)=>correctedWind(w(lat,lon,t),d.calibration),maxTime:Date.parse(x.forecast.steps.at(-1).valid_time)}});
 const opts={...d.options,routeStrategy:'race',land:d.options.avoid?land:null,wind:scenarios.at(-1).wind};
 const b=await verifyAndSelectPlan(d.result,opts,{scenarios}),r=await finalizeExecutablePlan(d.result,opts,{scenarios});
 assert.equal(r.commandAudit.checked,b.commandAudit.checked);assert.equal(r.partial,b.partial);
 if(r.launchCheck?.status==='adopted'){
  assert.ok(r.path.at(-1).time<b.path.at(-1).time-5000);
  assert.equal((await auditPrintedSchedule(r,opts)).checked,true);
  assert.equal(r.path.filter(p=>p.finished).length,opts.targets.length);
  assert.ok(rapidChanges(r.path)<=rapidChanges(b.path));assert.ok(shortHolds(r.path)<=shortHolds(b.path));assert.ok(steeringMetrics(r.path).alternating<=steeringMetrics(b.path).alternating);
  assert.ok(r.launchCheck.scenarios.every(s=>s.savedMs>=0));
 }else assert.deepEqual(r.path,b.path);
 if(expect)expect(r,b,opts,scenarios);
 counts.real++;
 console.log(JSON.stringify({name,boat:d.options.boat.name,adopted:r.launchCheck?.status==='adopted',hdg:r.path[1].hdg,hold:r.launchCheck?.holdMinutes,savedMs:r.launchCheck?.savedMs,checked:r.commandAudit.checked,scanMs:r.launchCheck?.elapsedMs}));
 return {r,b,opts,scenarios};
}
const {b,opts,scenarios}=await run(file('20261218-105436'),file('20261218-102706'),(r,b)=>{
 assert.equal(r.path[1].hdg,196);assert.equal(r.launchCheck.holdMinutes,45);assert.equal(r.path[displayedGroups(r.path)[1].first].hdg,110);assert.ok(r.launchCheck.savedMs>189000&&r.launchCheck.savedMs<190000);
 assert.ok(r.launchCheck.scenarios.length===2);assert.equal(r.commandAudit.marks,4);
 assert.equal(displayedGroups(b.path).length,48);assert.equal(displayedGroups(r.path).length,46);
});
await run(file('20261218-104856'),file('20261218-094615'),r=>{assert.equal(r.launchCheck.status,'adopted');assert.ok(r.launchCheck.savedMs>20000);});
await run('debugworldtour.json',null);
await run(file('20261217-233055'),null);
await run(file('20261217-234539'),null);
await run(file('20261218-102706'),null);
await run('liveskipper-debug (1)(3).json',null);
// Existing route stays intact when the additional search cannot be verified.
for(const [base,options,cycles] of [
 [b,{...opts,cancel:()=>true},scenarios],
 [b,{...opts,steeringMode:'twa'},scenarios],
 [{...b,partial:true},opts,scenarios],
 [{...b,commandAudit:{checked:false}},opts,scenarios],
 [b,{...opts,wind:()=>null},scenarios],
 [b,{...opts,maxTime:opts.departure+1000},scenarios],
 [{...b,endurance:{scenarioIds:['not-present','different']}},opts,scenarios],
]){
 const x=await challengeLaunch(base,options,cycles);
 assert.deepEqual(x.path,base.path);counts.negative++;
}
// Every class considers symmetrical initial headings, including wrapped HDGs.
for(const boat of Object.values(boats)){
 const p={path:[{}, {hdg:350,actualHdg:350}]},w={tws:16,twd:35},headings=launchHeadings(p,{boat:{...boat,sail:'auto'}},w);
 assert.ok(headings.some(h=>h>=0&&h<360),boat.name);assert.ok(headings.every(h=>Number.isInteger(h)&&h>=0&&h<360));counts.classes++;
}
console.log(JSON.stringify({counts,ms:Date.now()-start,result:'PASS'}));

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boats,integrateCommand,distance,gateCrossing,route,makeLand,speed} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {displayedHeading,displayedGroups,sameDisplayedCommand,replayDisplayedPlan,chooseVerifiedPlan,compareBoatObservation,verifyAndSelectPlan,auditPrintedSchedule} from './commands-7177.js';
await loadReference(readFileSync(process.argv[2]));
const t0=Date.UTC(2026,11,17),hour=3600000,wind=(lat,lon,t)=>({tws:20+Math.sin((t-t0)/hour/5)*2,twd:10+Math.sin((t-t0)/hour/2)*15});
const gate=(lon,lat=0,width=1)=>({type:'gate',a:{lat:lat-width/2,lon},b:{lat:lat+width/2,lon}});
function seed(boat,targets,hdgs,windFn=wind){let path=[{lat:0,lon:0,time:t0,total:0}];for(let i=0;i<targets.length;i++){let p=path.at(-1),h=hdgs[i],z=integrateCommand(p,{mode:'HDG',h},600,windFn,boat,null,targets[i],true);assert.ok(z?.finish);for(let j=0;j<z.samples.length;j++){let v=z.samples[j],done=j===z.samples.length-1;path.push({...v,hdg:h,actualHdg:v.hdg,mode:'HDG',total:p.total+v.nm,leg:i,finished:done,gateCrossed:done});}}return {path,partial:false,completedLegs:targets.length};}
assert.equal(displayedHeading(359.8),0);assert.equal(sameDisplayedCommand({hdg:90.49},{hdg:90.51}),false);assert.equal(sameDisplayedCommand({hdg:90.1},{hdg:90.4}),true);
let passes=0,total=0,maxDelta=0,maxDrift=0;
for(const [id,b] of Object.entries(boats))for(const sail of ['auto',...b.sails]){
 let boat={...b,sail},targets=[gate(.03),gate(.06)];let [tw,a]=[4,8,12,16,20,25,30,40].flatMap(w=>Array.from({length:18},(_,i)=>[w,10+i*10])).sort((a,b)=>speed(...b,boat)-speed(...a,boat))[0];const localWind=()=>({tws:tw,twd:90+a});const opts={wind:localWind,targets,boat,maxTime:t0+24*hour,land:null};
 let r=seed(boat,targets,[90,90],localWind);assert.equal(displayedGroups(r.path).length,2);
 const c=await replayDisplayedPlan(r,opts);total++;assert.equal(c.report.status,'passed',id+' '+sail+': '+JSON.stringify(c.report));
 assert.ok(c.candidate.path.slice(1).every(p=>Number.isInteger(p.hdg)&&Number.isInteger(p.actualHdg)));
 assert.equal(c.candidate.path.filter(p=>p.finished).length,2);
 assert.ok(c.candidate.path.filter(p=>p.finished).every((p,i)=>Math.abs(p.lon-targets[i].a.lon)<1e-8));
 const robust=chooseVerifiedPlan(r,c,{robust:true});assert.equal(robust.path,r.path);assert.equal(robust.commandAudit.adopted,false);
 const updated=chooseVerifiedPlan(r,c);assert.ok(updated.commandAudit.adopted,id+' '+sail);const final=await verifyAndSelectPlan(r,opts);assert.equal(final.commandAudit.checked,true,id+' '+sail);const strict=await auditPrintedSchedule(r,opts);assert.equal(strict.checked,true);passes++;maxDelta=Math.max(maxDelta,Math.abs(c.report.deltaMs));maxDrift=Math.max(maxDrift,c.report.maxDriftNM);
}
const boat={...boats.foilmax,sail:'auto'},targets=[gate(.7,0,1)],opts={wind,targets,boat,maxTime:t0+24*hour,land:null},r=seed(boat,targets,[89.7]);
// A gate narrow enough to contain only the original fractional course must
// not be advertised as passed by the rounded command.
const last=r.path.at(-1);let narrow=[gate(last.lon,last.lat,.000005)];const failed=await replayDisplayedPlan(r,{...opts,targets:narrow});assert.equal(failed.report.status,'warning');assert.equal(chooseVerifiedPlan(r,failed).path,r.path);const rejected=await verifyAndSelectPlan(r,{...opts,targets:narrow});assert.equal(rejected.commandAudit.checked,false);assert.equal(rejected.path,r.path);
const block=makeLand({features:[{geometry:{type:'Polygon',coordinates:[[[.2,-1],[.3,-1],[.3,1],[.2,1],[.2,-1]]]}}]});const hit=await replayDisplayedPlan(r,{...opts,land:block});assert.equal(hit.report.status,'warning');
const mid=r.path[4],obs=compareBoatObservation(r.path,{tick:mid.time/1000,lat:mid.lat,lon:mid.lon,heading:mid.hdg});assert.ok(obs.positionErrorNM<1e-8);assert.equal(compareBoatObservation(r.path,{tick:(t0-1000)/1000,lat:0,lon:0}),null);
// Actual locked TWA curvature. More than one forecast course over a single displayed hold.
const twBoat={...boats.class40,sail:'Genoa'},start={lat:0,lon:0,time:t0,total:0},vary=(lat,lon,t)=>({tws:16,twd:180+8*(t-t0)/hour}),z=integrateCommand(start,{mode:'TWA',signed:70,h:110},120,vary,twBoat,null,null,true);
const tr={partial:true,completedLegs:0,path:[start,...z.samples.map(v=>({...v,mode:'TWA',signed:70,hdg:110,actualHdg:v.hdg,leg:0,total:v.nm,finished:false}))]};const tw=await replayDisplayedPlan(tr,{wind:vary,targets:[gate(5)],boat:twBoat,maxTime:t0+24*hour});assert.equal(tw.report.status,'passed');assert.ok(new Set(tw.candidate.path.slice(1).map(p=>p.actualHdg)).size>1);assert.equal(displayedGroups(tw.candidate.path).length,1);assert.ok(tw.report.finishDriftNM<1e-8);
console.log(JSON.stringify({classes:Object.keys(boats).length,allSailModes:total,adopted:passes,maxDeltaMs:maxDelta,maxDriftNM:maxDrift,tests:['gate','miss','land','TWA curve','telemetry','robust guard'],result:'PASS'}));

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boats,integrateCommand,distance,gateCrossing,makeLand,speed,diff,norm} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {auditPrintedSchedule as oldAudit,displayedGroups} from './commands-7177.js';
import {auditPrintedSchedule,verifyAndSelectPlan} from './commands-71715.js';
import {rapidChanges} from './stability-716.js';
import {steeringMetrics} from './precision-716.js';
await loadReference(fs.readFileSync(process.argv[2]));
const t0=Date.UTC(2026,11,18),H=3600000;
const gate=(lon,lat=0,width=2)=>({type:'gate',a:{lat:lat-width/2,lon},b:{lat:lat+width/2,lon}});
function seed(boat,targets,commands,wind){
 let path=[{lat:0,lon:0,time:t0,total:0}];
 for(let i=0;i<targets.length;i++){let p=path.at(-1),c=commands[i],z=integrateCommand(p,c,720,wind,boat,null,targets[i],true);assert.ok(z?.finish,boat.name+' '+boat.sail);for(let j=0;j<z.samples.length;j++){let v=z.samples[j],done=j===z.samples.length-1;path.push({...v,hdg:c.h,signed:c.signed,actualHdg:v.hdg,mode:c.mode,total:p.total+v.nm,leg:i,finished:done,gateCrossed:done});}}
 return {path,partial:false,completedLegs:targets.length};
}
let cases=0,passed=0,changed=0,oldPassed=0,worst=0;
for(const b of Object.values(boats))for(const sail of ['auto',...b.sails]){
 const boat={...b,sail},best=[4,8,12,16,20,25,30,40].flatMap(w=>Array.from({length:18},(_,i)=>[w,10+i*10])).sort((a,b)=>speed(...b,boat)-speed(...a,boat))[0];
 for(const mode of ['HDG','TWA']){
  const [tw,a]=best,targets=[gate(.05),gate(.09)],wind=(lat,lon,t)=>({tws:tw+.018*Math.sin((t-t0)/H),twd:norm(90+a+Math.sin((t-t0)/H)*.3)}),commands=mode==='HDG'?[{mode,h:89.72},{mode,h:90.28}]:[{mode,h:90,signed:a},{mode,h:90,signed:a}];
  const r=seed(boat,targets,commands,wind),opts={wind,targets,boat,maxTime:t0+24*H,land:null,start:r.path[0],departure:t0,steeringMode:mode==='TWA'?'twa':'auto'};
  const x=await oldAudit(r,opts),v=await verifyAndSelectPlan(r,opts),audit=await auditPrintedSchedule(v,opts);cases++;if(x.checked)oldPassed++;
  assert.equal(v.commandAudit.checked,true,boat.name+' '+sail+' '+mode+' '+JSON.stringify(v.commandAudit));passed++;
  assert.equal(audit.checked,true);assert.equal(v.path.filter(x=>x.finished).length,2);
  assert.ok(v.path.slice(1).every(p=>Number.isInteger(p.hdg)&&Number.isInteger(p.actualHdg)&&(p.mode!=='TWA'||Number.isInteger(p.signed))));
  if(mode==='TWA')assert.ok(v.path.slice(1).every(p=>p.mode==='TWA'));
  assert.ok(displayedGroups(v.path).length<=displayedGroups(r.path).length);
  assert.ok(rapidChanges(v.path)<=rapidChanges(r.path));assert.ok(steeringMetrics(v.path).alternating<=steeringMetrics(r.path).alternating);
  const delta=v.path.at(-1).time-r.path.at(-1).time;worst=Math.max(worst,delta);if(v.commandAudit.adopted)changed++;
  for(const p of v.path.slice(1))assert.ok(Math.abs(p.bsp-speed(p.tws,p.twa,boat))<1e-6);
 }
}
// Negative cases: land, forecast, finite gate, horizon, missing data.
const boat={...boats.class40,sail:'auto'},wind=()=>({tws:16,twd:0}),targets=[gate(.1)],r=seed(boat,targets,[{mode:'HDG',h:89.75}],wind),opts={boat,wind,targets,maxTime:t0+24*H,land:null,departure:t0,start:r.path[0],steeringMode:'auto'};
const barrier=makeLand({features:[{geometry:{type:'Polygon',coordinates:[[[.04,-1],[.05,-1],[.05,1],[.04,1],[.04,-1]]]}}]});
const land=await verifyAndSelectPlan(r,{...opts,land:barrier});assert.equal(land.commandAudit.checked,false);assert.match(land.commandAudit.reason,/kopno/);
const missing=await verifyAndSelectPlan(r,{...opts,wind:(lat,lon,t)=>lon>.025?null:wind()});assert.equal(missing.commandAudit.checked,false);assert.match(missing.commandAudit.reason,/prognoza/);
const horizon=await verifyAndSelectPlan(r,{...opts,maxTime:t0+10});assert.equal(horizon.commandAudit.checked,false);
const p=r.path.at(-1),narrow=[gate(p.lon,p.lat,.0000001)];const miss=await verifyAndSelectPlan(r,{...opts,targets:narrow});assert.equal(miss.commandAudit.checked,false);
const valid=seed(boat,targets,[{mode:'HDG',h:90}],wind),fallback=await verifyAndSelectPlan({...r,path:r.path.map((x,i)=>i?{...x,hdg:0,leg:1}:x)},opts,{alternatives:[valid]});assert.equal(fallback.commandAudit.checked,true);assert.equal(fallback.commandAudit.fallback,true);
// A forecast horizon may end without a mark. Never claim the finish.
const partial={...r,partial:true,completedLegs:0,path:r.path.slice(0,4)},checked=await verifyAndSelectPlan(partial,opts);assert.ok(checked.partial);assert.equal(checked.commandAudit.expectedMarks,0);assert.equal(checked.path.filter(x=>x.finished).length,0);
console.log(JSON.stringify({classes:Object.keys(boats).length,allSailModes:cases/2,hdgTwaCases:cases,oldPassed,passed,changed,maxDelayMs:worst,negativeCases:5,fallback:true,partial:true,result:'PASS'}));

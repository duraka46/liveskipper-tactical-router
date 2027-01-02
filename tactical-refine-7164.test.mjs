import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boats,integrateCommand,distance,gateFraction,gateCrossing,norm,lonNorm} from './core-7161.js';
import {refineTacticalETA} from './tactical-refine-7164.js';

const start={lat:40,lon:-10},departure=Date.UTC(2026,0,1),maxTime=departure+12*3600000;
const targets=[{type:'gate',a:{lat:39,lon:-9.5},b:{lat:42,lon:-9.5}},{type:'gate',a:{lat:39,lon:-9},b:{lat:42,lon:-9}}];
const wind=()=>({tws:25,twd:240}),boat={...boats.foilmax,sail:'auto'};
const land={segment:(a,b)=>{
 const x=Math.min(a.lon,b.lon),y=Math.max(a.lon,b.lon);
 return x<=-9.7&&y>=-9.83&&Math.min(a.lat,b.lat)<40.16;
}};
function makeBase(mode='auto',withDetour=true){
 let p={...start,time:departure,total:0},path=[p],total=0;
 const cmd=(h)=>mode==='twa'?{mode:'TWA',signed:lonNorm(240-h),h}:{mode:'HDG',h};
 for(let leg=0;leg<targets.length;leg++){
  const hs=leg===0&&withDetour?[[cmd(25),30],[cmd(95),180]]:[[cmd(95),180]];
  for(const [c,minutes] of hs){
   const z=integrateCommand(p,c,minutes,wind,boat,withDetour?land:null,targets[leg],true);
   assert.ok(z?.samples?.length,'valid baseline');
   for(let j=0;j<z.samples.length;j++){
    const s=z.samples[j],done=z.finish&&j===z.samples.length-1;
    path.push({...s,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:s.hdg,leg,total:total+s.nm,finished:done,gateCrossed:done});
   }
   total+=z.nm;p=path.at(-1);
   if(z.finish)break;
  }
  assert.ok(p.finished);
 }
 return {path,partial:false,completedLegs:targets.length,remaining:0};
}
function verify(r,base,opts){
 assert.ok(r.path.at(-1).time<=base.path.at(-1).time);
 assert.equal(r.path[0].time,departure);
 assert.equal(distance(r.path[0],start),0);
 const gates=r.path.filter(p=>p.finished);
 assert.equal(gates.length,targets.length);
 gates.forEach((g,i)=>{assert.equal(g.leg,i);assert.ok(g.gateCrossed);assert.ok(gateFraction(g,targets[i])>=-1e-6&&gateFraction(g,targets[i])<=1+1e-6);assert.ok(Math.abs(g.lon-targets[i].a.lon)<1e-6);});
 for(let i=1;i<r.path.length;i++){
  const a=r.path[i-1],b=r.path[i];assert.ok(b.time>a.time);assert.ok(b.total>=a.total);assert.ok(!opts.land?.segment(a,b));if(opts.steeringMode==='twa')assert.equal(b.mode,'TWA');
 }
}
for(const mode of ['auto','twa']){
 const opts={start,departure,maxTime,targets,wind,boat,land,steeringMode:mode,tacticalBudgetMs:10000};
 const base=makeBase(mode),before=JSON.stringify(base);
 const r=await refineTacticalETA(base,opts);
 assert.equal(JSON.stringify(base),before,'baseline must not mutate');
 assert.ok(r.tacticalETA.savedMs>1000,'improves intentionally inefficient route');
 verify(r,base,opts);
 console.log(mode,'saves',Math.round(r.tacticalETA.savedMs/1000),'seconds with all gates and land checks');
 assert.equal(await refineTacticalETA({...base,partial:true},opts).then(x=>x.partial),true);
 assert.equal(await refineTacticalETA(base,{...opts,cancel:()=>true}),base);
}
const direct=makeBase('auto',false);
const untouched=await refineTacticalETA(direct,{start,departure,maxTime,targets,wind,boat,steeringMode:'auto'});
assert.equal(untouched.path,direct.path);assert.equal(untouched.tacticalETA.savedMs,0);
const malformed={...direct,completedLegs:1};
assert.equal(await refineTacticalETA(direct,{start,departure,maxTime,targets,wind,boat,steeringMode:'auto'},[malformed]).then(r=>r.path),direct.path);
console.log('PASS: unchanged baseline, partial/cancelled routes, valid gate sequence, coast, locked TWA, no change of input.');

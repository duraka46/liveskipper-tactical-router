import {readFileSync} from 'node:fs';
import {checkedForecast} from './calibration-718.mjs';
import {boats,weather,integrateCommand,distance,lonNorm,diff,norm,speed,sailingBearing} from './core-7165.js';
import {loadReference} from './reference-714.js';
import assert from 'node:assert/strict';
const startTime=Date.parse('2026-12-16T00:00:00Z'),rad=Math.PI/180;
const d0={lat:36,lon:179.98,time:startTime};
const windFixed=(lat,lon,t)=>({tws:25,twd:0});
function expected(from,h,nm){
 // Analytical rhumb line on a sphere, independently of router's midpoint form.
 const p=from.lat*rad,delta=nm/3440.065,q=p+delta*Math.cos(h*rad);
 const dpsi=Math.log(Math.tan(Math.PI/4+q/2)/Math.tan(Math.PI/4+p/2)),scale=Math.abs(dpsi)>1e-12?(q-p)/dpsi:Math.cos(p);
 return {lat:q/rad,lon:lonNorm(from.lon+delta*Math.sin(h*rad)/scale/rad)};
}
function verify(label){
 let count=0,maxRhumb=0,maxAngle=0,maxLocked=0,modeCounts={HDG:0,TWA:0};
 for(const boat of Object.values(boats))for(const w of [4,12,25,35,45])for(const h of [45,90,145,180,270,315])for(const minutes of [5,60,180]){
  const wind=()=>({tws:w,twd:0});
  for(const mode of ['HDG','TWA']){
   const cmd=mode==='HDG'?{mode,h}:{mode,h,signed:lonNorm(-h)};
   const r=integrateCommand(d0,cmd,minutes,wind,boat,null,null,true);
   assert.ok(r);assert.equal(r.time,d0.time+minutes*60000);
   const v=speed(w,diff(h,0),boat),nm=v*minutes/60,e=expected(d0,h,nm);
   assert.ok(Math.abs(r.nm-nm)<1e-8);
   const err=distance(r,e);maxRhumb=Math.max(maxRhumb,err);assert.ok(err<.001);
   for(const s of r.samples){assert.equal(s.hdg,h);assert.ok(Math.abs(s.twa-diff(h,0))<1e-8)}
   count++;modeCounts[mode]++;
  }
 }
 for(const boat of Object.values(boats))for(const signed of [-145,-60,60,145])for(const base of [358,90,180]){
  const wind=(lat,lon,t)=>({tws:25,twd:norm(base+(t-startTime)/60000*.25+.1*(lat-36))});
  const h=norm(Math.round(base-signed)),cmd={mode:'TWA',h,signed};
  const r=integrateCommand(d0,cmd,120,wind,boat,null,null,true);
  assert.ok(r);assert.ok(diff(r.samples[0].hdg,r.samples.at(-1).hdg)>25);
  for(const s of r.samples){const err=Math.abs(s.twa-Math.abs(signed));maxLocked=Math.max(maxLocked,err);assert.ok(err<1.01)}
  // Re-run same fixed compass course in varying wind: heading remains fixed.
  const fixed=integrateCommand(d0,{mode:'HDG',h},120,wind,boat,null,null,true);
  assert.ok(fixed.samples.every(s=>s.hdg===h));maxAngle=Math.max(maxAngle,diff(fixed.samples[0].twa,fixed.samples.at(-1).twa));
  assert.ok(distance(fixed,r)>.1);
  count+=2;modeCounts.HDG++;modeCounts.TWA++;
 }
 console.log(JSON.stringify({label,count,modeCounts,maxRhumbNm:maxRhumb,maxLockedAngleError:maxLocked,maxFixedCourseTWADrift:maxAngle}));
}
verify('fallback');
const paths=process.argv.slice(2);
if(paths[0]&&!paths[0].endsWith('.json')){await loadReference(readFileSync(paths.shift()));verify('reference')}
for(const file of paths){
 const d=JSON.parse(readFileSync(file)),f=checkedForecast(d);let n=0,miss=0,ss=0,ds=0,maxS=0,maxD=0;
 for(let i=1;i<d.result.path.length;i++){
  const a=d.result.path[i-1],b=d.result.path[i],w=f.wind((a.lat+b.lat)/2,lonNorm(a.lon+lonNorm(b.lon-a.lon)/2),(a.time+b.time)/2);
  if(!w){miss++;continue}if(!Number.isFinite(b.tws)||!Number.isFinite(b.twd))continue;
  const x=Math.abs(w.tws-b.tws),y=diff(w.twd,b.twd);n++;ss+=x;ds+=y;maxS=Math.max(maxS,x);maxD=Math.max(maxD,y);
 }
 console.log(JSON.stringify({version:d.version,boat:d.options.boat.name,forecastRun:f.runId,n,miss,meanSpeedResidual:ss/n,meanDirectionResidual:ds/n,maxSpeedResidual:maxS,maxDirectionResidual:maxD}));
}

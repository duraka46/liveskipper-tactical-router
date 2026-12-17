// Heuristic agreement of deterministic cycles, NOT calibrated forecast probability.
import {positionAt} from './core-7165.js';
const H=3600000;
export const BANDS=[[0,12,100],[12,24,95],[24,48,85],[48,72,70],[72,96,55],[96,120,40],[120,144,30],[144,168,20]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sourceAt(manifest,time){
 const steps=manifest.steps,idx=steps.findIndex(s=>Date.parse(s.valid_time)>=time);
 if(idx<0||time<Date.parse(steps[0].valid_time))return [];
 const source=s=>s.carried_over_from||manifest.run_id;
 return [...new Set([source(steps[idx]),...(Date.parse(steps[idx].valid_time)===time?[]:[source(steps[Math.max(0,idx-1)])])])];
}
function agreement(samples){
 if(samples.length<2||samples.some(w=>!w||!Number.isFinite(w.tws)||!Number.isFinite(w.twd)))return null;
 let max=0,ds=0,da=0;
 for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++){
  const a=samples[i],b=samples[j],dv=Math.abs(a.tws-b.tws),angle=Math.abs(((a.twd-b.twd+540)%360)-180);
  // Calm wind direction is unreliable; emphasize disagreement of velocity.
  const effectiveAngle=angle*clamp(Math.min(a.tws,b.tws)/5,0,1);
  ds=Math.max(ds,dv);da=Math.max(da,effectiveAngle);
  max=Math.max(max,Math.max(dv/5,effectiveAngle/45));
 }
 return {severity:max,speed:ds,angle:da};
}
export function stabilityProfile(paths,scenarios,departure){
 const init=scenarios.at(-1)?.initTime??departure,last=scenarios.at(-1);
 let bins=BANDS.map(([start,end,base])=>({start,end,base,weight:base,samples:0,times:new Set(),severities:[],speed:0,angle:0}));
 for(const path of paths){
  if(!path?.length)continue;
  const end=path.at(-1).time;
  // Sample identical coordinates and valid times in every run; never compare
  // a carried-over source against itself as independent evidence.
  for(let t=departure;t<=end;t+=3*H){
   const b=bins.find(b=>(t-init)/H>=b.start&&(t-init)/H<b.end);
   if(!b)continue;const p=positionAt(path,t);if(!p)continue;
   const sources=scenarios.map(s=>s.sourceAt?.(t));
   if(sources.some(s=>s&&!s.length)||sources.some((s,i)=>s&&sources.slice(0,i).some(q=>q&&q.some(id=>s.includes(id)))))continue;
   const a=agreement(scenarios.map(s=>s.wind(p.lat,p.lon,t)));
   if(!a)continue;b.samples++;b.times.add(t);b.severities.push(a.severity);b.speed+=a.speed;b.angle+=a.angle;
  }
 }
 let previous=100;
 for(const b of bins){
  const n=b.samples;
  b.validTimes=b.times.size;delete b.times;
  if(b.validTimes>=2){
   const values=b.severities.sort((a,b)=>a-b),q=values[Math.floor(.75*(n-1))];
   b.severity=q;b.meanSpeedDelta=b.speed/n;b.meanDirectionDelta=b.angle/n;
   b.status=q<=.4?'usklađena':q>=1?'nestabilna':'promjenjiva';
   // At most +10 percentage points for agreement, -20 for divergence.
   b.weight=clamp(b.base+(q<=.4?10:q>=1?-20:-5),10,100);
  }else b.status='nedovoljno podataka';
  // A later time band may not receive a greater weight than an earlier one.
  b.weight=Math.min(previous,b.weight);previous=b.weight;
  delete b.severities;delete b.speed;delete b.angle;
 }
 return {initTime:init,scenarioIds:scenarios.map(s=>s.id),bands:bins};
}
export function tacticalWeight(profile,time){
 const hours=Math.max(0,(time-profile.initTime)/H);
 return (profile.bands.find(b=>hours>=b.start&&hours<b.end)?.weight??profile.bands.at(-1).weight)/100;
}

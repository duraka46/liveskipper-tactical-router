// Offline analysis only. Does not write router settings, fetch data, or update the website.
import {validateManifest,weather,boats,speed,diff,norm,lonNorm} from './core-7165.js';
import {allSailPolars} from './sail-polars-70.js';
import {hasReference} from './reference-714.js';

const finite=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const median=a=>{const s=[...a].sort((a,b)=>a-b),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2};
const circularMean=a=>norm(Math.atan2(mean(a.map(x=>Math.sin(x*Math.PI/180))),mean(a.map(x=>Math.cos(x*Math.PI/180))))*180/Math.PI);
const rms=a=>Math.sqrt(mean(a.map(x=>x*x)));

// A missing or malformed crop must never become an apparent wind observation.
export function checkedForecast(data) {
 const m=validateManifest(data.forecast),g=m.grid,c=data.crop;
 if(typeof m.run_id!=='string'||!m.run_id||!c)throw Error('Missing forecast run or crop');
 const indices=(a,n)=>Array.isArray(a)&&a.length>0&&a.length<=n&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 if(!indices(c.rows,g.height)||!indices(c.cols,g.width)||!Array.isArray(c.frames)||c.frames.length!==m.steps.length)throw Error('Invalid crop indices or frame count');
 const size=c.rows.length*c.cols.length*2,rr=new Set(c.rows),cc=new Set(c.cols);
 const frames=Array.from(c.frames,s=>{
  if(s==null)return null;
  if(typeof s!=='string')throw Error('Invalid crop encoding');
  const bytes=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  if(bytes.length!==size)throw Error('Truncated or oversized crop');
  const f=new Uint8Array(g.width*g.height*2);let k=0;
  for(const y of c.rows)for(const x of c.cols){const i=(y*g.width+x)*2;f[i]=bytes[k++];f[i+1]=bytes[k++]}
  return f;
 });
 if(frames.every(x=>x===null))throw Error('No usable forecast frames');
 return {runId:m.run_id,wind(lat,lon,t){
  if(!finite(lat,-90,90)||!finite(lon,-180,180)||!Number.isFinite(t))return null;
  const y=(lat-g.lat0)/g.dlat,x=norm(lon-g.lon0)/g.dlon;
  if(!rr.has(Math.floor(y))||!rr.has(Math.min(g.height-1,Math.floor(y)+1))||!cc.has(Math.floor(x))||!cc.has((Math.floor(x)+1)%g.width))return null;
  return weather(m,frames,lat,lon,t);
 }};
}

// Observations must be from the game at its ACTUAL position/time, not router
// forecasts or waypoints. Train/validation sessions must be independent,
// with different forecast runs. Fit within one boat/sail/configuration only.
// Report suggestions, never apply them. Factors pertain to displayed speed in
// knots, not accelerated simulation time. Do not mix the two.
export function evaluateCalibration(samples,forecasts,{model=hasReference()?'reference':'fallback'}={}){
 if(!Array.isArray(samples)||!Array.isArray(forecasts))throw Error('Expected arrays');
 if(model!==(hasReference()?'reference':'fallback'))throw Error('Requested model not loaded');
 const byRun=new Map(forecasts.map(f=>[f.runId,f]));
 if(byRun.size!==forecasts.length)throw Error('Duplicate forecast run: select an unambiguous archive');
 const accepted=[],seen=new Set(),rejected={};
 const reject=reason=>{rejected[reason]=(rejected[reason]||0)+1};
 for(const s of samples){
  if(!s||s.source!=='game-observation'||s.speedUnit!=='kn'||s.simulationSpeed!==1||typeof s.session!=='string'||!s.session||!['train','validation'].includes(s.split)||!finite(s.time,1e12,1e14)||!finite(s.lat,-89.5,89.5)||!finite(s.lon,-180,180)||!finite(s.tws,0,100)||!finite(s.twd,0,360)||!finite(s.heading,0,360)||!finite(s.bsp,0,100)||!boats[s.boat]||!(s.sail==='auto'||boats[s.boat].sails.includes(s.sail))){reject('invalid-observation');continue}
  const key=[s.time,s.lat,s.lon,s.boat,s.sail].join('|');
  if(seen.has(key)){reject('duplicate');continue}seen.add(key);
  const f=byRun.get(s.forecastRun),w=f?.wind(s.lat,s.lon,s.time);
  if(!w||!finite(w.tws,0,100)||!finite(w.twd,0,360)){reject('unmatched-forecast');continue}
  if(w.tws<2||s.tws<2){reject('calm');continue}
  const b=boats[s.boat],pred=speed(s.tws,diff(s.heading,s.twd),{...b,sail:s.sail,polar:allSailPolars[s.boat][s.sail]||b.polar});
  if(!finite(pred,0,100)){reject('invalid-model');continue}
  // Very low speeds are excluded from ratio-fitting, but remain a separately
  // counted exclusion; cannot infer scale factors from no-go zone or anchoring.
  if(pred<1||s.bsp<1){reject('low-speed');continue}
  accepted.push({...s,w,pred});
 }
 const config=new Set(accepted.map(s=>s.boat+'|'+s.sail));
 const train=accepted.filter(s=>s.split==='train'),test=accepted.filter(s=>s.split==='validation');
 const result={model,accepted:accepted.length,rejected,train:train.length,validation:test.length,recommendation:null};
 const sessions=a=>new Set(a.map(s=>s.session)),runs=a=>new Set(a.map(s=>s.forecastRun));
 const overlap=(a,b)=>[...a].some(x=>b.has(x));
 // Predeclared conservative screening, not a statistical guarantee.
 if(config.size!==1||train.length<30||test.length<20||sessions(train).size<2||sessions(test).size<2||runs(train).size<2||runs(test).size<2||overlap(sessions(train),sessions(test))||overlap(runs(train),runs(test))||Math.max(...train.map(s=>s.time))>=Math.min(...test.map(s=>s.time)))return {...result,status:'insufficient-independent-data'};
 const range=a=>Math.max(...a.map(s=>s.tws))-Math.min(...a.map(s=>s.tws));
 if(range(train)<5||range(test)<5)return {...result,status:'insufficient-wind-coverage'};
 const windFactor=median(train.map(s=>s.tws/s.w.tws)),windOffset=lonNorm(circularMean(train.map(s=>lonNorm(s.twd-s.w.twd)))),speedFactor=median(train.map(s=>s.bsp/s.pred));
 const candidate={windFactor,windOffset,speedFactor};
 if(!finite(windFactor,.85,1.15)||!finite(windOffset,-15,15)||!finite(speedFactor,.85,1.15))return {...result,status:'candidate-outside-conservative-range',candidate};
 const metrics=(ss,c)=>({
  windSpeed:rms(ss.map(s=>s.tws-s.w.tws*c.windFactor)),
  windDirection:rms(ss.map(s=>diff(s.twd,s.w.twd+c.windOffset))),
  boatSpeed:rms(ss.map(s=>s.bsp-s.pred*c.speedFactor))
 });
 const identity={windFactor:1,windOffset:0,speedFactor:1},before=metrics(test,identity),after=metrics(test,candidate);
 const perSession=[...sessions(test)].map(session=>{const a=test.filter(s=>s.session===session);return {n:a.length,before:metrics(a,identity),after:metrics(a,candidate)}});
 // Separately validate each factor. Require >10% held-out gain and practical
 // floor; also require no degradation in any held-out session. Do not combine
 // factors unless the end-to-end route is later replay-tested.
 const checks=[['windFactor','windSpeed',.1],['windOffset','windDirection',1],['speedFactor','boatSpeed',.1]];
 const supported=checks.filter(([,k,min])=>before[k]-after[k]>min&&after[k]<before[k]*.9&&perSession.every(s=>s.after[k]<=s.before[k]+1e-9)).map(([key])=>key);
 return {...result,status:supported.length?'candidate-for-replay-only':'no-validated-improvement',candidate,before,after,perSession,supported};
}

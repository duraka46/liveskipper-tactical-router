import fs from 'node:fs';
import assert from 'node:assert/strict';
import {boats,speed,makeLand,gateCrossing,distance} from './core-7165.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
import {searchStrategicRoutes} from './strategic-search-7173.js';
import {makeRouteReference} from './route-compare-7168.js';
import {evaluateEndurance,rankEnduranceMatrix} from './endurance-7173.js';
import {routeSections,checkpointTimes,adaptiveRank} from './adaptive-rank-7172.js';
import {steeringMetrics} from './precision-716.js';
import {refineStrategicNeighborhood as stable} from './strategic-neighborhood-7174.js';
import {refineStrategicNeighborhood as fine} from './strategic-neighborhood-718-fine.js';
import {diagnosticWind} from './debug-7165.js';
import {correctedWind} from './performance-716.js';
const H=3600000,MIN=60000,departure=Date.UTC(2026,0,1);
const round=x=>Math.round(x*100)/100;
function synthetic(name,kind){
 const tws={steady:15,shift:16,storm:28,light:6}[kind];
 const boat={...boats[name],sail:'auto',simulationSpeed:1,speedFactor:1};
 const leg=Math.max(1.7,speed(tws,130,boat)*15/60);
 const gate=(lon,lat=0)=>({type:'gate',a:{lat:lat-.4,lon},b:{lat:lat+.4,lon}});
 const wind=(lat,lon,t)=>{const h=(t-departure)/H;return {tws:Math.max(1,tws+(kind==='steady'?0:kind==='light'?1.8:3)*Math.sin(h/6+lat*.6)),twd:220+(kind==='steady'?0:kind==='light'?12:kind==='storm'?17:35)*Math.sin(h/9+lon*.15)}};
 const alter=(w,k)=>(la,lo,t)=>{const v=w(la,lo,t);return v&&{tws:Math.max(.1,v.tws+(k===1?-1:1.5)),twd:v.twd+(k===1?-5:7)}};
 const opts={start:{lat:0,lon:0},targets:[gate(leg),gate(leg*1.65,.18)],departure,maxTime:departure+96*H,boat,wind,steeringMode:'auto',quality:'fine',land:null};
 return {label:name+'/'+kind,opts,scenarios:[{id:'perturb-a',wind:alter(wind,1),maxTime:opts.maxTime},{id:'perturb-b',wind:alter(wind,2),maxTime:opts.maxTime},{id:'current',wind,maxTime:opts.maxTime}]};
}
function historic(p){
 const d=JSON.parse(fs.readFileSync(p)),boat={...boats.foilmax,sail:d.options.boat.sail??'auto',simulationSpeed:d.options.boat.simulationSpeed??1,speedFactor:d.options.boat.speedFactor??1};
 const wind0=diagnosticWind(d),wind=(lat,lon,t)=>correctedWind(wind0(lat,lon,t),d.calibration);
 const maxTime=Math.min(d.options.maxTime,Date.parse(d.forecast.steps.at(-1).valid_time));
 const opts={...d.options,boat,wind,maxTime,steeringMode:'auto',quality:'fine',land:makeLand(JSON.parse(fs.readFileSync(new URL('./land10.json',import.meta.url))))};
 const stress=(lat,lon,t)=>{const w=wind(lat,lon,t);return w&&{tws:Math.max(.1,w.tws-1),twd:w.twd+4}};
 return {label:'saved-foil-'+d.version,opts,scenarios:[{id:'stress-not-GFS',wind:stress,maxTime},{id:'current',wind,maxTime}]};
}
async function run({label,opts,scenarios}){
 const start=performance.now();
 const direct=await generateEnduranceDirect(opts);
 if(!direct.length)return {label,skip:'no complete direct route under current crop/forecast'};
 const scan=await searchStrategicRoutes(direct[0].result,opts);
 const first=scan.candidates.find(c=>c.result.strategic?.leg===0&&c.result.strategic.hours>=2);
 if(!first)return {label,skip:'no eligible strategic first-leg seed',trials:scan.tested};
 const seed=first.result,before=JSON.stringify(seed),sections=routeSections(opts);
 const captureCheckpoints=replay=>checkpointTimes(replay,sections,opts.departure);
 const replay=async cs=>{
  if(cs.length<2)return [];
  const res=await evaluateEndurance(cs,opts,scenarios,{captureCheckpoints});
  if(!res.ok&&!res.rows)return [];
  return (res.rows??[]).filter(r=>Math.abs(r.scenarios.at(-1).eta-cs.find(c=>c.id===r.id).result.path.at(-1).time)<=MIN);
 };
 const choices=[{id:'seed',result:seed},{id:'direct',result:direct[0].result}];
 const initial=await replay(choices);
 if(initial.length<2)return {label,skip:'initial candidates failed stress replay'};
 let t=performance.now();const coarse=await stable(seed,opts);const coarseMs=performance.now()-t;
 t=performance.now();const exp=await fine(seed,opts,{experimentalFine:true});const fineMs=performance.now()-t;
 assert.equal(JSON.stringify(seed),before);
 assert.ok(coarse.tested<=12&&exp.tested<=12&&(exp.fineTested??0)<=6&&coarse.candidates.length<=24&&exp.candidates.length<=30);
 const missing=coarse.candidates.filter(c=>!exp.candidates.some(q=>q.id===c.id)).length;
 const newCandidates=exp.candidates.filter(c=>c.id.startsWith('fine-'));
 for(const c of [...coarse.candidates,...exp.candidates]){
   assert.ok(makeRouteReference(c.result,opts.targets));assert.equal(c.result.path.filter(p=>p.finished).length,opts.targets.length);
   for(let i=1;i<c.result.path.length;i++){
    assert.ok(c.result.path[i].time>c.result.path[i-1].time);
    if(opts.land)assert.ok(!opts.land.segment(c.result.path[i-1],c.result.path[i]));
   }
 }
 const coarseRows=await replay(coarse.candidates);
 const newRows=await replay(newCandidates);
 const expCoarse=exp.candidates.filter(c=>!c.id.startsWith('fine-'));
 const expRows=missing?await replay(expCoarse):coarseRows;
 const stablePool=[...initial,...coarseRows],finePool=[...initial,...expRows,...newRows];
 const modes=[];
 for(const mode of ['endurance','adaptive']){
  const rank=(rows,candidates)=>mode==='adaptive'?(adaptiveRank(rows,candidates.filter(c=>rows.some(q=>q.id===c.id)),opts,scenarios,sections,'seed')??rankEnduranceMatrix(rows,{referenceId:'seed'})):rankEnduranceMatrix(rows,{referenceId:'seed'});
  const stableChoices=[...choices,...coarse.candidates],fineChoices=[...choices,...exp.candidates];
  const a=rank(stablePool,stableChoices),b=rank(finePool,fineChoices);
  if(!a.ok||!b.ok){modes.push({mode,skip:'rank failed'});continue;}
  const base=a.ranked.find(q=>q.id===a.selectedId),next=b.ranked.find(q=>q.id===b.selectedId);
  const delta=base.scenarios.map((q,i)=>({finishSec:round((q.eta-next.scenarios[i].eta)/1000),gateSec:round((q.nextEta-next.scenarios[i].nextEta)/1000),allGateSec:q.gateTimes.map((x,j)=>round((x-next.scenarios[i].gateTimes[j])/1000))}));
  const m0=steeringMetrics(stableChoices.find(q=>q.id===base.id).result.path),m1=steeringMetrics(fineChoices.find(q=>q.id===next.id).result.path);
  const maneuverOk=['commands','alternating','rapid','hard','sharp'].every(k=>m1[k]<=m0[k])&&m1.tacks+m1.gybes<=m0.tacks+m0.gybes;
  const safe=delta.every(q=>q.finishSec>=-1&&q.allGateSec.every(x=>x>=-1))&&maneuverOk;
  modes.push({mode,base:base.id,next:next.id,delta,m0,m1,safe,material:safe&&delta.some(q=>q.finishSec>=10),selectedFine:next.id.startsWith('fine-')});
 }
 return {label,coarseTrials:coarse.tested,fineTrials:exp.fineTested??0,coarseCount:coarse.candidates.length,fineCount:newCandidates.length,replayed:newRows.length,missing,coarseMs:round(coarseMs),fineMs:round(fineMs),elapsedMs:round(performance.now()-start),modes};
}

export {synthetic,historic,run};

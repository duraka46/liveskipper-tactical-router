import {readFileSync} from 'node:fs';
import {boats,route,makeLand,distance,integrateCommand,diff} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
import {searchStrategicRoutes,fastestStrategic} from './strategic-search-7173.js';
import {selectEnduranceRoute} from './endurance-select-7174.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
import {estimateRecourse,rankRolling,sailFirstWindow} from './rolling-tactics-718.mjs';
import assert from 'node:assert/strict';
const H=3600000,t=Date.UTC(2026,0,1);
if(process.env.LS_REFERENCE)await loadReference(readFileSync(process.env.LS_REFERENCE));
const mode=process.env.LS_REFERENCE?'reference':'fallback';
const configs=[
 ['class40','steady',7],['imoca2018','front',10],['vor65','corridor',10],['mod70','front',14],['foilmax','corridor',16],['naish','shifting',4],['lskmono','calm',6],
 ['class40','calm',8],['vor65','shifting',11],['foilmax','front',15],['mod70','corridor',14],['imoca2018','shifting',10],
 ['class40','front',25],['vor65','corridor',36],['imoca2018','calm',32]
];
const gate=(lon,center=0,width=1.2)=>({type:'gate',a:{lat:center-width,lon},b:{lat:center+width,lon}});
function fixture([key,pattern,span],i){
 const boat={...boats[key],sail:'auto',simulationSpeed:1,speedFactor:1};
 const targets=[gate(span*.57,.15,1.3),gate(span,-.15,1.1)];
 // Wind patterns are fully synthetic, with independent held-out perturbations.
 // Ocean-scale fields (degrees and hours) stay smooth and deterministic.
 function field(shift,phase,level){
  return (lat,lon,time)=>{
   const x=lon/span,y=lat,h=(time-t)/H;
   let tws=17,twd=213;
   if(pattern==='steady'){tws=15+1.5*Math.sin(h/14+phase);twd=212+5*Math.sin(h/18+phase);}
   if(pattern==='front'){
    const center=.1+.75*Math.sin(x*3+h/25+phase)+shift;
    tws=10+15*Math.exp(-(((y-center)/.65)**2))+2*Math.sin(x*9-h/11+phase);
    twd=213+22*Math.tanh((y-center)*1.3)+8*Math.sin(h/22+phase);
   }
   if(pattern==='corridor'){
    const center=.75*Math.sin(x*4+.9+phase)+shift;
    tws=8+19*Math.exp(-(((y-center)/.52)**2))+3*Math.cos(h/18+phase);
    twd=222+16*Math.sin(x*4+phase)+9*Math.tanh(y-center);
   }
   if(pattern==='shifting'){
    tws=12+8*Math.sin((x*2-h/50+phase)*Math.PI)**2+5*Math.exp(-(((y-.7-shift)/.8)**2));
    twd=208+49*Math.sin(x*4-h/28+phase)+8*Math.tanh(y-shift);
   }
   if(pattern==='calm'){
    const center=.1+shift+.4*Math.sin(h/36+phase);
    tws=19-14*Math.exp(-(((y-center)/.7)**2)-(((x-.46)/.26)**2));
    twd=205+9*Math.sin(x*4+h/18+phase);
   }
   return {tws:Math.max(3,Math.min(45,tws+level)),twd:(twd+360)%360};
  }
 }
 const opts={start:{lat:0,lon:0},targets,departure:t,boat,land:null,maxTime:t+168*H,step:60,quality:'fast',steeringMode:'auto',smart:true,race:false};
 const scenarios=[{id:'prev',initTime:t-6*H,maxTime:opts.maxTime,wind:field(-.30,-.20,-.5)},{id:'curr',initTime:t,maxTime:opts.maxTime,wind:field(.15,.10,.5)}];
 const truth=[{id:'future-west',maxTime:opts.maxTime,wind:field(-.52,.40,-.7)},{id:'future-east',maxTime:opts.maxTime,wind:field(.48,-.35,.8)}];
 return {label:key+'/'+pattern,opts:{...opts,wind:scenarios[1].wind},scenarios,truth};
}
function signature(c){const p=c.result.path;return [p.length,p.at(-1).time,p[1]?.hdg,p[1]?.signed].join('|')}
const eta=c=>c.result.path.at(-1).time;
const stats=result=>({hours:(result.path.at(-1).time-t)/H,gateHours:(result.path.find(p=>p.finished).time-t)/H,length:result.path.length,commands:result.path.reduce((n,p,i,a)=>n+(i>0&&i!==1&&(p.mode!==a[i-1].mode||(p.mode==='TWA'?p.signed!==a[i-1].signed:diff(p.hdg,a[i-1].hdg)>.25))?1:0),1)});
const range=process.argv.slice(2).map(Number),indices=range.length?range:configs.map((_,i)=>i);
for(const i of indices){
 const {label,opts,scenarios,truth}=fixture(configs[i],i),s=performance.now();
 try{
  const ds=await generateEnduranceDirect(opts);if(!ds.length){console.log(JSON.stringify({mode,label,skip:'no feasible direct seed'}));continue}
  // Actual isochrone search in every fixture. The test deliberately uses
  // coarse 60-minute search layers (still 5/2-minute physical integration).
  let race=await route({...opts,refine:false,variant:0});
  if(race.partial||!makeRouteReference(race,opts.targets)){console.log(JSON.stringify({mode,label,skip:'Race incomplete',direct:stats(ds[0].result)}));continue}
  // Keep the faster verified direct seed if bounded isochrones missed it.
  if(eta(ds[0])<race.path.at(-1).time)race=ds[0].result;
  const scan=await searchStrategicRoutes(race,opts);race=fastestStrategic(race,scan);
  const immutable=JSON.stringify(race);
  const end=await selectEnduranceRoute(race,ds.slice(1,3).map(c=>c.result),opts,scenarios,{adaptive:false,strategicScan:scan});
  const adaptive=await selectEnduranceRoute(race,ds.slice(1,3).map(c=>c.result),opts,scenarios,{adaptive:true,strategicScan:scan});
  assert.equal(JSON.stringify(race),immutable);
  const pool=[],seen=new Set();
  const add=(id,result)=>{const c={id,result};if(!makeRouteReference(result,opts.targets))return null;const sig=signature(c);const old=pool.find(c=>signature(c)===sig);if(old)return old.id;pool.push(c);seen.add(sig);return id};
  const raceId=add('race',race),endId=add('endurance',end.result),adaptiveId=add('adaptive',adaptive.result);
  const other=[...scan.candidates,...ds].sort((a,b)=>eta(a)-eta(b));
  const diverse=[other[0],other.find(c=>c.side===-1),other.find(c=>c.side===1),...other].filter(Boolean);
  for(const c of diverse){if(pool.length>=6)break;add(c.id,c.result)}
  const proposed=await rankRolling(pool,adaptiveId,opts,scenarios,{windowHours:6});
  const selected=pool.find(c=>c.id===(proposed.selectedId||adaptiveId))||pool.find(c=>c.id===adaptiveId);
  const picked=[...new Set([raceId,endId,adaptiveId,selected.id])].map(id=>pool.find(c=>c.id===id));
  // Held-out recourse uses the SAME physical prefix and same continuation
  // evaluation for all strategies. Report feasibility and ETA separately.
  const held={};
  for(const c of picked){
   held[c.id]=[];
   for(const sc of truth){
    const re=await estimateRecourse(c.result,opts,sc,6);
    let stronger=null;
    if(process.env.STRONG==='1'){
     const rr=await estimateRecourse(c.result,opts,sc,6,async next=>{
      const direct=await generateEnduranceDirect(next,{width:12,limit:2,maxEvaluations:1200});
      const alternative=await route({...next,quality:'fast',step:60,smart:true,race:false,refine:false,variant:0});
      return alternative.partial?direct:[...direct,{result:alternative}];
     });
     stronger=rr.ok?(rr.eta-t)/H:null;
    }
    const fixed=await replayPreviousRoute(makeRouteReference(c.result,opts.targets),{...opts,wind:sc.wind});
    held[c.id].push({id:sc.id,stronger,recourse:re.ok?(re.eta-t)/H:null,fixed:fixed.ok?(fixed.eta-t)/H:null,prefix:re.ok?{lat:re.point.lat,lon:re.point.lon}:null,recourseError:re.ok?null:re.reason});
   }
  }
  console.log(JSON.stringify({mode,label,strategicTrials:scan.tested,strategicCandidates:scan.candidates.length,elapsedMs:Math.round(performance.now()-s),statuses:{endurance:end.ok,adaptive:adaptive.ok,adaptiveConfirmed:adaptive.metadata?.adaptiveConfirmed,rolling:proposed.ok},ids:{race:raceId,endurance:endId,adaptive:adaptiveId,rolling:selected.id},stats:{race:stats(race),endurance:stats(end.result),adaptive:stats(adaptive.result),rolling:stats(selected.result)},training:{rows:proposed.rows?.map(r=>({id:r.id,scoreMin:r.score/60000,etaHours:(r.eta-t)/H,commands:r.maxCommands})),excluded:proposed.excluded},held}));
 }catch(e){console.log(JSON.stringify({mode,label,error:String(e.stack??e)}))}
}

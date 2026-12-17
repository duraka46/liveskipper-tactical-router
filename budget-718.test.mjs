import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boats} from './core-7165.js';
import {loadReference} from './reference-714.js';
import {generateEnduranceDirect as original} from './endurance-candidates-7171.js';
import {generateEnduranceDirect as experimental} from './endurance-candidates-budget-718.mjs';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';
if(process.argv[2])await loadReference(readFileSync(process.argv[2]));
const H=3600000,t=Date.UTC(2026,0,1);
const gate=(lon,center=0,width=1)=>({type:'gate',a:{lat:center-width,lon},b:{lat:center+width,lon}});
const options=(key='class40',n=5,span=25)=>({start:{lat:0,lon:0},targets:Array.from({length:n},(_,i)=>gate((i+1)*span/n,.25*Math.sin(i),1.1)),departure:t,boat:{...boats[key],sail:'auto'},land:null,wind:(lat,lon,time)=>({tws:17+3*Math.sin(lon/4+(time-t)/H/22)+Math.sin(lat),twd:217+10*Math.sin(lon/5)}),maxTime:t+168*H,step:60,quality:'fast',steeringMode:'auto'});
for(const [key,n,span,budget] of [['class40',2,10,3000],['class40',3,12,3000],['class40',5,25,3000],['vor65',8,40,1200],['imoca2018',12,40,3000],['mod70',5,26,3000],['foilmax',6,32,3000],['naish',5,4,3000],['lskmono',5,12,3000]]){
 const o=options(key,n,span),t0=performance.now(),a=await original(o,{maxEvaluations:budget}),t1=performance.now(),b=await experimental(o,{maxEvaluations:budget}),t2=performance.now();
 if(n<=3)assert.deepEqual(a,b);
 assert.ok(b.length, 'Experimental result must exist');
 for(const c of b){assert.ok(c.evaluations<=budget);const ref=makeRouteReference(c.result,o.targets),r=await replayPreviousRoute(ref,o);assert.ok(r.ok,r.reason);assert.equal(r.gateTimes.length,n);assert.ok(Math.abs(r.eta-c.result.path.at(-1).time)<60000);}
 console.log(JSON.stringify({key,n,budget,original:a.length,experimental:b.length,evaluations:b[0].evaluations,originalMs:Math.round(t1-t0),experimentalMs:Math.round(t2-t1),etaHours:(b[0].result.path.at(-1).time-t)/H}));
}
assert.deepEqual(await experimental(options(),{maxEvaluations:10}),[]);
assert.deepEqual(await experimental({...options(),cancel:()=>true}),[]);

assert.deepEqual(await experimental({...options(),land:{segment:()=>true}}),[]);
assert.deepEqual(await experimental({...options(),wind:()=>null}),[]);

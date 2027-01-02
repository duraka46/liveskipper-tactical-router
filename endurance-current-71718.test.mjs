import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rankFinishFirst,evaluateEndurance,FINISH_POLICY as P} from './endurance-current-71718.js';
import {rankFinishFirst as oldRank} from './endurance-finish-7178.js';
import {dominatesFinish} from './short-horizon-71718.js';
import {boats,integrateCommand} from './core-71714.js';
import {loadReference} from './reference-714.js';
const M=60000,H=60*M,T=Date.UTC(2026,11,18);
const row=(id,old,now,gate=now-20)=>({id,scenarios:[{id:'prev',eta:old*M,nextEta:old*M-20*M},{id:'curr',eta:now*M,nextEta:gate*M}]});
let a=[row('race',1500,600),row('conservative',800,990)];
assert.equal(rankFinishFirst(a).selectedId,'race');
assert.equal(oldRank(a).selectedId,'conservative');
a=[row('race',1000,600),row('near',700,600.5)];assert.equal(rankFinishFirst(a).selectedId,'near');
a=[row('race',1000,600),row('over-cap',700,601.01,100)];assert.equal(rankFinishFirst(a).selectedId,'race');
const missing={...a[0],scenarios:[{id:'prev',ok:false,eta:null,nextEta:null},a[0].scenarios[1]]};
assert.equal(rankFinishFirst([missing,a[1]]).selectedId,'race');
assert.equal(rankFinishFirst([missing]).ok,true);
assert.equal(rankFinishFirst([missing,{...a[1],scenarios:[a[1].scenarios[0],{id:'curr',eta:null,nextEta:null}]}]).ok,false);
assert.ok(dominatesFinish(row('faster',2000,599),row('slow',1000,600)));
let seed=1234567;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
for(let i=0;i<10000;i++){const rows=Array.from({length:2+Math.floor(rand()*24)},(_,j)=>row(String(j),120+1000*rand(),120+1000*rand(),30+80*rand()));const r=rankFinishFirst(rows),chosen=r.ranked.find(q=>q.id===r.selectedId);assert.ok(chosen.finishEligible);assert.ok(chosen.scenarios.at(-1).eta<=Math.min(...rows.map(q=>q.scenarios.at(-1).eta))+P.maxCurrentFinishDelayMs);assert.ok(chosen.previousRiskPenaltyMs<=M);}
const [ref,dir]=process.argv.slice(2);if(!ref||!dir)throw Error('Provide local WASM and archived export folder');
await loadReference(fs.readFileSync(ref));let matrix=0;
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json')&&x.includes('debug'))){
 const d=JSON.parse(fs.readFileSync(dir+'/'+f)),e=d.result?.endurance??d.result?.launchPreviousEndurance;if(!e?.rows?.length)continue;
 const old=e.rows.find(r=>r.id===e.selectedId),newRank=rankFinishFirst(e.rows,{referenceId:'race'});if(!newRank.ok)continue;
 const s=newRank.ranked.find(r=>r.id===newRank.selectedId);assert.ok(s.currentFinishRegret<=M);matrix++;
 if(f.includes('112040')){assert.equal(s.id,'race');assert.ok(old.scenarios.at(-1).eta-s.scenarios.at(-1).eta>6*H);console.log('FRIDAY',JSON.stringify({old:old.id,selected:s.id,oldCurrentETA:new Date(old.scenarios.at(-1).eta).toISOString(),newCurrentETA:new Date(s.scenarios.at(-1).eta).toISOString(),savedMs:old.scenarios.at(-1).eta-s.scenarios.at(-1).eta,eligible:newRank.finishPolicy.eligibleCount}));}
}
// Real current replay, unavailable archived forecast, partial and duplicate guard.
const boat={...boats.class40,sail:'auto'},wind=()=>({tws:16,twd:0}),start={lat:0,lon:0,time:T,total:0},goal={type:'gate',a:{lat:-.04,lon:.1},b:{lat:.04,lon:.1}};
const z=integrateCommand(start,{mode:'HDG',h:90},120,wind,boat,null,goal,true);assert.ok(z.finish);
const route={path:[start,...z.samples.map((p,i)=>({...p,mode:'HDG',leg:0,finished:i===z.samples.length-1,gateCrossed:i===z.samples.length-1,total:p.nm}))],partial:false,completedLegs:1};
const opts={start,departure:T,maxTime:T+3*H,targets:[goal],boat,wind,land:null},curr={id:'now',wind,maxTime:opts.maxTime},prev={id:'old',wind:()=>null,maxTime:opts.maxTime};
const result=await evaluateEndurance([{id:'race',result:route}],opts,[prev,curr],{referenceId:'race'});assert.equal(result.ok,true);assert.equal(result.selectedId,'race');assert.equal(result.ranked[0].scenarios[0].ok,false);assert.equal(result.ranked[0].scenarios[1].ok,true);
assert.equal((await evaluateEndurance([{id:'race',result:route}],opts,[curr],{referenceId:'race'})).ok,true);
assert.equal((await evaluateEndurance([{id:'race',result:route}],opts,[prev],{referenceId:'race'})).ok,false);
console.log(JSON.stringify({randomMatrices:10000,archivedMatrices:matrix,missingOldForecast:true,result:'PASS'}));

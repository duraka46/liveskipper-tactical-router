import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {boats,distance} from './core-71714.js';
import {macroLeg,macroPolicy} from './mod70-macro-long-71737.js';
import {ensembleEligible,improveMacroEnsemble,ensemblePolicy} from './mod70-macro-ensemble-71737.js';
import {auditPrintedSchedule} from './commands-71715.js';
await loadReference(fs.readFileSync(process.argv[2]));
const H=3600000,departure=Date.UTC(2026,11,19),boat={...boats.mod70,sail:'auto'},start={lat:0,lon:0},goal={type:'gate',a:{lat:-2.1,lon:-.3},b:{lat:-2.1,lon:.3}},o={boat,start,departure,targets:[goal],maxTime:departure+36*H,steeringMode:'auto',tacticalOptimizer:true,routeStrategy:'endurance',wind:()=>({tws:25,twd:0}),avoid:false};
assert.deepEqual([ensemblePolicy.searchMinutes,ensemblePolicy.beam,ensemblePolicy.branches,ensemblePolicy.maxPolishPasses],[55,144,3,2]);
const base={path:[{...start,time:departure,total:0},{...goal.a,time:departure+24*H,total:130,leg:0,finished:true}],partial:false,completedLegs:1,commandAudit:{checked:true}};
assert.ok(ensembleEligible(base,o));
const never=()=>{throw Error('must not calculate');};
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){
 const x={...o,boat:b,wind:never};
 assert.equal(ensembleEligible(base,x),false);assert.strictEqual(await improveMacroEnsemble(base,x,{longSearch:never,polish:never}),base);
}
for(const x of [{...o,steeringMode:'twa'},{...o,tacticalOptimizer:false},{...o,cancel:()=>true},{...o,targets:[{...goal,a:{lat:-.1,lon:0},b:{lat:-.1,lon:.1}}]}]){
 assert.equal(ensembleEligible(base,x),false);assert.strictEqual(await improveMacroEnsemble(base,x,{longSearch:never,polish:never}),base);
}
assert.strictEqual(await improveMacroEnsemble(base,{...o,routeStrategy:'adaptive'},{longSearch:never,polish:never}),base);
assert.strictEqual(await improveMacroEnsemble({...base,partial:true},o,{longSearch:never,polish:never}).then(r=>r.path),base.path);
let calls=0;
const retained=await improveMacroEnsemble(base,o,{longSearch:async()=>base,polish:async()=>{calls++;return base;}});
assert.equal(retained.macroEnsemble.status,'retained');assert.strictEqual(retained.path,base.path);assert.equal(calls,1);
const rows=await macroLeg(o,{limit:30});
assert.ok(rows.length);
for(const r of rows){const a=await auditPrintedSchedule(r,o);assert.ok(a.checked&&a.marks===1&&a.maxDriftNM<=.01);assert.ok(Math.min(distance(r.path.at(-1),goal.a),distance(r.path.at(-1),goal.b))>=macroPolicy.minGateClearance-1e-8);}
console.log('PASS: 55-minute solver; exact whole commands; unchanged other classes; locked TWA, disabled tactics, cancellation, short course, partial, missing prior forecast guards; failed improvement retains path.');

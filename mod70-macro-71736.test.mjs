import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadReference} from './reference-714.js';
import {boats,distance} from './core-71714.js';
import {auditPrintedSchedule} from './commands-71715.js';
import {macroEligible,macroLeg,challengeMacro,macroPolicy} from './mod70-macro-71736.js';
await loadReference(fs.readFileSync(process.argv[2]));
const H=3600000,departure=Date.UTC(2026,11,19),boat={...boats.mod70,sail:'auto'},start={lat:0,lon:0},goal={type:'gate',a:{lat:-2.1,lon:-.3},b:{lat:-2.1,lon:.3}},opts={boat,start,departure,targets:[goal],maxTime:departure+24*H,steeringMode:'auto',tacticalOptimizer:true,routeStrategy:'endurance',wind:()=>({tws:25,twd:0}),avoid:false};
const base={path:[{...start,time:departure,total:0},{...goal.a,time:departure+24*H,total:130,leg:0,finished:true}],partial:false,completedLegs:1,commandAudit:{checked:true}};
assert.ok(macroEligible(base,opts));
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){
 const o={...opts,boat:b,wind:()=>{throw Error('other class must not sample weather');}};
 assert.equal(macroEligible(base,o),false);assert.strictEqual(await challengeMacro(base,o),base);
}
for(const o of [{...opts,steeringMode:'twa'},{...opts,tacticalOptimizer:false},{...opts,cancel:()=>true},{...opts,targets:[{...goal,a:{lat:-.1,lon:0},b:{lat:-.1,lon:.1}}]}]){
 assert.equal(macroEligible(base,o),false);assert.strictEqual(await challengeMacro(base,o),base);
}
assert.strictEqual(await challengeMacro(base,{...opts,routeStrategy:'adaptive'}),base);
const failed=await challengeMacro(base,opts,{legSolver:async()=>[]});assert.strictEqual(failed.path,base.path);assert.equal(failed.macroSearch.status,'retained');
const rows=await macroLeg(opts,{limit:30});assert.ok(rows.length);
for(const r of rows){
 const a=await auditPrintedSchedule(r,opts),p=r.path.at(-1);assert.ok(a.checked&&a.marks===1&&a.maxDriftNM<=.01);assert.ok(Math.min(distance(p,goal.a),distance(p,goal.b))>=macroPolicy.minGateClearance-1e-8);assert.ok(r.path.slice(1).every(p=>Number.isInteger(p.hdg)&&(p.mode!=='TWA'||Number.isInteger(p.signed))));
}
console.log('PASS: full-circle integer HDG/TWA solver, complete gate audit, gate clearance, class identity, strategy and cancellation guards, failure preserves baseline');

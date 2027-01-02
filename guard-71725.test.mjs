import fs from 'node:fs';import assert from 'node:assert/strict';
import {improveVerifiedPlan} from './final-tactics-71725.js';
const d=JSON.parse(fs.readFileSync(process.argv[2]));const base=d.result,opts=d.options;
assert.ok(base.commandAudit.checked);
for(const [flag,o] of [['disabled',{...opts,tacticalOptimizer:false}],['locked',{...opts,steeringMode:'twa'}],['cancelled',{...opts,cancel:()=>true}]]){
 const r=await improveVerifiedPlan(base,o);assert.equal(r,base,flag);
}
const unverified={...base,commandAudit:{checked:false}};assert.equal(await improveVerifiedPlan(unverified,opts),unverified);
const adaptive=await improveVerifiedPlan(base,{...opts,routeStrategy:'adaptive',wind:()=>null},[]);
assert.deepEqual(adaptive.path,base.path);assert.equal(adaptive.finalTactics.savedMs,0);
console.log('PASS disabled, locked, cancelled, unverified, Adaptive missing archived forecast retain exact plan');

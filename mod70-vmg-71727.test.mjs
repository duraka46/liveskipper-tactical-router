import assert from 'node:assert/strict';
import {challengeMOD70,mod70Windows} from './mod70-vmg-71727.js';
import {boats} from './core-71714.js';
const base={path:[{time:0},{time:3600000}],commandAudit:{checked:true}};
const opts={targets:[{}],wind:()=>{throw Error('must not evaluate wind for ineligible routes');}};
for(const boat of Object.values(boats).filter(b=>b.name!=='MOD70')){
 assert.strictEqual(await challengeMOD70(base,{...opts,boat}),base,boat.name);
 assert.deepEqual(mod70Windows(base,{...opts,boat}),[]);
}
const boat=Object.values(boats).find(b=>b.name==='MOD70');
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{routeStrategy:'adaptive'}]]){
 assert.strictEqual(await challengeMOD70(r,{...opts,boat,...o}),r);
}
console.log('PASS: all non-MOD70 classes retain exact object; partial, unverified, locked TWA, disabled, cancelled and Adaptive without previous GFS retain incumbent');

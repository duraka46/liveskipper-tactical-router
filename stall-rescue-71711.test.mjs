import assert from 'node:assert/strict';
import {firstSustainedStall,firstRouteStall,rescueStall} from './stall-rescue-71711.js';
const mk=(seq)=>({path:[{time:0,total:0},...seq.map(([speed,leg,finished],i)=>({time:600000*(i+1),bsp:speed,leg,finished}))]});
assert.equal(firstSustainedStall(mk([[1,0],[0,0],[0,0],[1,0]])),null);
assert.deepEqual(firstSustainedStall(mk([[1,0],[0,0],[0,0],[0,0],[2,0]])),{index:1,leg:0,minutes:30});
assert.deepEqual(firstSustainedStall(mk([[2,0,true],[0,1],[0,1],[0,1],[0,1],[2,1]])),{index:1,leg:1,minutes:40});
assert.equal(firstSustainedStall(mk([[0,0],[0,0],[0,1],[0,1]])),null);
assert.equal(firstSustainedStall(mk([[0,0],[0,0],[0,0,true]])),null);
assert.equal(firstSustainedStall(mk([[.05,0],[.05,0],[.05,0]])),null);
const val=mk([[0,0],[0,0],[0,0]]);assert.equal(await rescueStall({...val,partial:true},{steeringMode:'auto'}).then(x=>x.partial),true);
assert.equal(await rescueStall(val,{steeringMode:'heading'}),val);
console.log('PASS stall thresholds, later legs, explicit heading and partial-route safeguards');

const naish={name:'Naish Windsurf'},other={name:'Class40'};
const short=mk([[0,0],[.2,0],[.7,0],[2,0]]);assert.deepEqual(firstRouteStall(short,naish),{index:0,leg:0,minutes:10,launch:true});assert.equal(firstRouteStall(short,other),null);assert.equal(firstRouteStall(mk([[1.1,0],[2,0]]),naish),null);assert.equal(firstRouteStall(mk([[0,0,true],[2,1]]),naish),null);assert.deepEqual(firstRouteStall(mk([[.6,0],[2,0]]),naish),{index:0,leg:0,minutes:0,launch:true});
console.log('PASS Naish short stall and slow launch; unrelated classes unchanged');

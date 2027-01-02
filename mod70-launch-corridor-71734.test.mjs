import assert from 'node:assert/strict';
import {launchCorridorTasks,challengeLaunchCorridors,launchCorridorPolicy} from './mod70-launch-corridor-71734.js';
import {boats} from './core-71714.js';
const H=3600000,departure=Date.UTC(2026,11,18,18),boat=Object.values(boats).find(b=>b.name==='MOD70'),goal={type:'waypoint',lat:-5,lon:0},path=Array.from({length:13},(_,i)=>({lat:-i*.4,lon:0,time:departure+i*H,total:i*20,leg:0,finished:i===12,mode:'HDG',hdg:180,actualHdg:180}));
const base={path,partial:false,completedLegs:1,commandAudit:{checked:true}};
const opts={boat,departure,targets:[goal],start:path[0],maxTime:departure+36*H,steeringMode:'auto',wind:(lat,lon,t)=>({tws:22,twd:230+Math.min(30,(t-departure)/H*8)})};
const x=launchCorridorTasks(base,opts);assert.ok(x);assert.equal(x.tasks.length,4);assert.deepEqual(x.tasks.map(q=>q.side),[1,-1,1,-1]);assert.deepEqual(x.tasks.map(q=>q.forced.minutes),[180,180,120,120]);assert.ok(x.tasks.every(q=>q.w.end===12&&!q.w.virtual&&q.forced.z.samples.length>0));assert.ok(x.shift>=launchCorridorPolicy.minShift);
const constant={...opts,wind:()=>({tws:22,twd:230})};assert.equal(launchCorridorTasks(base,constant),null);assert.strictEqual(await challengeLaunchCorridors(base,constant),base);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){const o={...opts,boat:b,wind:()=>{throw Error('other class must not sample wind');}};assert.equal(launchCorridorTasks(base,o),null);assert.strictEqual(await challengeLaunchCorridors(base,o),base);}
for(const [b,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{wind:()=>null}]]){assert.equal(launchCorridorTasks(b,{...opts,...o}),null);assert.strictEqual(await challengeLaunchCorridors(b,{...opts,...o}),b);}
assert.strictEqual(await challengeLaunchCorridors(base,{...opts,routeStrategy:'adaptive'}),base);
const r=await challengeLaunchCorridors(base,opts,{solveWindows:(_base,tasks)=>tasks.map(()=>Promise.resolve(null))});assert.strictEqual(r.path,base.path);assert.equal(r.launchCorridors.status,'retained');assert.equal(r.launchCorridors.tested,4);assert.equal(r.launchCorridors.savedMs,0);
console.log('PASS: constant wind speed with shift; protected both sides and durations; no shift; non-MOD70 identity; guards; failure retains prior route');

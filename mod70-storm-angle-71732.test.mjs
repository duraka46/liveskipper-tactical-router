import assert from 'node:assert/strict';
import {stormAngleWindows,challengeStormAngles} from './mod70-storm-angle-71732.js';
import {boats,bestVMG,norm} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),goal={type:'waypoint',lat:-5,lon:0},twd=250,tws=40,optimal=bestVMG(tws,boat).up.a;
const opts={boat,targets:[goal],start:{lat:0,lon:0},departure:day,wind:()=>({tws,twd}),steeringMode:'auto'};
function fixture(){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [h,m,lat,leg,done] of [[norm(twd-optimal),120,-.1,0,false],[norm(twd+optimal),150,-.2,0,false],[norm(twd-optimal+9),150,-1,0,false],[190,360,-3,0,false],[180,120,-5,0,true]]){
  t+=m*M;path.push({time:t,lat,lon:0,total:path.at(-1).total+Math.max(1,m/4),mode:'HDG',hdg:h,actualHdg:h,twa:54,bsp:10,leg,finished:done});
 }
 return {path,commandAudit:{checked:true},partial:false,completedLegs:1};
}
const base=fixture(),win=stormAngleWindows(base,opts);console.log('windows',optimal,win);
assert.equal(win.length,2);
assert.equal(win[0].kind,'widen-upwind');
assert.equal(win[1].kind,'tack-neighbourhood');
assert.ok(win.flatMap(x=>x.headings).length<=3);
assert.equal(win[0].w.end,base.path.length-1);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.deepEqual(stormAngleWindows(base,{...opts,boat:b}),[]);assert.strictEqual(await challengeStormAngles(base,{...opts,boat:b}),base);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{wind:()=>({tws:33,twd})}],[base,{wind:()=>null}]]){assert.deepEqual(stormAngleWindows(r,{...opts,...o}),[]);assert.strictEqual(await challengeStormAngles(r,{...opts,...o}),r);}
assert.strictEqual(await challengeStormAngles(base,{...opts,routeStrategy:'adaptive'}),base);
console.log('PASS: high-wind angle windows, bounded search, unchanged other boats, calm weather, explicit TWA, unchecked schedules, Adaptive and cancellation.');

import assert from 'node:assert/strict';
import {reachWindow,challengeReach} from './reach-rejoin-71730.js';
import {boats} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),opts={boat,targets:[{type:'waypoint',lat:-5,lon:0},{type:'waypoint',lat:-9,lon:0}],steeringMode:'auto'};
function fixture({h=0,mins=47,twa=90,next=180,leg=0,finished=false,last=180,mode='HDG'}={}){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [hdg,m,lat,ang,l,done,md] of [[270,110,0,50,0,false,'HDG'],[h,mins,.3,twa,0,finished,mode],[next,30,.1,54,leg,false,'TWA'],[190,180,-1,50,leg,false,'HDG'],[200,last,-2,50,leg,false,'HDG']]){
  t+=m*M;path.push({time:t,lat,lon:-.1,total:path.at(-1).total+Math.max(1,m/4),mode:md,hdg,actualHdg:hdg,signed:md==='TWA'?54:undefined,twa:ang,leg:l,finished:done});
 }
 return {path,commandAudit:{checked:true},partial:false};
}
const base=fixture(),x=reachWindow(base,opts);assert.ok(x);assert.equal(x.heading,0);assert.equal(x.minutes,45);assert.equal(x.w.index,1);assert.equal(x.w.end,5);assert.equal(x.turn,180);
for(const c of [{mins:5},{mins:130},{twa:50},{next:30},{leg:1},{finished:true},{last:10},{mode:'TWA'}]){const r=fixture(c);assert.equal(reachWindow(r,opts),null,JSON.stringify(c));assert.strictEqual(await challengeReach(r,opts),r);}
assert.equal(reachWindow(base,{...opts,targets:[{type:'waypoint',lat:5,lon:0}]}),null);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.strictEqual(await challengeReach(base,{...opts,boat:b}),base);assert.equal(reachWindow(base,{...opts,boat:b}),null);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{routeStrategy:'adaptive'}]]) assert.strictEqual(await challengeReach(r,{...opts,...o}),r);
console.log('PASS: short off-course reach detected; ordinary upwind, direct progress, lower turn, long/short holds, other legs, other classes and guard cases unchanged.');

import assert from 'node:assert/strict';
import {initialWindow,challengeInitialRejoin} from './initial-rejoin-71729.js';
import {boats} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),opts={boat,targets:[{}],steeringMode:'auto'};
function fixture(commands){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [h,mins,leg=0,mode='HDG',signed,finished=false] of commands){
  t+=mins*M;path.push({time:t,lat:0,lon:0,total:0,mode,hdg:h,actualHdg:h,signed,leg,finished});
 }
 return {path,commandAudit:{checked:true},partial:false};
}
const base=fixture([[169,5],[268,167],[313,30],[199,235],[202,183]]);
const x=initialWindow(base,opts);assert.ok(x);assert.equal(x.heading,268);assert.equal(x.short,5);assert.equal(x.turn,99);assert.equal(x.w.end,4);
for(const commands of [[[185,30],[270,186],[190,99],[218,316]],[[169,5],[190,167],[313,30],[199,235]],[[169,5],[268,10],[313,30],[199,350]],[[169,5],[268,167,1],[313,30,1],[199,235,1]],[[169,5],[268,167],[313,30],[199,235,0,'HDG',undefined,true]],[[169,5],[268,167],[313,30],[199,20]]]){
 const r=fixture(commands);assert.equal(initialWindow(r,opts),null);assert.strictEqual(await challengeInitialRejoin(r,opts),r);
}
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.strictEqual(await challengeInitialRejoin(base,{...opts,boat:b}),base);assert.equal(initialWindow(base,{...opts,boat:b}),null);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{routeStrategy:'adaptive'}]]) assert.strictEqual(await challengeInitialRejoin(r,{...opts,...o}),r);
console.log('PASS: isolated short start identified; normal tacks, separate legs, marks, short windows, every other class and all safety/strategy guards unchanged.');

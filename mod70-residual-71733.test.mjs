import assert from 'node:assert/strict';
import {residualWindows,challengeResidualTactics,residualPolicy} from './mod70-residual-71733.js';
import {boats,bestVMG,norm} from './core-71714.js';
const M=60000,day=Date.UTC(2026,11,18,19),boat=Object.values(boats).find(b=>b.name==='MOD70'),goal={type:'waypoint',lat:-5,lon:0},twd=250,tws=40,optimal=bestVMG(tws,boat).up.a;
const opts={boat,targets:[goal],start:{lat:0,lon:0},departure:day,wind:()=>({tws,twd}),steeringMode:'auto'};
function fixture(segments){
 const path=[{time:day,lat:0,lon:0,total:0}];let t=day;
 for(const [h,m] of segments){
  for(let i=0;i<m;i+=5){const step=Math.min(5,m-i);t+=step*M;path.push({time:t,lat:path.at(-1).lat-.001,lon:0,total:path.at(-1).total+step/6,mode:'HDG',hdg:h,actualHdg:h,twa:54,bsp:10,leg:0,finished:false});}
 }
 path.at(-1).finished=true;
 return {path,commandAudit:{checked:true},partial:false,completedLegs:1};
}
const base=fixture([[norm(twd-optimal),120],[norm(twd-optimal+9),180]]);
const win=residualWindows(base,opts);console.log('gate-ending',win);
assert.ok(win.some(x=>x.kind==='upwind-deficit'&&x.w.end===base.path.length-1));
const zig=fixture([[180,120],[260,3],[181,180]]);
const z=residualWindows(zig,opts);
assert.ok(z.some(x=>x.kind==='isolated-reversal'&&x.headings.includes(181)&&x.headings.includes(180)));
const legitimate=fixture([[180,120],[260,3],[100,180]]);
assert.ok(!residualWindows(legitimate,opts).some(x=>x.kind==='isolated-reversal'));
const calm={...opts,wind:()=>({tws:8,twd})};
assert.equal(residualWindows(base,calm).length,0);
for(const b of Object.values(boats).filter(b=>b.name!=='MOD70')){assert.deepEqual(residualWindows(base,{...opts,boat:b}),[]);assert.strictEqual(await challengeResidualTactics(base,{...opts,boat:b}),base);}
for(const [r,o] of [[{...base,partial:true},{}],[{...base,commandAudit:{checked:false}},{}],[base,{tacticalOptimizer:false}],[base,{steeringMode:'twa'}],[base,{cancel:()=>true}],[base,{wind:()=>null}]]){assert.deepEqual(residualWindows(r,{...opts,...o}),[]);assert.strictEqual(await challengeResidualTactics(r,{...opts,...o}),r);}
assert.strictEqual(await challengeResidualTactics(base,{...opts,routeStrategy:'adaptive'}),base);
assert.equal(residualPolicy.windows*2,residualPolicy.candidates);
console.log('PASS: gate-ending hold; short isolated reversal; no blanket tack ban; calm wind; other boats; audit, cancellation, steering and Adaptive guards.');

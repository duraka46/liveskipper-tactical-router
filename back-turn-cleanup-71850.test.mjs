import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadReference} from './reference-714.js';
import {readFile} from 'node:fs/promises';
import {boats,integrateCommand,speed,norm,lonNorm,distance} from './core-71750.js';
import {newReferenceBoats,xmasWhale,referenceAvailable} from './reference-classes-71798.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {simplifyBackTurns,backwardGroups,toleranceMs,etaWithin} from './back-turn-cleanup-71850.js';
import {safeMicroTactics,microAlreadyChecked as combinedChecked} from './micro-tactics-71850.js';
import {safeMicroTactics as prior} from './micro-tactics-71849.js';
if(!process.env.REFERENCE_WASM){test('reference WASM required',{skip:true},()=>{});}else{
await loadReference(await readFile(process.env.REFERENCE_WASM));const M=60000,H=60*M;
const open={segment:()=>false};
function oceanFixture(def,mode='twa',conf={}){
 const boat={...def,sail:'auto',simulationSpeed:1},departure=Date.UTC(2027,0,1,11),start={lat:0,lon:0},wind=conf.wind??(()=>({tws:18,twd:0})),land=conf.land??open;
 const goal={type:'gate',a:{lat:-.3,lon:.20},b:{lat:.3,lon:.20},role:'finish'},targets=conf.targets??[goal];
 const o={start,departure,targets,boat,wind,land,avoid:true,step:5,steeringMode:mode,routeStrategy:'race',maxTime:departure+24*H};
 const path=[{...start,time:departure,total:0}];let total=0;
 const schedule=conf.schedule??[[270,8,0],[90,600,0]];
 for(const [h,mins,leg] of schedule){
  const p=path.at(-1),w=wind(p.lat,p.lon,p.time),s=Math.round(lonNorm(w.twd-h)),t=mode==='twa'||mode==='auto'&&h!==270,c=t?{mode:'TWA',signed:s,h}:{mode:'HDG',h},z=integrateCommand(p,c,mins,wind,boat,land,targets[leg],true);
  assert(z?.samples?.length,def.name+' missing samples at '+h);
  for(const [i,n] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1;path.push({...n,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:n.hdg,leg,total:total+n.nm,finished:done,gateCrossed:done,buoy:done&&!!targets[leg].buoy});}
  total+=z.nm;
 }
 return [{path,partial:false,completedLegs:targets.length,remaining:0,commandAudit:{checked:false}},o];
}
async function fixture(def,mode,conf){const [r,o]=oceanFixture(def,mode,conf);r.commandAudit=await verifyFinal(r,o);assert(r.commandAudit.checked,JSON.stringify(r.commandAudit));return [r,o];}
const all=Object.values({...boats,...newReferenceBoats,xmasWhale});
for(const def of all)test('unnecessary backwards maneuver '+def.name,async()=>{
 const mode=def.name==='Xmas Whale'?'twa':'auto',[base,o]=await fixture(def,mode);assert(referenceAvailable(o.boat));
 assert.equal(backwardGroups(base,o).length,1);const a=await simplifyBackTurns(base,o),b=await simplifyBackTurns(base,o);
 assert.equal(a.backTurnCleanup.status,'simplified',JSON.stringify(a.backTurnCleanup));assert(a.path.at(-1).time<base.path.at(-1).time);assert.equal(backwardGroups(a,o).length,0);
 assert((await verifyFinal(a,o)).checked);assert.deepEqual(a.path,b.path);assert.equal(displayedGroups(a.path).length,1);assert(a.backTurnCleanup.tests<=360);
 if(mode==='twa')assert(a.path.slice(1).every(p=>p.mode==='TWA'));
 console.log(def.name,'saved s',((base.path.at(-1).time-a.path.at(-1).time)/1000).toFixed(2),'trials',a.backTurnCleanup.tests);
});
test('necessary backwards maneuver to escape land pocket',async()=>{
 const rects=[[-.015,.08,.004,.095],[.008,.08,-.02,.095]],land={segment:(a,b)=>rects.some(([x1,x2,y1,y2])=>Math.max(a.lon,b.lon)>=x1&&Math.min(a.lon,b.lon)<=x2&&Math.max(a.lat,b.lat)>=y1&&Math.min(a.lat,b.lat)<=y2)};
 const [base,o]=await fixture(boats.vor65,'heading',{wind:()=>({tws:20,twd:45}),land,schedule:[[270,9,0],[0,55,0],[90,600,0]]});
 assert(backwardGroups(base,o).length>0);const a=await simplifyBackTurns(base,o);assert.deepEqual(a.path,base.path);assert.equal(a.backTurnCleanup.status,'retained');assert((await verifyFinal(a,o)).checked);
 console.log('land pocket retained',a.backTurnCleanup.tests);
});
test('necessary backward reposition into later stronger wind under current forecast',async()=>{
 const dep=Date.UTC(2027,0,1,11),wind=(lat,lon,t)=>({tws:t<dep+8*M||lon<-.015||lat>.075?20:2,twd:45});
 const [base,o]=await fixture(boats.vor65,'heading',{wind,schedule:[[270,8,0],[0,55,0],[90,600,0]]});
 assert(backwardGroups(base,o).length>0);const a=await simplifyBackTurns(base,o);assert.deepEqual(a.path,base.path);assert.equal(a.backTurnCleanup.status,'retained');assert((await verifyFinal(a,o)).checked);
 console.log('wind corridor retained',a.backTurnCleanup.tests,a.backTurnCleanup.bestUnverifiedEta);
});
test('no trigger, cancellation, previous forecast guard, explicit modes and gate protection',async()=>{
 const [clean,no]=await fixture(boats.vor65,'heading',{schedule:[[90,600,0]]});const a=await simplifyBackTurns(clean,no);assert.deepEqual(a.path,clean.path);assert.equal(a.backTurnCleanup.tests,0);
 const [base,o]=await fixture(boats.vor65,'heading');
 for(const q of [{...o,cancel:()=>true},{...o,tacticalOptimizer:false},{...o,routeStrategy:'adaptive'},{...o,avoid:true,land:null}])assert.deepEqual((await simplifyBackTurns(base,q)).path,base.path);
 const b=await simplifyBackTurns(base,{...o,routeStrategy:'endurance'},{scenarios:[{id:'prev',wind:()=>null},{id:'now',wind:o.wind}]});assert.deepEqual(b.path,base.path);
 const head=await simplifyBackTurns(base,o);assert(head.path.slice(1).every(x=>x.mode==='HDG'));
 const [twa,tw]=await fixture(boats.vor65,'twa');assert((await simplifyBackTurns(twa,tw)).path.slice(1).every(x=>x.mode==='TWA'));
 const [w,wo]=await fixture(xmasWhale,'twa');assert.deepEqual((await simplifyBackTurns(w,{...wo,whaleFollow:{}})).path,w.path);
 assert.deepEqual((await simplifyBackTurns({...base,commandAudit:{checked:false}},o)).path,base.path);
 let stopped=false;const c=await simplifyBackTurns(base,{...o,cancel:()=>stopped},{progress:()=>{stopped=true;}});assert.deepEqual(c.path,base.path);
});
test('multi gate no shifted intermediate crossing',async()=>{
 const targets=[{type:'gate',a:{lat:-.3,lon:.1},b:{lat:.3,lon:.1},role:'via'},{type:'gate',a:{lat:-.3,lon:.20},b:{lat:.3,lon:.20},role:'finish'}];
 const [base,o]=await fixture(boats.vor65,'heading',{targets,schedule:[[90,600,0],[90,8,1],[270,4,1],[90,600,1]]});
 const a=await simplifyBackTurns(base,o);assert((await verifyFinal(a,o)).checked);const x=base.path.filter(p=>p.finished),y=a.path.filter(p=>p.finished);assert(y.length===2);assert(Math.abs(x[0].time-y[0].time)<=toleranceMs(base));assert(distance(x[0],y[0])<.25);assert(a.path.at(-1).time<=base.path.at(-1).time+toleranceMs(base));assert.equal(a.backTurnCleanup.status,'simplified');
});
test('time tolerance exact boundaries and no over-budget improvement',()=>{
 for(const [hours,ms] of [[2,0],[24,0],[30,0],[48,0],[49,0],[150,0]]){const r={path:[{time:0},{time:hours*H}]};assert.equal(toleranceMs(r),ms);assert(etaWithin(hours*H,hours*H+ms,ms));assert(!etaWithin(hours*H,hours*H+ms+.01,ms));}
});
test('repeat on already simplified route cannot ratchet ETA',async()=>{
 const [base,o]=await fixture(boats.vor65,'twa'),a=await simplifyBackTurns(base,o);
 assert.equal(a.backTurnCleanup.status,'simplified');assert.equal(await simplifyBackTurns(a,o),a);
});
for(const def of all)test('necessary coastal detour retained '+def.name,async()=>{
 const dep=Date.UTC(2027,0,1,11),boat={...def,sail:'auto',simulationSpeed:1},direction=def.name==='Naish Windsurf'?150:45,wind=()=>({tws:20,twd:direction}),origin={lat:0,lon:0,time:dep};
 const w=integrateCommand(origin,{mode:'HDG',h:270},8,wind,boat),n=integrateCommand(w,{mode:'HDG',h:0},40,wind,boat);assert(w?.lon<0&&n?.lat>0);
 const x=w.lon*.55,y=n.lat*.7,right=.07,rects=[[x,right,n.lat*.015,y],[.004,right,-.02,y]];
 const land={segment:(a,b)=>rects.some(([x1,x2,y1,y2])=>Math.max(a.lon,b.lon)>=x1&&Math.min(a.lon,b.lon)<=x2&&Math.max(a.lat,b.lat)>=y1&&Math.min(a.lat,b.lat)<=y2)};
 const targets=[{type:'gate',a:{lat:-1,lon:.2},b:{lat:1,lon:.2},role:'finish'}],mode=def.name==='Xmas Whale'?'twa':'heading';
 const [base,o]=await fixture(def,mode,{wind,land,targets,schedule:[[270,8,0],[0,40,0],[90,600,0]]});assert(backwardGroups(base,o).length>0);
 const a=await simplifyBackTurns(base,o);assert.deepEqual(a.path,base.path);assert.equal(a.backTurnCleanup.status,'retained');assert((await verifyFinal(a,o)).checked);
});
for(const def of all)test('beneficial wind corridor retained '+def.name,async()=>{
 const dep=Date.UTC(2027,0,1,11),boat={...def,sail:'auto',simulationSpeed:1},direction=def.name==='Naish Windsurf'?150:45,strong=()=>({tws:20,twd:direction}),origin={lat:0,lon:0,time:dep};
 const w=integrateCommand(origin,{mode:'HDG',h:270},8,strong,boat),n=integrateCommand(w,{mode:'HDG',h:0},40,strong,boat);assert(w?.lon<0&&n?.lat>0);
 const wind=(lat,lon,t)=>({tws:t<dep+8*M||lon<w.lon*.55||lat>n.lat*.7?20:1.0,twd:direction});
 const targets=[{type:'gate',a:{lat:-1,lon:.2},b:{lat:1,lon:.2},role:'finish'}],mode=def.name==='Xmas Whale'?'twa':'heading';
 const [base,o]=await fixture(def,mode,{wind,targets,schedule:[[270,8,0],[0,40,0],[90,600,0]]});assert(backwardGroups(base,o).length>0);
 const a=await simplifyBackTurns(base,o);assert.deepEqual(a.path,base.path);assert.equal(a.backTurnCleanup.status,'retained');assert((await verifyFinal(a,o)).checked);
});

test('combined production path is no slower and idempotent',async()=>{
 const [base,o]=await fixture(boats.vor65,'twa');
 const old=await prior(base,o),result=await safeMicroTactics(base,o);
 assert((await verifyFinal(result,o)).checked);
 assert(result.path.at(-1).time<=old.path.at(-1).time);
 assert.equal(backwardGroups(result,o).length,0);
 assert(combinedChecked(result));assert.equal(await safeMicroTactics(result,o),result);
});
test('clean path and cancellation preserve existing production behavior',async()=>{
 const [base,o]=await fixture(boats.vor65,'heading',{schedule:[[90,600,0]]});
 const old=await prior(base,o),result=await safeMicroTactics(base,o);
 assert.deepEqual(result.path,old.path);assert.equal(result.backTurnCleanup.tests,0);
 assert.equal(await safeMicroTactics(base,{...o,cancel:()=>true}),base);
});
test('all 15 production entrypoints use the independent strict cleanup',async()=>{
 const {readdir}=await import('node:fs/promises');
 const files=(await readdir(new URL('.',import.meta.url))).filter(x=>/^router-worker-.*71850.*\.js$/.test(x));
 assert.equal(files.length,15);
 for(const f of files){const s=await readFile(new URL(f,import.meta.url),'utf8');assert(s.includes('micro-tactics-71850.js')||s.includes('final-tactics-71850')||s.includes('whale-pure-twa-71850'),f);}
 const app=await readFile(new URL('./app-71850.js',import.meta.url),'utf8');
 for(const f of files)assert(app.includes(f),f);
});
}

import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadReference,referenceSpeed} from './reference-714.js';
import {reachHolds,challengeWhaleReach} from './whale-reach-71805.js';
await loadReference(fs.readFileSync(process.argv[2]));
const boat={name:'Xmas Whale',referenceOnly:true,sail:'auto',sails:['Xmas Star','Xmas Tree'],simulationSpeed:1};
let count=0,treeWins=0;
for(let w=0;w<=60;w+=.5)for(let a=0;a<=180;a++){
 const [auto,star,tree]=['auto',...boat.sails].map(s=>referenceSpeed(w,a,{...boat,sail:s}));
 assert.ok(Math.abs(auto-Math.max(star,tree))<1e-8);
 count++;if(tree>star+.01)treeWins++;
}
const departure=1800000000000, H=3600000, start={lat:22.1,lon:-109.9,time:departure,total:0};
const seed={path:[start,{lat:22.15,lon:-110.05,time:departure+30*60000,mode:'TWA',signed:34,hdg:289},{lat:-1.7,lon:-90.225,time:departure+90*H,finished:true}],partial:false};
const o={whaleNextGate:true,boat,steeringMode:'auto',targets:[{type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15}}],maxTime:departure+168*H,wind:(lat,lon,t)=>({tws:Math.max(3,10+(22.1-lat)*20),twd:323})};
assert.equal(reachHolds(seed,o).find(x=>x.family==='reach')?.s,110);
assert.ok(reachHolds(seed,o).some(x=>x.family==='tree'));
for(const opts of [{...o,boat:{...boat,name:'Class40'}},{...o,whaleNextGate:false},{...o,steeringMode:'heading'},{...o,cancel:()=>true},{...o,avoid:true,land:{segment:()=>true}}]){
 assert.deepEqual(reachHolds(seed,opts),[]);
 if(!opts.land)assert.equal(await challengeWhaleReach(seed,opts),seed);
}
assert.ok(!reachHolds(seed,{...o,boat:{...boat,sail:'Xmas Star'}}).some(x=>x.family==='tree'));
console.log('PASS '+count+' Auto=max(Star,Tree) samples; '+treeWins+' Tree faster; reach/tree holds; non-whale/heading/global scope; cancellation and land guard');

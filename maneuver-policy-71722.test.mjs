import assert from 'node:assert/strict';
import {maneuverAssessment,betterManeuver,staircaseStats,MANEUVER_POLICY} from './maneuver-policy-71722.js';
const M=60000,T=1797596610000;
function make(cmds){let t=T,lat=0,lon=0;const path=[{lat,lon,time:t,total:0}];for(const [h,m] of cmds){t+=m*M;lat+=Math.cos(h*Math.PI/180)*m*.002;lon+=Math.sin(h*Math.PI/180)*m*.002;path.push({lat,lon,time:t,hdg:h,actualHdg:h,twd:0,mode:'HDG',leg:0,finished:false});}path.at(-1).finished=true;return {path};}
const clean=make([[90,180]]),ordinary=make([[90,80],[110,90]]),isolated=make([[90,60],[170,20],[90,90]]),repeated=make([[90,60],[170,10],[90,10],[170,10],[90,80]]);
const dense=make([[90,60],...Array.from({length:12},(_,i)=>[i%2===0?170:90,5]),[90,1]]);
const separated=make([[90,90],[170,20],[90,150],[170,20],[90,90]]);
const longClean=make([[90,400]]);
assert.equal(staircaseStats(isolated.path).maxChain,2);
assert.equal(staircaseStats(isolated.path).repeat,0);
assert.ok(staircaseStats(repeated.path).repeat>0);
assert.equal(maneuverAssessment(ordinary,clean).minimumGainMs,15000);
const a=maneuverAssessment(isolated,clean);assert.equal(a.ok,true);assert.ok(a.minimumGainMs>=15000&&a.minimumGainMs<=30000);
const b=maneuverAssessment(repeated,clean);assert.equal(b.ok,true);assert.ok(b.minimumGainMs>a.minimumGainMs);
assert.equal(betterManeuver(repeated,clean).accept,true);
assert.equal(maneuverAssessment(separated,longClean).ok,true);assert.ok(maneuverAssessment(separated,longClean).extra>1);
assert.equal(maneuverAssessment(dense,clean).ok,false);
const tiny=make([[90,60],...Array.from({length:16},(_,i)=>[i%2===0?94:90,2]),[90,1]]);
assert.equal(maneuverAssessment(tiny,clean).ok,false);
assert.equal(maneuverAssessment(clean,clean).minimumGainMs,5000);
const marginal=make([[90,60],[170,20],[90,99.9]]);
assert.equal(betterManeuver(marginal,clean).accept,false);
const curved=make([[90,30],[120,30],[90,30],[120,30]]);for(const q of curved.path.slice(1)){q.mode='TWA';q.signed=45;}assert.equal(staircaseStats(curved.path).repeat,0);
// The tests above exercise policy/ranking only; actual paths are separately
// audited in the supplied diagnostic regression and worker tests.
console.log(JSON.stringify({result:'PASS',ordinaryMs:15000,isolatedMs:a.minimumGainMs,moderateMs:b.minimumGainMs,dense:'rejected',policy:MANEUVER_POLICY}));

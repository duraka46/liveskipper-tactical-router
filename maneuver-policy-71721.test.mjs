import assert from 'node:assert/strict';
import {maneuverAssessment,staircaseStats,ISOLATED_GAIN_MS} from './maneuver-policy-71721.js';
const M=60000,T=1797596610000;
function make(cmds){let t=T,lat=0,lon=0;const path=[{lat,lon,time:t,total:0}];for(const [h,m] of cmds){t+=m*M;lat+=Math.cos(h*Math.PI/180)*m*.002;lon+=Math.sin(h*Math.PI/180)*m*.002;path.push({lat,lon,time:t,hdg:h,actualHdg:h,twd:0,mode:'HDG',leg:0,finished:false});}path.at(-1).finished=true;return {path};}
const clean=make([[90,180]]),isolated=make([[90,60],[170,20],[90,90]]),repeated=make([[90,60],[170,10],[90,10],[170,10],[90,80]]);
assert.equal(staircaseStats(isolated.path).maxChain,2);
assert.equal(staircaseStats(isolated.path).repeat,0);
assert.ok(staircaseStats(repeated.path).repeat>0);
const a=maneuverAssessment(isolated,clean);assert.equal(a.ok,true);assert.equal(a.extra,1);assert.equal(a.minimumGainMs,ISOLATED_GAIN_MS);
assert.equal(maneuverAssessment(repeated,clean).ok,false);
assert.equal(maneuverAssessment(clean,clean).minimumGainMs,5000);
// Wind-induced changes with constant locked TWA do not count as maneuvers.
const curved=make([[90,30],[120,30],[90,30],[120,30]]);for(const q of curved.path.slice(1)){q.mode='TWA';q.signed=45;}assert.equal(staircaseStats(curved.path).repeat,0);
console.log('PASS: isolated profitable reversal allowed; repeated staircase rejected; locked TWA drift ignored');

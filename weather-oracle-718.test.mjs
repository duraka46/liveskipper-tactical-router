import assert from 'node:assert/strict';
import {weather,decodeUV,validateManifest,diff} from './core-7165.js';
const t0=Date.parse('2026-12-16T00:00:00Z');
const width=720,height=361,encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:width*height*2};
const m=validateManifest({grid:{width,height,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding,init_time:new Date(t0).toISOString(),steps:[0,3,6].map(hour=>({hour,valid_time:new Date(t0+hour*3600000).toISOString()}))});
let seed=3129391;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
const frames=Array.from({length:3},()=>decodeUV(Uint8Array.from({length:width*height*2},()=>90+Math.floor(rand()*77)),m.grid,encoding));
let maxUV=0,maxSpeed=0,maxDir=0;
// Independent separable interpolation with double precision; tolerances cover
// the production engine's intentional float32 temporal cell blending.
for(let i=0;i<12000;i++){
 const lat=i%7===0?90:i%7===1?-90:rand()*180-90;
 const lon=i%7===2?179.99999:i%7===3?-179.99999:rand()*1080-540;
 const t=t0+(i%7===4?0:i%7===5?21600000:rand()*21600000);
 const x=((lon+180)%360+360)%360*2,y=(90-lat)*2,xi=Math.floor(x),yi=Math.floor(y),a=x-xi,b=y-yi;
 const ti=(t-t0)/10800000,j=Math.min(1,Math.floor(ti)),f=ti-j;
 const ix=[xi,(xi+1)%width],iy=[yi,Math.min(height-1,yi+1)];
 const wt=[1-a,a],wy=[1-b,b],tf=[1-f,f];const z=[0,0];
 for(let k=0;k<2;k++)for(let r=0;r<2;r++)for(let c=0;c<2;c++)for(let q=0;q<2;q++)
 z[q]+=tf[k]*wy[r]*wt[c]*(frames[j+k][(iy[r]*width+ix[c])*2+q]-128)*.3;
 const w=weather(m,frames,lat,lon,t),eV=Math.max(Math.abs(w.u-z[0]),Math.abs(w.v-z[1])),mag=Math.hypot(...z),eS=Math.abs(w.tws-mag*3600/1852);
 maxUV=Math.max(maxUV,eV);maxSpeed=Math.max(maxSpeed,eS);assert.ok(eV<2e-6&&eS<5e-6);
 if(mag>.01){const eD=diff(w.twd,Math.atan2(-z[0],-z[1])*180/Math.PI);maxDir=Math.max(maxDir,eD);assert.ok(eD<.005);}
}
assert.equal(weather(m,frames,0,0,t0-1),null);
assert.equal(weather(m,frames,0,0,t0+21600001),null);
assert.equal(weather(m,[frames[0],null,frames[2]],0,0,t0+1000),null);
assert.equal(weather(m,[frames[0],null,frames[2]],0,0,t0+10800000),null);
assert.ok(weather(m,[frames[0],null,frames[2]],0,0,t0+21600000));
assert.throws(()=>decodeUV(new Uint8Array(2),m.grid,encoding));
const calm=new Uint8Array(width*height*2).fill(128);
assert.deepEqual(weather(m,[calm,calm,calm],0,0,t0),{u:0,v:0,tws:0,twd:0});
console.log(JSON.stringify({cases:12000,maxUVms:maxUV,maxSpeedKn:maxSpeed,maxDirectionDeg:maxDir,result:'PASS'}));

// Run locally with user-exported diagnostic files; never store the data in Git.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {weather as before,route,boats} from './core-7165.js';
import {weather as after} from './weather-7177.js';
import {loadReference} from './reference-714.js';
await loadReference(readFileSync(process.argv[2]));
let count=0,routes=0;for(const f of process.argv.slice(3)){
 const d=JSON.parse(readFileSync(f)),m=d.forecast,g=m.grid,{rows,cols,frames:crop}=d.crop,frames=crop.map(s=>{const b=Buffer.from(s,'base64'),r=new Uint8Array(g.width*g.height*2);let k=0;for(const y of rows)for(const x of cols){let i=(y*g.width+x)*2;r[i]=b[k++];r[i+1]=b[k++];}return r;});
 for(const p of d.result.path){const a=before(m,frames,p.lat,p.lon,p.time),b=after(m,frames,p.lat,p.lon,p.time);assert.deepEqual(a,b);count++;}
 // Deterministic short route recovered from positions and start time in the
 // real diagnostic, proving that entire isochrone search outputs stay equal.
 if(!d.result.partial){const p=d.result.path[0],q=d.result.path[Math.min(20,d.result.path.length-1)],boat={...Object.values(boats).find(b=>b.name===d.options.boat.name),sail:'auto'},options={start:{lat:p.lat,lon:p.lon},targets:[{lat:q.lat,lon:q.lon}],departure:p.time,step:5,quality:'fast',boat,steeringMode:'heading',maxTime:Math.min(p.time+6*3600000,Date.parse(m.steps.at(-1).valid_time)),smart:true,race:true};
  const a=await route({...options,wind:(lat,lon,t)=>before(m,frames,lat,lon,t)}),b=await route({...options,wind:(lat,lon,t)=>after(m,frames,lat,lon,t)});assert.deepEqual(a.path,b.path);assert.equal(a.partial,b.partial);routes++;
 }
}
console.log(JSON.stringify({archivedWeatherPoints:count,identicalRouteSearches:routes,result:'PASS'}));

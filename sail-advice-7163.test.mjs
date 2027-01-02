import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boats,speed} from './core-7161.js';
import {allSailPolars} from './sail-polars-70.js';
import {bestSailForPoint} from './sail-advice-7163.js';
import {loadReference} from './reference-714.js';

function verify(label) {
  const b = boats.naish, tables = allSailPolars.naish;
  for (const [tws,name,v] of [[10,'8.4m',8.5],[16,'7.1m',15],[20,'7.1m',14],[25,'5.8m',14]]) {
    assert.deepEqual(bestSailForPoint({tws,twa:90},b,tables), {name,v});
    const fixed = {...b,sail:'8.4m',polar:tables['8.4m'],speedFactor:.9,simulationSpeed:1.1};
    assert.deepEqual(bestSailForPoint({tws,twa:-90},fixed,tables), {name,v:v*.9});
  }
  assert.equal(bestSailForPoint({tws:0,twa:90},b,tables),null);
  assert.equal(bestSailForPoint({tws:16},b,tables),null);
  assert.equal(bestSailForPoint({tws:16,twa:90},b,null),null);
  let count=0;
  for (const [key,tables] of Object.entries(allSailPolars)) {
    assert.deepEqual(Object.keys(tables),boats[key].sails);
    for(const tws of [4,8,12,16,20,25,30,40,50]) for(const twa of [35,45,60,75,90,110,125,140,155,170,180]){
      const individual=Object.entries(tables).map(([name,polar])=>({name,v:speed(tws,twa,{...boats[key],polar,sail:name})})).filter(s=>Number.isFinite(s.v)&&s.v>0).sort((a,b)=>b.v-a.v);
      assert.deepEqual(bestSailForPoint({tws,twa},boats[key],tables),individual[0]??null);
      count++;
    }
  }
  console.log(label+': '+ count+' sail comparisons across '+Object.keys(allSailPolars).length+' classes passed');
}
verify('Local tables');
if(process.argv[2]) {
  await loadReference(readFileSync(process.argv[2]));
  const b=boats.naish,tables=allSailPolars.naish;
  const old=Object.entries(tables).map(([name,polar])=>({name,v:speed(16,90,{...b,polar})})).sort((a,b)=>b.v-a.v);
  assert.deepEqual(old.map(s=>s.v),[15,15,15]);
  assert.equal(old[0].name,'8.4m');
  verify('Reference WASM');
}

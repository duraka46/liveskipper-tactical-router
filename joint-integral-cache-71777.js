// Invocation-scoped, exact memoization of non-traced integrals. There is no
// quantization, no skipped candidate, and no reuse across forecasts, boats,
// destinations or independent searches. The traced final validation still
// calls the original integrator on every segment.
import {integrateCommand} from './core-71750.js';
const numberKey=x=>Object.is(x,-0)?'-0':String(x);
export function createIntegralCache(wind,boat,land,goals){
 const cache=new Map(),goalIds=new Map(goals.map((g,i)=>[g,i]));
 const stats={hits:0,misses:0,clears:0};
 function run(p,c,minutes,goal,trace=false){
   if(trace||!goalIds.has(goal)||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||!Number.isFinite(p.time)||!Number.isFinite(minutes)||!Number.isFinite(c.h)||(c.mode==='TWA'&&!Number.isFinite(c.signed)))
     return integrateCommand(p,c,minutes,wind,boat,land,goal,trace);
   // All and only the arguments read by integrateCommand (exact binary64
   // values have a unique round-tripping decimal representation; -0 explicit).
   const key=goalIds.get(goal)+'|'+numberKey(p.lat)+'|'+numberKey(p.lon)+'|'+numberKey(p.time)+'|'+c.mode+'|'+numberKey(c.h)+'|'+numberKey(c.signed)+'|'+numberKey(minutes);
   if(cache.has(key)){stats.hits++;return cache.get(key);}
   stats.misses++;
   const v=integrateCommand(p,c,minutes,wind,boat,land,goal,false);
   if(cache.size>=32768){cache.clear();stats.clears++;}
   cache.set(key,v);
   return v;
 }
 return {run,stats};
}

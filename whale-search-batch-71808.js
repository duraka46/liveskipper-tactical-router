import {searchLeg} from './whale-gate-71792.js';
// Execute all independent tasks, then consume results in original order.
// A failure to run in a worker is retried in full locally; a completed
// null result is a genuine no-route result, not a worker failure.
export async function searchBatch(tasks,o,config={}){
 if(!tasks.length)return [];
 let remote;
 if(config.solveWhaleSearches&&!o.cancel?.()){
  try{remote=await config.solveWhaleSearches(tasks,o,config.progress??(()=>{}));}
  catch{}
 }
 const answers=[];
 for(const [i,t] of tasks.entries()){
  if(o.cancel?.()){answers.push(null);continue;}
  if(remote&&remote[i]!==undefined){answers.push(remote[i]);continue;}
  try{answers.push(await searchLeg(t.start,t.goal,o,t.leg,t.profile,config.progress??(()=>{})));}
  catch{answers.push(null);}
 }
 return answers;
}

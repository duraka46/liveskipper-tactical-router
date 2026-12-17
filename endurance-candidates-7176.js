// Additional whole-degree HDG options near gate endpoints. A bounded beam
// retains distinct exit positions; the existing Race search remains primary.
// Each alternative is a fully physical current-forecast route with commands.
import {integrateCommand,gatePoint,gateFraction,sailingBearing,targetPosition,diff,R,norm,distance} from './core-7176.js';

const MIN=60000;
const pos=q=>({lat:q.lat,lon:q.lon});
const byTime=(a,b)=>a.path.at(-1).time-b.path.at(-1).time;
const sector=(q,g)=>Math.min(5,Math.max(0,Math.floor(gateFraction(q,g)*6)));
function distinctChoices(rows,goal,width){
 rows.sort(byTime);const selected=[],zones=new Set(),firsts=new Set();
 // Keep different strategic first courses, not just the fastest path into
 // the next gate zone. Otherwise downstream alternatives can collapse.
 for(const q of rows){const h=q.headings[0];if(firsts.has(h))continue;firsts.add(h);selected.push(q);if(selected.length===width)return selected;}
 if(goal.type==='gate')for(const q of rows){const z=sector(q.path.at(-1),goal);if(zones.has(z)||selected.includes(q))continue;zones.add(z);selected.push(q);if(selected.length===width)return selected;}
 const pairs=new Set(selected.map(q=>q.headings[0]+":"+(goal.type==='gate'?sector(q.path.at(-1),goal):0)));
 for(const q of rows){const k=q.headings[0]+":"+(goal.type==='gate'?sector(q.path.at(-1),goal):0);if(pairs.has(k)||selected.includes(q))continue;pairs.add(k);selected.push(q);if(selected.length>=width)return selected;}
 for(const q of rows){if(selected.includes(q))continue;selected.push(q);if(selected.length>=width)break;}return selected;
}
export async function generateEnduranceDirect(opts,{width=48,limit=9,maxEvaluations=3000,onProgress=()=>{}}={}){
 if(!opts.targets?.length||opts.targets.length>12||!Number.isFinite(opts.maxTime)||opts.maxTime<=opts.departure||typeof opts.wind!=='function')return [];
 // Reserve search evaluations for every remaining mandatory mark before expanding
 // the beam. A gate can produce at most 9 * 3 distinct headings; a point one.
 // Existing width is unchanged whenever the full budget can accommodate it.
 const costs=opts.targets.map(g=>g.type==='gate'?27:1);
 if(!Number.isInteger(maxEvaluations)||maxEvaluations<costs.reduce((a,b)=>a+b,0))return [];
 const remainingCost=costs.slice(1).reduce((a,b)=>a+b,0);
 const budgetWidth=remainingCost?Math.max(1,Math.floor((maxEvaluations-costs[0])/remainingCost)):width;
 width=Math.min(width,budgetWidth);
 let states=[{path:[{...pos(opts.start),time:opts.departure,total:0}],headings:[]}],evaluations=0;
 for(let leg=0;leg<opts.targets.length;leg++){
  const g=opts.targets[leg],out=[];
  for(const s of states){
   const p=s.path.at(-1),heads=new Set(),add=h=>heads.add(norm(h));
   if(g.type==='gate'){
    for(let i=0;i<=8;i++){const h=sailingBearing(p,gatePoint(g,i/8));for(const delta of [-1,0,1])add(Math.round(h)+delta);}
   }else add(sailingBearing(p,g));
   for(const h of heads){
    if(opts.cancel?.()||evaluations>=maxEvaluations)return [];
    const mins=(opts.maxTime-p.time)/MIN;
    if(mins<=0)continue;
    evaluations++;
    let z=integrateCommand(p,{mode:'HDG',h},mins,opts.wind,opts.boat,opts.land,g,true,null,true);
    if(z?.finish&&z.samples?.length){
     const rows=z.samples.map((v,k)=>{const prev=k?z.samples[k-1]:p,finished=k===z.samples.length-1;return {...v,mode:'HDG',hdg:h,actualHdg:h,total:p.total+v.nm,vmg:v.bsp*Math.cos(diff(h,sailingBearing(prev,targetPosition(prev,g)))*R),leg,finished,gateCrossed:finished&&g.type==='gate',buoy:finished&&!!g.buoy,commands:leg+1,lastTurn:p.time};});
     out.push({path:[...s.path,...rows],headings:[...s.headings,h]});
    }
    if(evaluations%16===0){onProgress({leg,evaluations});await new Promise(r=>setTimeout(r,0));}
   }
  }
  if(!out.length)return [];
  states=distinctChoices(out,g,leg===opts.targets.length-1?limit:width);
 }
 // Final geometry and timestamps are authenticated by the unchanged replay
 // before being considered by the robustness score.
 return states.sort(byTime).map((s,i)=>({id:'direct-'+i,result:{path:s.path,partial:false,completedLegs:opts.targets.length,remaining:0,horizon:opts.maxTime,refine:false,variant:0,iso:[],enduranceDirect:true},headings:s.headings,evaluations}));
}

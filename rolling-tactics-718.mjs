// Offline experiment: first actionable window + reachable suffix from the
// actual end of that window. Never replaces or edits the production route.
// A new forecast may allow a different suffix; an entire old route is not
// assumed to be irrevocably committed. No access to holdout forecasts in rank.
import {integrateCommand,distance,gateCrossing,norm,lonNorm,diff} from './core-7165.js';
import {makeRouteReference} from './route-compare-7168.js';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
const H=3600000,MIN=60000;
const pos=p=>({lat:p.lat,lon:p.lon});
const invalid=reason=>({ok:false,reason});
// Restrict trial to the first leg, before any possible gate. Other cases
// use the stable algorithm; never pretend a gate was crossed.
export function sailFirstWindow(result,opts,wind,windowHours=6){
 if(!makeRouteReference(result,opts.targets)||!Number.isFinite(windowHours)||windowHours<=0||windowHours>12)return invalid('Invalid complete plan or window');
 const path=result.path,mark=opts.targets[0],end=opts.departure+windowHours*H;
 if(end>=path.find(p=>p.finished).time||end>opts.maxTime)return invalid('Window reaches a mandatory mark');
 let p={...pos(opts.start),time:opts.departure},commands=0,previous=null;
 for(let i=1;i<path.length&&p.time<end-1e-3;i++){
  if(opts.cancel?.())return invalid('Cancelled');
  const q=path[i],until=Math.min(end,q.time);
  if(until<=p.time+1e-3)continue;
  if(q.leg!==0)return invalid('Unexpected leg');
  const cmd=q.mode==='TWA'?{mode:'TWA',h:Number.isFinite(p.course)?p.course:q.actualHdg??q.hdg,signed:q.signed}:{mode:'HDG',h:q.hdg};
  if(!Number.isFinite(cmd.h)||(cmd.mode==='TWA'&&!Number.isFinite(cmd.signed)))return invalid('No executable command');
  const key=cmd.mode+':'+(cmd.mode==='TWA'?cmd.signed:Math.round(norm(cmd.h)*1e6)/1e6);
  if(key!==previous){commands++;previous=key}
  const z=integrateCommand(p,cmd,(until-p.time)/MIN,wind,opts.boat,opts.land,mark,true);
  if(!z||z.finish||!Number.isFinite(z.lat)||!Number.isFinite(z.lon)||Math.abs(z.time-until)>1)return invalid('Prefix blocked, outside weather or crossed gate');
  // integrateCommand checks every actual segment against land and actual gate.
  p={lat:z.lat,lon:z.lon,time:z.time,course:z.course};
 }
 if(Math.abs(p.time-end)>1)return invalid('Prefix incomplete');
 return {ok:true,end:p,commands};
}
// A bounded direct continuation is a feasible upper bound, not an optimal
// reroute. Candidate must finish by the same horizon with required marks.
export async function estimateRecourse(result,opts,scenario,windowHours=6,solve=generateEnduranceDirect){
 const wind=scenario.wind,prefix=sailFirstWindow(result,{...opts,maxTime:Math.min(opts.maxTime,scenario.maxTime??Infinity)},wind,windowHours);
 if(!prefix.ok)return prefix;
 const next={...opts,start:pos(prefix.end),departure:prefix.end.time,wind,maxTime:Math.min(opts.maxTime,scenario.maxTime??Infinity)};
 const candidates=await solve(next,{width:12,limit:2,maxEvaluations:1200});
 const chosen=candidates.filter(c=>makeRouteReference(c.result,next.targets)).sort((a,b)=>a.result.path.at(-1).time-b.result.path.at(-1).time)[0];
 if(!chosen)return invalid('No confirmed continuation');
 const end=chosen.result.path.at(-1);
 if(end.time>next.maxTime||end.time<=next.departure)return invalid('Outside horizon');
 return {ok:true,eta:end.time,nextEta:chosen.result.path.find(p=>p.finished).time,commands:prefix.commands,point:prefix.end};
}
// Select among pre-existing, fully verified current-forecast candidates.
// Rank on training scenarios only. Require a feasible recourse baseline and
// candidate, a 5-minute material gain in worst-case recourse, no worse
// immediate command count, and at most 10 minutes regression in the current
// full-plan ETA. These are experimental engineering thresholds.
export async function rankRolling(candidates,baselineId,opts,scenarios,{windowHours=6,solve=generateEnduranceDirect}={}){
 if(scenarios.length<2||new Set(scenarios.map(s=>s.id)).size!==scenarios.length||!candidates.some(c=>c.id===baselineId)||candidates.length>8||new Set(candidates.map(c=>c.id)).size!==candidates.length)return invalid('Insufficient independent candidate/scenario IDs');
 const rows=[],excluded=[];
 for(const c of candidates){
  if(opts.cancel?.())return invalid('Cancelled');
  const times=[];
  for(const s of scenarios){const r=await estimateRecourse(c.result,opts,s,windowHours,solve);if(!r.ok){excluded.push({id:c.id,scenario:s.id,reason:r.reason});break}times.push({...r,id:s.id})}
  if(times.length===scenarios.length)rows.push({id:c.id,eta:c.result.path.at(-1).time,times});
 }
 const base=rows.find(r=>r.id===baselineId);
 if(!base||rows.length<2)return {...invalid('Baseline or alternatives cannot be rerouted'),rows,excluded,selectedId:baselineId};
 const best=scenarios.map((_,j)=>Math.min(...rows.map(r=>r.times[j].eta)));
 for(const r of rows){
  r.score=Math.max(...r.times.map((s,j)=>s.eta-best[j]));
  r.maxCommands=Math.max(...r.times.map(s=>s.commands));
 }
 const eligible=rows.filter(r=>r.id===baselineId||r.score<=base.score-5*MIN&&r.eta<=base.eta+10*MIN&&r.maxCommands<=base.maxCommands&&r.times.every((s,j)=>s.nextEta<=base.times[j].nextEta+15*MIN));
 eligible.sort((a,b)=>a.score-b.score||a.eta-b.eta||a.id.localeCompare(b.id));
 return {ok:true,selectedId:eligible[0].id,rows,excluded,baselineId,windowHours};
}

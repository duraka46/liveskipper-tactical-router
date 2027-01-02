// Explicit user navigation policy for the Galapagos gate of La Route des
// Baleines, not a claim that the game itself enforces this direction.
// Preserve all other course definitions and all non-whale classes.
import {distance,targetPosition,gatePoint,routeRisk} from './core-71750.js';
import {sideNM,directedTargets} from './gate-direction-71740.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {repairExecutablePlan} from './commands-71750-rank71804.js';
import {searchLeg} from './whale-gate-71813-search.js';
import {polishWhaleGate} from './whale-turn-polish-71813.js';
const H=3600000, end=r=>r?.path?.at(-1), complete=r=>!!end(r)?.finished&&!r.partial;
const west={lat:-1.85,lon:-90.45},east={lat:-1.65,lon:-90.15};
const near=(p,q)=>p&&Math.abs(p.lat-q.lat)<.004&&Math.abs(p.lon-q.lon)<.004;
export function galapagosSide(g){
 if(g?.type!=='gate')return 0;
 return near(g.a,west)&&near(g.b,east)?1:near(g.a,east)&&near(g.b,west)?-1:0;
}
export function whaleCourseTargets(targets,boat){
 const a=directedTargets(targets);
 if(boat?.name!=='Xmas Whale'||boat.referenceOnly!==true)return a;
 return a.map(g=>galapagosSide(g)?{...g,approachSide:galapagosSide(g)}:g);
}
export const northGate=o=>o?.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.targets?.length===1&&!!galapagosSide(o.targets[0]);
export const northMargin=g=>Math.min(.2,distance(g.a,g.b)*.08);
export function northQuality(r,g){
 if(!complete(r))return {valid:false,normal:false,marginNM:0};
 const side=galapagosSide(g);if(!side)return {valid:false,normal:false,marginNM:0};
 const p=r.path;let i=p.length-2;while(i>0&&Math.abs(sideNM(g,p[i]))<1e-7)i--;
 const marginNM=Math.min(distance(end(r),g.a),distance(end(r),g.b));
 const valid=sideNM(g,p[i])*side>1e-7&&marginNM>=northMargin(g)-1e-7;
 // Search/score side only near the finite gate, not the distant extension
 // of its infinite line. No fake geographic obstacle elsewhere in ocean.
 let minSide=Infinity;
 for(let j=p.length-2;j>=0;j--){
  const x=p[j];if(distance(x,targetPosition(x,g))>60)break;
  minSide=Math.min(minSide,sideNM(g,x)*side);
 }
 return {valid,normal:valid&&minSide>=-.001,marginNM,minSideNM:Number.isFinite(minSide)?minSide:null};
}
export function northPreferred(a,b,g){
 const x=northQuality(a,g),y=northQuality(b,g);
 return x.valid&&(!y.valid||(x.normal!==y.normal?x.normal:end(a).time<end(b).time-1));
}
function pack(path,o){return {path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};}
export async function selectNorthGate(base,o,{progress=()=>{},search=searchLeg,alternatives=[]}={}){
 if(!northGate(o)||o.cancel?.())return {route:base,candidates:[],report:null};
 const g={...o.targets[0],approachSide:galapagosSide(o.targets[0])};o={...o,targets:[g]};
 if(!complete(base))return {route:base,candidates:[],report:null};
 const started=Date.now(),report={status:'retained',baselineEta:end(base).time,baseline:northQuality(base,g),minMarginNM:northMargin(g),trials:[]},candidates=[];
 let best=null;
 async function record(r,id){
  if(!complete(r)||o.cancel?.())return false;
  const q=northQuality(r,g),a=await verifyFinal(r,o);
  report.trials.push({id,eta:end(r).time,checked:a.checked,safe:q.valid,...q,reason:a.reason});
  if(!a.checked||!q.valid)return false;
  const v={...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};
  candidates.push(v);if(!best||northPreferred(v,best,g))best=v;return true;
 }
 await record(base,'incumbent');
 for(const [i,r] of alternatives.filter(complete).sort((a,b)=>end(a).time-end(b).time).slice(0,8).entries())await record(r,'alternative-'+i);
 // An already clean audited fast route needs no extra work.
 if(best&&northQuality(best,g).normal&&end(best).time<=end(base).time+1)return {route:best,candidates,report:null};
 // Re-open before the final approach. The unrestricted route is only a
 // spatial/time prefix; it may never be returned as a valid gate solution.
 // The actual gate remains directed in all replay and candidate audits.
 const source=base,goalEta=end(source).time,width=distance(g.a,g.b),f=Math.min(.09,Math.max(.015,northMargin(g)/width));
 const sub={...g,a:gatePoint(g,f),b:gatePoint(g,1-f)};
 const tried=new Set();
 for(const h of [18,24,36,48]){
  if(o.cancel?.())return {route:base,candidates:[],report:null};
  const k=source.path.findIndex(p=>p.time>=goalEta-h*H);if(k<0||tried.has(k)||k>=source.path.length-1)continue;tried.add(k);
  progress({phase:'whale-approach-direct',window:h});
  const profile={id:'galapagos-north-'+h,step:h>=36?20:12,bin:h>=36?.12:.07,keep:4,vmg:true,vmgWeight:.04,rotated:true,extra:true,cap:220,approachCorridor:60};
  try{
   const z=await search(source.path[k],sub,{...o,maxTime:Math.min(o.maxTime,goalEta+4*H)},0,profile,progress);
   if(!z?.reached)continue;
   let r=pack(source.path.slice(0,k+1).concat(z.path.slice(1)),o);
   if(!(await verifyFinal(r,o)).checked)r=await repairExecutablePlan(r,{...o,etaFirst:true});
   const checked=await record(r,'north-'+h+'h');
   if(checked){
    progress({phase:'whale-approach-refine',branch:'north-'+h,pass:1});
    const p=await polishWhaleGate(r,o,{progress,minimumMarginNM:northMargin(g)});
    await record(p,'north-'+h+'h-polished');
   }
   if(best&&northQuality(best,g).normal)break;
  }catch(e){report.trials.push({id:'north-'+h+'h',checked:false,reason:String(e?.message??e)});}
 }
 if(!best&&!o.cancel?.())throw Error('Galápagos: nije pronađen potvrđen prolaz sa sjevera prema jugu uz siguran razmak od bova.');
 if(o.cancel?.())return {route:base,candidates:[],report:null};
 report.selectedEta=end(best).time;report.selected=northQuality(best,g);report.status=best.path===base.path?'retained':'adopted';report.elapsedMs=Date.now()-started;
 return {route:best,candidates,report};
}

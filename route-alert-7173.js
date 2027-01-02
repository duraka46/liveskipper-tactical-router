import {searchStrategicRoutes,fastestStrategic} from './strategic-search-7173.js';
import {distance,positionAt,route,routeAcrossGates} from './core-7165.js';
import {stabilizeRoute} from './stability-716.js';
import {choosePrecisionBaseline,refineSteering} from './precision-716.js';
import {refineTwaHolds} from './twa-holds-716.js';
import {refineTacticalETA} from './tactical-refine-7164.js';
import {makeRouteReference,replayPreviousRoute} from './route-compare-7168.js';

export const CHECK_INTERVAL=15*60*1000;
export const MIN_GAIN=60*1000;
const valid=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
function near(a,b){return valid(a)&&valid(b)&&distance(a,b)<.00002}
function sameMark(a,b){
 if(!a||!b)return false;
 if(a.type==='gate'||b.type==='gate')return a.type==='gate'&&b.type==='gate'&&((near(a.a,b.a)&&near(a.b,b.b))||(near(a.a,b.b)&&near(a.b,b.a)));
 return !!a.buoy===!!b.buoy&&near(a,b);
}
// The current boat position is an ESTIMATE, never a new live fix. The
// previous route's time labels are used only to estimate where to begin,
// not to compute the arrival time of the old route.
export function estimatedContinuation(ref,now,currentTargets){
 if(!ref?.path?.length||!ref?.marks?.length||!Number.isFinite(now)||!currentTargets?.length)return null;
 const offset=ref.marks.length-currentTargets.length;
 if(offset<0||currentTargets.some((g,i)=>!sameMark(g,ref.marks[i+offset])))return null;
 const first=ref.path[0],last=ref.path.at(-1),departure=Math.max(now,first.time);
 if(departure>=last.time)return null;
 const passed=ref.path.reduce((n,p)=>n+(p.finished&&p.time<=departure?1:0),0);
 if(passed<offset||passed>=ref.marks.length)return null;
 const p=positionAt(ref.path,departure);
 if(!valid(p))return null;
 return {start:{lat:p.lat,lon:p.lon},departure,targets:ref.marks.slice(passed),passed,estimated:now>first.time};
}
export function shouldCheck(lastCheck,now,forecast,planId){
 return !lastCheck||lastCheck.forecast!==forecast||lastCheck.planId!==planId||now-lastCheck.time>=CHECK_INTERVAL;
}
export function shouldAlert(delta,last,forecast,planId,now){
 if(!Number.isFinite(delta)||delta<MIN_GAIN)return false;
 if(!last||last.forecast!==forecast||last.planId!==planId)return true;
 // Don't repeat the same recommendation every quarter hour. Notify again
 // only when the estimated saving grows materially.
 return now-last.time>=CHECK_INTERVAL&&delta>=last.delta+2*MIN_GAIN;
}

// Same physical calculation path and selection as the foreground router.
// Executed in a separate worker; no writes to the displayed route.
export async function evaluateOpportunity(reference,opts,config){
 const previous=await replayPreviousRoute(reference,opts);
 if(!previous.ok)return {ok:false,reason:previous.reason};
 const variants=[{variant:0,quality:config.quality,smart:true,race:config.race,global:opts.targets.slice(0,-1).some(g=>g.type==='gate')},{variant:0,quality:config.quality,smart:false,race:false,global:false}];
 let results=[];
 for(const variant of variants){
   if(opts.cancel?.())return {ok:false};
   try{
     const raw=await (variant.global?routeAcrossGates:route)({...opts,...variant});
     let result=raw;
     if(opts.steeringMode==='twa'){const {searchAlternatives=[],...primary}=raw;result={...primary,optimizationCandidates:searchAlternatives}}
     else{result=await stabilizeRoute(raw,opts);if(result!==raw)result={...result,rawRoute:raw}}
     const {rawRoute,optimizationCandidates=[],...optimized}=result;
     for(const item of [optimized,rawRoute,...optimizationCandidates].filter(Boolean)){
       const {searchAlternatives:discardSearch,optimizationCandidates:discardOptimization,...candidate}=item;
       results.push({...candidate,smart:!!variant.smart,race:!!variant.race,preview:!!variant.preview,searchQuality:variant.quality});
     }
   }catch(e){if(opts.cancel?.())return {ok:false}}
 }
 if(!results.length||opts.cancel?.())return {ok:false,reason:'Nije pronađena nova putanja.'};
 let best=choosePrecisionBaseline(results);
 try{const improved=await (opts.steeringMode==='twa'?refineTwaHolds:refineSteering)(best,opts);if(improved?.path?.length)best=improved}catch{}
 if(opts.tacticalOptimizer&&!best.partial&&!opts.cancel?.()){
   const alternatives=results.filter(r=>!r.partial&&r.path?.length&&r.path.at(-1).time<best.path.at(-1).time-1000).sort((a,b)=>a.path.at(-1).time-b.path.at(-1).time).slice(0,4).map(({iso,...r})=>r);
   try{const improved=await refineTacticalETA(best,opts,alternatives);if(improved?.path?.length&&!improved.partial&&improved.path.at(-1).time<=best.path.at(-1).time)best=improved}catch{}
 }
 if(!opts.cancel?.()&&!best.partial){try{best=fastestStrategic(best,await searchStrategicRoutes(best,opts));}catch{}}
 if(opts.cancel?.()||!makeRouteReference(best,opts.targets)||distance(best.path[0],opts.start)>.00001||Math.abs(best.path[0].time-opts.departure)>1||best.path.at(-1).time>opts.maxTime+1)return {ok:false,reason:'Nova ruta nije potvrđena do cilja.'};
 return {ok:true,deltaMs:previous.eta-best.path.at(-1).time,oldEta:previous.eta,newEta:best.path.at(-1).time};
}

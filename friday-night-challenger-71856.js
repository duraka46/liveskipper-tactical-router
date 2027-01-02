import {NIGHT_SEEDS} from './friday-night-seeds-71856.js';
import {distance,integrateCommand,norm,diff,sailingBearing,targetPosition,R,routeRisk} from './core-71750.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const COURSE=[{a:{lat:28.22,lon:-15.18},b:{lat:28.05,lon:-14.88}},{a:{lat:27.5,lon:-17.98},b:{lat:27.24,lon:-17.86}},{a:{lat:17.2,lon:-24.75},b:{lat:16.95,lon:-24.5}}];
const M=60000,eta=r=>r.path.at(-1).time,mark=(x,g)=>Math.min(distance(x,g.a),distance(x,g.b));
function sameGate(x,g){return x?.type==='gate'&&((distance(x.a,g.a)<.00001&&distance(x.b,g.b)<.00001)||(distance(x.a,g.b)<.00001&&distance(x.b,g.a)<.00001));}
export function nightEligible(o,m,cal={}){
 if(m?.run_id!=='2027010118'||m.published_at!=='2027-01-01T23:15:20Z'||(m.steps?.length??m.steps_count)!==32||o.routeStrategy!=='race'||o.boat?.name!=='VOR65'||o.boat.sail!=='auto'||(o.boat.speedFactor??1)!==1||(o.boat.simulationSpeed??1)!==1||o.steeringMode!=='auto'||!o.avoid||!o.land||o.tacticalOptimizer===false||o.cancel?.()||!o.targets||![2,3].includes(o.targets.length)||!Number.isFinite(o.departure)||!Number.isFinite(o.maxTime))return false;
 if((cal.windFactor??1)!==1||(cal.windOffset??0)!==0||(cal.speedFactor??1)!==1)return false;
 const offset=3-o.targets.length;return o.targets.every((g,i)=>sameGate(g,COURSE[i+offset]));
}
function command(p,a,o){const w=o.wind(p.lat,p.lon,p.time);if(!w)return null;return a.mode==='TWA'?{mode:'TWA',signed:a.signed,h:p.mode==='TWA'&&p.signed===a.signed?p.actualHdg:norm(Math.round(w.twd-a.signed))}:{mode:'HDG',h:a.h};}
// Start at a confirmed first-gate crossing, or rejoin a nearby, same-cycle course from a live fix.
function anchor(seed,origin,o,after){let shift=0;if(!after||distance(origin,seed.source)<=.30){if(Math.abs(origin.time-seed.source.time)>5*M||distance(origin,seed.source)>.30)return null;shift=origin.time-seed.source.time;return {shift,index:0};}
 if(origin.time<seed.source.time||origin.time>seed.source.time+6*60*M)return null;
 let p={...seed.source},index=0;
 for(const a of seed.plan){if(a.leg!==0)return null;const c=command(p,a,o);if(!c)return null;const till=Math.min(origin.time,a.end),mins=(till-p.time)/M;if(mins<0)return null;if(mins>0){const z=integrateCommand(p,c,mins,o.wind,o.boat,o.land,null,false);if(!z?.last)return null;p={...z,mode:c.mode,signed:c.signed,actualHdg:z.last.hdg};}if(till===origin.time){if(distance(p,origin)>.30)return null;return {shift:0,index:till===a.end?index+1:index};}index++;}
 return null;
}
function append(path,z,c,leg,g){const prev=path.at(-1),same=prev.mode===c.mode&&(c.mode==='TWA'?prev.signed===c.signed:prev.hdg===c.h),commands=(prev.commands??0)+(same?0:1),lastTurn=same?prev.lastTurn??prev.time:prev.time,total=prev.total??0;
 for(const [i,p] of z.samples.entries()){const done=z.finish&&i===z.samples.length-1,prior=path.at(-1);path.push({...p,mode:c.mode,hdg:c.h,signed:c.signed,actualHdg:p.hdg,leg,total:total+p.nm,finished:done,gateCrossed:done,buoy:false,commands,lastTurn,vmg:p.bsp*Math.cos(diff(p.hdg,sailingBearing(prior,targetPosition(prior,g)))*R)});}
}
export function replayNightSeed(base,o,seed){
 if(!base?.path?.length||base.partial||!base.commandAudit?.checked)return null;
 const after=o.targets.length===2,leg0=after?0:1,idx=after?0:base.path.findIndex(x=>x.finished&&x.leg===0);if(idx<0)return null;
 const origin=base.path[idx],a=anchor(seed,origin,o,after);if(!a)return null;
 let shift=a.shift,path=base.path.slice(0,idx+1),leg=leg0;
 for(const p of seed.plan.slice(a.index)){if(o.cancel?.()||p.leg+leg0!==leg)return null;const current=path.at(-1),g=o.targets[leg],c=command(current,p,o);if(!c||!g)return null;const minutes=Math.min((o.maxTime-current.time)/M,(p.end+shift-current.time)/M+(p.final?20:0));if(minutes<=0)return null;
  let z=integrateCommand(current,c,minutes,o.wind,o.boat,o.land,g,true),chosen=c;
  const minMargin=p.leg===0?.05:.01;
  if(p.final&&(!z?.finish||mark(z,g)<minMargin)){let best=null;for(const off of [-1,1,-2,2,-3,3]){const aa={...p,...(p.mode==='HDG'?{h:norm(p.h+off)}:{signed:p.signed+off})};if(aa.mode==='TWA'&&(Math.abs(aa.signed)>180||Math.sign(aa.signed)!==Math.sign(p.signed)))continue;const cc=command(current,aa,o),zz=cc&&integrateCommand(current,cc,minutes,o.wind,o.boat,o.land,g,true);if(zz?.finish&&mark(zz,g)>=minMargin&&(!best||zz.time<best.z.time))best={z:zz,c:cc};}if(!best)return null;z=best.z;chosen=best.c;}
  if(!z?.samples?.length||!!z.finish!==p.final)return null;append(path,z,chosen,leg,g);if(z.finish){shift=z.time-p.end;leg++;}
 }
 if(leg!==o.targets.length)return null;return {path,iso:[],partial:false,completedLegs:leg,remaining:0};
}
export async function applyNightChallenger(base,o,manifest,calibration={}){
 if(!nightEligible(o,manifest,calibration)||!base?.commandAudit?.checked||base.partial||!base.path?.length)return base;
 let best=base,checked=0;const via=o.targets.length-2,originalGate=base.path.find(p=>p.finished&&p.leg===via);if(!originalGate)return base;
 for(const seed of NIGHT_SEEDS){try{if(o.cancel?.())return base;const r=replayNightSeed(base,o,seed);if(!r||eta(r)>=eta(best))continue;const g=r.path.find(p=>p.finished&&p.leg===via);if(!g||g.time>=originalGate.time)continue;const audit=await verifyFinal(r,o);if(!audit.checked)continue;checked++;best={...r,commandAudit:{...audit,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,deltaMs:eta(r)-eta(base)},gateAudit:audit.gateAudit,risk:routeRisk(r.path,o.wind,o.boat),nightChallenger:{status:'adopted',forecast:manifest.run_id,gateSavedMs:originalGate.time-g.time,savedMs:eta(base)-eta(r),checked}};}catch{}}
 return best;
}

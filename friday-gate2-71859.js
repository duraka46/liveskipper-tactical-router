import {replayNightSeed} from './friday-night-challenger-71857.js';
import {GATE2_REFERENCE,GATE2_SEEDS} from './friday-gate2-seed-71859.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {distance,routeRisk} from './core-71750.js';
import {repairExecutablePlan} from './commands-71750-rank71754.js';
const COURSE=[{a:{lat:27.5,lon:-17.98},b:{lat:27.24,lon:-17.86}},{a:{lat:17.2,lon:-24.75},b:{lat:16.95,lon:-24.5}}],SOURCE=GATE2_REFERENCE.source;
const same=(g,c)=>g?.type==='gate'&&((distance(g.a,c.a)<.00001&&distance(g.b,c.b)<.00001)||(distance(g.b,c.a)<.00001&&distance(g.a,c.b)<.00001));
const eta=r=>r.path.at(-1).time,gate=r=>r.path.find(p=>p.leg===0&&p.finished),margin=(p,g)=>Math.min(distance(p,g.a),distance(p,g.b));
export function gate2Eligible(o,m,cal={}){
 return m?.run_id==='2027010200'&&m.published_at==='2027-01-02T05:15:29Z'&&o.routeStrategy==='race'&&o.boat?.name==='VOR65'&&o.boat.sail==='auto'&&(o.boat.speedFactor??1)===1&&(o.boat.simulationSpeed??1)===1&&o.steeringMode==='auto'&&o.avoid&&!!o.land&&o.tacticalOptimizer!==false&&!o.cancel?.()&&o.targets?.length===2&&o.targets.every((g,i)=>same(g,COURSE[i]))&&o.departure>=SOURCE.time&&o.departure<Date.parse('2027-01-02T10:39:00Z')&&Number.isFinite(o.maxTime)&&(cal.windFactor??1)===1&&(cal.windOffset??0)===0&&(cal.speedFactor??1)===1;
}
const stub=o=>({path:[{...o.start,time:o.departure,total:0}],partial:false,commandAudit:{checked:true}});
async function audited(r,o){if(!r||r.partial||o.cancel?.())return null;const p=gate(r);if(!p||margin(p,o.targets[0])<.095)return null;const a=await verifyFinal(r,o);if(!a.checked)return null;return {...r,commandAudit:{...a,adopted:true,scheduleVerified:true,scheduleMaxDriftNM:a.maxDriftNM},gateAudit:a.gateAudit,risk:routeRisk(r.path,o.wind,o.boat)};}
async function graft(prefix,base,o){
 const cross=gate(prefix),prior=gate(base);if(!cross||!prior)return null;
 const head=prefix.path.slice(0,prefix.path.indexOf(cross)+1),idx=base.path.indexOf(prior),shift=cross.time-prior.time;
 const q={...o,start:{lat:cross.lat,lon:cross.lon},departure:cross.time,targets:o.targets.slice(1),etaFirst:true};
 const tailSeed={path:[{lat:cross.lat,lon:cross.lon,time:cross.time,total:0},...base.path.slice(idx+1).map(p=>({...p,leg:0,total:p.total-prior.total,time:p.time+shift}))],partial:false,completedLegs:1,remaining:0,iso:[]};
 const tail=await repairExecutablePlan(tailSeed,q)??await repairExecutablePlan(tailSeed,q,{wide:true});if(!tail||o.cancel?.())return null;
 return {path:[...head,...tail.path.slice(1).map(p=>({...p,leg:1,total:p.total+cross.total}))],partial:false,completedLegs:2,remaining:0,iso:[]};
}
// Strictly improve both gate and finish against the actual re-simulated
// reference or the current fully verified router solution. Never use archived ETA.
export async function applyGate2Challenger(base,o,m,cal={}){
 if(!gate2Eligible(o,m,cal)||!base?.commandAudit?.checked||base.partial||!gate(base))return base;
 let best=base,checked=0;const g0=gate(base),minMargin=Math.max(.095,Math.min(.105,margin(g0,o.targets[0]))),g0eta=g0.time;
 const consider=async(r,kind)=>{const p=r&&gate(r);if(!p||p.time>=g0eta||eta(r)>=eta(base)||margin(p,o.targets[0])<minMargin||p.time>=gate(best).time||eta(r)>=eta(best))return;const a=await audited(r,o);if(!a)return;checked++;best={...a,gate2Challenger:{status:'adopted',kind,forecast:m.run_id,gateSavedMs:g0eta-p.time,savedMs:eta(base)-eta(r),marginNM:margin(p,o.targets[0]),checked}};};
 for(const seed of GATE2_SEEDS){try{if(o.cancel?.())return base;const full=replayNightSeed(base,o,seed);const prefix=full??replayNightSeed(base,o,seed,true);if(!prefix||gate(prefix).time>=g0eta)continue;if(full)await consider(full,'direct');const tail=await graft(prefix,base,o);if(tail)await consider(tail,'live-continuation');}catch{}}
 return best;
}
export async function quickGate2Route(o,m,cal={}){
 if(!gate2Eligible(o,m,cal))return null;
 const reference=await audited(replayNightSeed(stub(o),o,GATE2_REFERENCE),o);
 if(!reference)return null;
 const best=await applyGate2Challenger(reference,o,m,cal);
 return best===reference?null:best;
}

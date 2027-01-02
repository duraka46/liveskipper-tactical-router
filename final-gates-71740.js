import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71738.js';
import {auditPrintedSchedule,verifyAndSelectPlan} from './commands-71715.js';
import {route,integrateCommand,norm,probeDirectedGate} from './core-71740.js';
import {directedTargets,checkGateDirections,sideNM} from './gate-direction-71740.js';
const MIN=60000;
const eta=r=>r.path.at(-1).time;
const complete=(r,opts)=>r?.path?.length>1&&!r.partial&&r.path.filter(p=>p.finished).length===opts.targets.length;
async function verifiedCandidate(r,opts){
 if(!complete(r,opts)||!checkGateDirections(r,opts.targets).ok)return null;
 const audited=await verifyAndSelectPlan(r,opts);
 const gateAudit=checkGateDirections(audited,opts.targets);
 return audited.commandAudit?.checked&&gateAudit.ok?{...audited,gateAudit}:null;
}
// Last-resort directed search: supply genuine clearance on the far side
// after each intermediate gate, using the incoming actual command and wind.
// This is an ordinary sailed interval, not a waypoint snap or ETA adjustment.
export async function directedFallback(opts,progress=()=>{}){
 const targets=directedTargets(opts.targets);let path=[{...opts.start,time:opts.departure,total:0}],iso=[];
 for(let leg=0;leg<targets.length;leg++){
  if(opts.cancel?.())return null;
  const g=targets[leg],from=path.at(-1);
  progress({phase:'directed-gate',tested:leg+1,total:targets.length});
  const r=await route({...opts,start:{lat:from.lat,lon:from.lon,hdg:from.hdg,mode:from.mode,signed:from.signed,actualHdg:from.actualHdg},departure:from.time,targets:[g],global:false,smart:true,race:false,collect:1,onProgress:()=>{}});
  if(r.partial||!r.path.at(-1)?.finished)return null;
  const direct=probeDirectedGate(from,g,opts,Math.min(opts.maxTime,r.path.at(-1).time+10*MIN));const chosen=direct&&direct.at(-1).time<r.path.at(-1).time?direct:r.path;
  path.push(...chosen.slice(1).map(p=>({...p,leg,total:from.total+p.total})));iso.push(...(r.iso||[]));
  if(g.approachSide&&leg<targets.length-1){
   const p=path.at(-1),w=opts.wind(p.lat,p.lon,p.time);if(!w)return null;
   const first={mode:p.mode||'HDG',h:p.hdg,signed:p.signed};
   let z=null,c=null;
   for(const cmd of [first,...[0,45,90,135,180,225,270,315].map(h=>({mode:'HDG',h:norm(h)}))]){
    for(const duration of [.25,.5,1,2,4,8]){
     if(p.time+duration*MIN>opts.maxTime)break;
     const trial=integrateCommand(p,cmd,duration,opts.wind,opts.boat,opts.land,null,true);
     if(!trial?.samples?.length||trial.samples.some(s=>sideNM(g,s)*g.approachSide>1e-7)||sideNM(g,trial)*g.approachSide>-.025)continue;
     if(!z||trial.time<z.time){z=trial;c=cmd;}break;
    }
    if(z&&c===first)break;
   }
   if(!z)return null;
   path.push(...z.samples.map(s=>({...s,leg:leg+1,mode:c.mode,signed:c.signed,hdg:c.h,actualHdg:s.hdg,total:p.total+s.nm,finished:false,gateCrossed:false,buoy:false})));
  }
 }
 return {path,iso,partial:false,completedLegs:targets.length,remaining:0,horizon:opts.maxTime,directedFallback:true};
}
async function guard(base,seed,opts,config){
 const current=checkGateDirections(base,opts.targets);
 if(current.ok&&base.commandAudit?.checked)return {...base,gateAudit:current};
 const candidates=[seed,...(config.alternatives||[])].filter(r=>complete(r,opts)&&checkGateDirections(r,opts.targets).ok).sort((a,b)=>eta(a)-eta(b));
 for(const candidate of candidates){if(opts.cancel?.())break;const verified=await verifiedCandidate(candidate,opts);if(verified)return {...verified,gateAudit:{...verified.gateAudit,recovered:true}};}
 if(!opts.cancel?.())try{const raw=await directedFallback(opts,config.progress);const verified=raw&&await verifiedCandidate(raw,opts);if(verified)return {...verified,gateAudit:{...verified.gateAudit,recovered:true}};}catch{}
 return {...base,gateAudit:{...current,ok:false,reason:current.reason||'Smjer i stvarni prolaz gatea nisu potvrđeni.'},commandAudit:{...base.commandAudit,checked:false,status:'warning',reason:current.reason||'Smjer i stvarni prolaz gatea nisu potvrđeni.'}};
}
export async function finalizeExecutablePlan(seed,opts,config={}){
 opts={...opts,targets:directedTargets(opts.targets)};
 if(!opts.targets.some(g=>g.approachSide))return previousFinalize(seed,opts,config);
 const base=await previousFinalize(seed,opts,config);return guard(base,seed,opts,config);
}
export async function improveVerifiedPlan(seed,opts,config={}){
 opts={...opts,targets:directedTargets(opts.targets)};
 if(!opts.targets.some(g=>g.approachSide))return previousImprove(seed,opts,config);
 const base=await previousImprove(seed,opts,config);return guard(base,seed,opts,config);
}

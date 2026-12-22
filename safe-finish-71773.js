// Independent, optional final-line advisory. Never mutates the incumbent or
// participates in any route ranking/history/solver. Same WASM/integrator/audit.
import {distance,diff,norm,sailingBearing,sailingMove,gateFraction,gatePoint,integrateCommand,targetPosition,R,routeRisk} from './core-71750.js';
import {displayedGroups,commandKey} from './commands-71750-rank71754.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const MIN=60000,MAX_LOSS=30000,MIN_MARGIN=.10,OFFSET=.05;
const edge=(z,g)=>Math.min(distance(z,g.a),distance(z,g.b));
const usable=(z,g,margin=MIN_MARGIN)=>!!z?.finish&&edge(z,g)>=margin&&gateFraction(z,g)>0&&gateFraction(z,g)<1;
export function canCheckFinish(base,o){
 const p=base?.path,g=o?.targets?.[0];
 return !!(base?.commandAudit?.checked&&!base.partial&&p?.length>2&&o?.targets?.length===1&&g?.type==='gate'&&g.role==='finish'&&o.avoid&&o.steeringMode!=='twa'&&o.tacticalOptimizer!==false&&p.at(-1).time-p[0].time<=6*60*MIN&&p.at(-1).time-p[0].time>=10*MIN&&p.at(-1).finished);
}
function cmds(p,i){return displayedGroups(p.slice(i)).map(g=>({mode:g.mode,h:p[i+g.first].hdg,signed:p[i+g.first].signed,until:g.end.time}));}
function replay(s,list,o,g,wind,offset=0){
 let state=s;
 for(let i=0;i<list.length;i++){
  const c=list[i],final=i===list.length-1,cap=Math.min(o.maxTime,state.time+(final?5*60*MIN:Infinity)),until=final?Math.min(cap,c.until+30*MIN):c.until+offset;
  if(until<=state.time||until>o.maxTime)return null;
  const w=wind(state.lat,state.lon,state.time);if(!w)return null;
  const h=c.mode==='TWA'?(state.mode==='TWA'&&state.signed===c.signed?state.actualHdg:norm(Math.round(w.twd-c.signed))):c.h;
  const z=integrateCommand(state,{...c,h},(until-state.time)/MIN,wind,o.boat,o.land,g);
  if(!z)return null;
  if(z.finish)return z;
  state={...z,mode:c.mode,signed:c.signed,actualHdg:z.last?.hdg};
 }
 return null;
}
function makeCandidate(base,i,h,z,o,g){
 const p=base.path,s=p[i],path=p.slice(0,i+1),same=commandKey(s)===commandKey({mode:'HDG',hdg:h});
 for(let j=0;j<z.samples.length;j++){
  const v=z.samples[j],prev=path.at(-1),finished=j===z.samples.length-1;
  path.push({...v,mode:'HDG',hdg:h,actualHdg:v.hdg,leg:0,total:(s.total??0)+v.nm,finished,gateCrossed:finished,buoy:false,commands:(s.commands??0)+(same?0:1),lastTurn:same?s.lastTurn:s.time,vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(prev,targetPosition(prev,g)))*R)});
 }
 // Deliberately omit the incumbent's strategy diagnostics, candidate caches,
 // history references and risk numbers; these describe the old path only.
 return {path,partial:false,completedLegs:1,remaining:0,iso:[],race:base.race,smart:base.smart,searchQuality:base.searchQuality,safeFinishAlternative:true};
}
export async function findSafeFinish(base,o){
 if(!canCheckFinish(base,o)||!o.land||!o.wind||o.cancel?.())return null;
 const p=base.path,g=o.targets[0],end=p.at(-1),eta=end.time;
 const baseAudit=await verifyFinal(base,o);if(!baseAudit.checked)return null;
 const groups=displayedGroups(p);if(groups.length<2)return null;
 const trials=[];
 for(let i=0;i<p.length-1;i++){
  if(o.cancel?.())return null;
  const s=p[i],left=(eta-s.time)/MIN;
  if(left>180||left<10||s.finished&&i>0||s.time<(o.notBefore??-Infinity))continue;
  const old=cmds(p,i);
  if(old.length<2)continue;
  const a=sailingBearing(s,g.a),b=sailingBearing(s,g.b),span=diff(a,b);
  const cap=Math.min(o.maxTime,eta+MAX_LOSS)-s.time;
  if(cap<=0)continue;
  for(let h=0;h<360;h++){
   if(diff(h,a)>span+1&&diff(h,b)>span+1)continue;
   const z=integrateCommand(s,{mode:'HDG',h},cap/MIN+1.0,o.wind,o.boat,o.land,g);
   if(!usable(z,g)||z.time>o.maxTime||z.time-eta>MAX_LOSS||z.time<=s.time)continue;
   // Refuse to call an already straight tail an improvement.
   trials.push({i,h,edge:edge(z,g),delta:z.time-eta,groups:old.length,left});
  }
 }
 // Prefer a long simple finish, provided it actually meets the 30s cap.
 // Keep the true ETA visible; nothing is automatically adopted even if faster.
 trials.sort((a,b)=>a.i-b.i||a.delta-b.delta||b.edge-a.edge||a.h-b.h);
 for(const t of trials){
  if(o.cancel?.())return null;
  const s=p[t.i],old=cmds(p,t.i),cap=Math.min(o.maxTime,eta+60*MIN),direct=[{mode:'HDG',h:t.h,until:eta}];
  let total=0,basePass=0,directPass=0,baseMin=Infinity,directMin=Infinity;
  // Compare from the planned switch position. The caller must explicitly
  // warn that a future switch requires verifying the actual position again.
  const scenarios=[];
  for(const v of [-.5,0,.5])for(const a of [-2,0,2])for(const bearing of [null,0,90,180,270])scenarios.push({v,a,bearing,offset:0});
  for(const offset of [-30000,30000])scenarios.push({v:0,a:0,bearing:null,offset});
  for(const x of scenarios){
   const origin=x.bearing==null?s:{...s,...sailingMove(s,x.bearing,OFFSET)};
   const wind=(lat,lon,time)=>{const w=o.wind(lat,lon,time);return w?{...w,tws:Math.max(0,w.tws+x.v),twd:norm(w.twd+x.a)}:null;};
   const a=replay(origin,old,{...o,maxTime:cap},g,wind,x.offset),b=replay(origin,direct,{...o,maxTime:cap},g,wind);
   total++;
   if(usable(a,g,.03)){basePass++;baseMin=Math.min(baseMin,edge(a,g));}
   if(usable(b,g,.03)){directPass++;directMin=Math.min(directMin,edge(b,g));}
  }
  // An option must pass ALL stress cases, be materially more reliable than
  // the old hold schedule, and enter with >=0.10NM nominal buoy clearance.
  if(directPass!==total||(basePass===total&&(baseMin>=.10||directMin<Math.max(.15,baseMin+.10))))continue;
  const z=integrateCommand(s,{mode:'HDG',h:t.h},(Math.min(o.maxTime,eta+60*MIN)-s.time)/MIN,o.wind,o.boat,o.land,g,true);
  if(!usable(z,g)||z.time-eta>MAX_LOSS||z.time>o.maxTime)continue;
  const candidate=makeCandidate(base,t.i,t.h,z,o,g),audit=await verifyFinal(candidate,o);
  if(!audit.checked||!audit.landChecked||!audit.gateAudit?.ok)continue;
  const delta=z.time-eta;
  candidate.commandAudit={...audit,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM};
  candidate.gateAudit=audit.gateAudit;
  candidate.risk=routeRisk(candidate.path,o.wind,o.boat);
  const report={heading:t.h,switchTime:s.time,switchPosition:{lat:s.lat,lon:s.lon},deltaMs:delta,baselineEta:eta,eta:z.time,baseGroups:t.groups,marginNM:edge(z,g),baselineMarginNM:edge(end,g),basePass,directPass,total,directMinNM:directMin};
  candidate.safeFinish=report;
  return {candidate,report};
 }
 return null;
}

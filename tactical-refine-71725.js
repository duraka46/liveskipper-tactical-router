import {integrateCommand,distance,sailingBearing,targetPosition,sameCommand,diff,lonNorm,norm,R,gatePoint,gateFraction} from './core-7161.js';

// A bounded, independent search over real commands. The existing route and
// polar/integration engine are unchanged. Only complete earlier arrivals win.
const MINUTE=60000, ETA_EPS=1000, MIN_HOLD=2;
const deltas=[-5,5,-10,10,-15,15,-20,20,-30,30];

function isComplete(r,opts) {
  const p=r?.path, targets=opts.targets;
  if(r?.partial||!p?.length||!targets?.length||r.completedLegs!==targets.length) return false;
  if(!Number.isFinite(p.at(-1).time)||p.at(-1).time>opts.maxTime+1) return false;
  const start=p[0];
  if(![start.time,start.lat,start.lon].every(Number.isFinite)||Math.abs(start.time-opts.departure)>1||distance(start,opts.start)>1e-6) return false;
  const finishes=p.filter(q=>q.finished);
  return finishes.length===targets.length&&finishes.every((q,i)=>{
    const goal=targets[i];
    if(q.leg!==i||![q.lat,q.lon,q.time].every(Number.isFinite))return false;
    if(goal.type!=='gate')return distance(q,goal)<.002;
    const f=gateFraction(q,goal);
    return q.gateCrossed&&Number.isFinite(f)&&f>=-1e-6&&f<=1+1e-6&&distance(q,gatePoint(goal,f))<.002;
  });
}

function commandPlan(result,opts){
  const path=result.path,legs=opts.targets.map(()=>({holds:[],aim:null}));
  for(let i=1;i<path.length;i++){
    const p=path[i],a=path[i-1],leg=legs[p.leg],minutes=(p.time-a.time)/MINUTE;
    if(!leg||!Number.isFinite(minutes)||minutes<=0)return null;
    const mode=p.mode==='TWA'?'TWA':'HDG';
    const cmd={mode,h:mode==='TWA'?(p.actualHdg??p.hdg):p.hdg,signed:p.signed,minutes};
    if(!Number.isFinite(cmd.h)||mode==='TWA'&&!Number.isFinite(cmd.signed))return null;
    const last=leg.holds.at(-1);
    // Keep distinct actual short HDG trims; same locked TWA is a single hold.
    if(last&&sameCommand({mode:last.mode,hdg:last.h,signed:last.signed},{mode:cmd.mode,hdg:cmd.h,signed:cmd.signed}))last.minutes+=minutes;
    else leg.holds.push(cmd);
    if(p.finished)leg.aim={lat:p.lat,lon:p.lon};
  }
  return legs.every(l=>l.holds.length&&l.aim)?legs:null;
}

const clonePlan=plan=>plan.map(l=>({aim:l.aim,holds:l.holds.map(h=>({...h}))}));

function steer(p,hold,opts){
  if(hold.mode!=='TWA')return {mode:'HDG',h:norm(hold.h)};
  const w=opts.wind(p.lat,p.lon,p.time);
  if(!w)return null;
  let h=p.mode==='TWA'&&p.signed===hold.signed?p.actualHdg:norm(Math.round(w.twd-hold.signed));
  if(!Number.isFinite(h))h=norm(Math.round(w.twd-hold.signed));
  return {mode:'TWA',signed:hold.signed,h};
}

// Resail every suffix through the real active gate/point; never move or snap
// waypoints. A candidate may cross its active gate earlier than planned.
// A final course may be re-aimed at the old crossing (HDG/Auto only).
function replay(plan,opts,deadline,trace=false){
  let p={...opts.start,time:opts.departure,total:0},path=trace?[p]:null,commands=0,rapidTurns=0,lastTurn=p.time,total=0;
  let gates=[];
  function append(z,cmd,leg,goal){
    const same=sameCommand(p,{mode:cmd.mode,hdg:cmd.h,signed:cmd.signed});
    if(!same){if(commands&&p.time-lastTurn<30*MINUTE&&diff(p.actualHdg??p.hdg,cmd.h)>20)rapidTurns++;commands++;lastTurn=p.time;}
    if(trace){
      for(let j=0;j<z.samples.length;j++){
        const s=z.samples[j],done=z.finish&&j===z.samples.length-1,prev=path.at(-1);
        path.push({...s,mode:cmd.mode,hdg:cmd.h,signed:cmd.signed,actualHdg:s.hdg,commands,rapidTurns,lastTurn,total:total+s.nm,leg,
          vmg:s.bsp*Math.cos(diff(s.hdg,sailingBearing(prev,targetPosition(prev,goal)))*R),
          finished:done,gateCrossed:done&&(goal.type==='gate'||!!goal.buoy),buoy:done&&!!goal.buoy});
      }
    }
    total+=z.nm;
    p={lat:z.lat,lon:z.lon,time:z.time,total,mode:cmd.mode,hdg:cmd.h,signed:cmd.signed,actualHdg:z.last.hdg,commands,rapidTurns,lastTurn};
  }
  for(let leg=0;leg<plan.length;leg++){
    const {holds,aim}=plan[leg],goal=opts.targets[leg];
    let crossed=false;
    for(let i=0;i<holds.length;i++){
      const remaining=(deadline-p.time)/MINUTE;
      if(remaining<=0)return null;
      const last=i===holds.length-1,hold=holds[i],cmd=steer(p,hold,opts);
      if(!cmd)return null;
      if(!last){
        const z=integrateCommand(p,cmd,Math.min(hold.minutes,remaining),opts.wind,opts.boat,opts.land,goal,trace);
        if(!z?.last||trace&&!z.samples?.length)return null;
        append(z,cmd,leg,goal);
        if(z.finish){crossed=true;break;}
        continue;
      }
      // Try the real original last command and, where allowed, a direct
      // physical intercept. An extended hold must cross the actual mark.
      const capped=Math.min(remaining,hold.minutes+(opts.steeringMode==='twa'&&hold.mode==='HDG'?2:45));
      const alternatives=[cmd];
      if(opts.steeringMode!=='twa'||hold.mode==='HDG'){
        const h=sailingBearing(p,aim);
        if(Number.isFinite(h)&&(cmd.mode!=='HDG'||diff(h,cmd.h)>.00001))alternatives.push({mode:'HDG',h});
      }
      // For a locked TWA, try nearby integer angles rather than replacing
      // the user's steering mode with an HDG command in open water.
      if(cmd.mode==='TWA'){
        const w=opts.wind(p.lat,p.lon,p.time);
        if(w)for(const d of [-1,1,-2,2,-3,3]){
          const signed=lonNorm(cmd.signed+d);
          if(Math.abs(signed)>opts.boat.dead)alternatives.push({mode:'TWA',signed,h:norm(Math.round(w.twd-signed))});
        }
      }
      let best=null;
      for(const c of alternatives){
        const z=integrateCommand(p,c,capped,opts.wind,opts.boat,opts.land,goal,false);
        if(z?.finish&&(!best||z.time<best.z.time))best={cmd:c,z};
      }
      if(!best)return null;
      if(trace){
        const z=integrateCommand(p,best.cmd,capped,opts.wind,opts.boat,opts.land,goal,true);
        if(!z?.finish||!z.samples?.length||Math.abs(z.time-best.z.time)>0.1)return null;
        best.z=z;
      }
      append(best.z,best.cmd,leg,goal);crossed=true;break;
    }
    if(!crossed)return null;
    gates.push(p.time);
  }
  return {time:p.time,path,commands,gates};
}

function angleBetween(a,b){
  return a.mode===b.mode&&a.mode==='TWA'?diff(a.signed,b.signed):diff(a.h,b.h);
}
function windows(plan){
  const out=[];
  for(let leg=0;leg<plan.length;leg++){
    const hs=plan[leg].holds;
    for(let i=0;i<hs.length-1;i++){
      const a=hs[i],b=hs[i+1],angle=angleBetween(a,b);
      if(angle<12||a.minutes+b.minutes<12)continue;
      out.push({leg,i,score:Math.min(120,a.minutes+b.minutes)*Math.min(1,angle/50)});
    }
  }
  return out.sort((a,b)=>b.score-a.score||a.leg-b.leg||a.i-b.i);
}

function* proposals(plan,window){
  const {leg,i}=window,a=plan[leg].holds[i],b=plan[leg].holds[i+1],c=plan[leg].holds[i+2];
  // When the boat returns to the same side (A-B-A), redistribute the
  // earlier/later same-side holds as well as shifting a single turn.
  // This helps move a staircase north/south without changing total time
  // on either tack in uniform wind.
  for(const d of deltas){
    if(c&&angleBetween(a,c)<12&&angleBetween(a,b)>20&&a.minutes+d>=MIN_HOLD&&c.minutes-d>=MIN_HOLD){
      const q=clonePlan(plan);q[leg].holds[i].minutes+=d;q[leg].holds[i+2].minutes-=d;yield q;
    }
    if(a.minutes+d<MIN_HOLD||b.minutes-d<MIN_HOLD)continue;
    const q=clonePlan(plan);q[leg].holds[i].minutes+=d;q[leg].holds[i+1].minutes-=d;yield q;
  }
  // Alternate families over the same allotted sailing time; retain both
  // original orders and shorter holds as candidates, not a preference.
  for(const n of [1,2,3]){
    if(a.minutes/n<5||b.minutes/n<5)continue;
    for(const order of n===1?[[b,a]]:[[a,b],[b,a]]){
      const q=clonePlan(plan),pair=[];
      for(let j=0;j<n;j++)for(const h of order)pair.push({...h,minutes:h.minutes/n});
      q[leg].holds.splice(i,2,...pair);yield q;
    }
  }
}

// Keep old behavior when incomplete/off/cancelled, limit work even on long
// ocean races. First admit faster routes already discovered by the main beam,
// then try local turn shifts and splits on the best complete route.
export async function refineTacticalETA(baseline,opts,candidates=[]){
  if(!isComplete(baseline,opts))return baseline;
  const baseTime=baseline.path.at(-1).time;
  let best=baseline,source='original';
  for(const r of candidates)if(isComplete(r,opts)&&r.path.at(-1).time<best.path.at(-1).time-ETA_EPS&&r.path.every((p,i)=>!i||(p.time>r.path[i-1].time&&!opts.land?.segment(r.path[i-1],p)))){best=r;source='pretraga';}
  const initial=commandPlan(best,opts);
  if(!initial)return best===baseline?baseline:{...best,tacticalETA:{tested:0,accepted:1,savedMs:baseTime-best.path.at(-1).time,source}};
  const maxTrials=opts.tacticalTrials??240,maxWindows=opts.tacticalWindows??12;
  let tested=0,accepted=0,plan=initial,bestTime=best.path.at(-1).time,chosen=null;
  const notify=()=>opts.onProgress?.({phase:'tactical',tested,accepted,bestSavedMs:baseTime-bestTime});
  // Search in priority order, then repeat against the actually improved plan.
  // Time limit is soft: never discard a validated winner or change the physics.
  const started=Date.now(),budget=opts.tacticalBudgetMs??6500;
  for(let pass=0;pass<(opts.tacticalPasses??3)&&tested<maxTrials;pass++){
    const ws=windows(plan).slice(0,maxWindows);
    const passLimit=Math.min(maxTrials,tested+Math.max(32,Math.ceil(maxTrials/(opts.tacticalPasses??3))));
    let winner=null;
    for(const window of ws){
      if(tested>=passLimit||Date.now()-started>budget)break;
      if(opts.cancel?.())return baseline;
      for(const trial of proposals(plan,window)){
        if(tested>=passLimit||Date.now()-started>budget)break;
        if(tested%6===0){notify();await new Promise(r=>setTimeout(r,0));if(opts.cancel?.())return baseline;}
        tested++;
        const z=replay(trial,opts,bestTime-ETA_EPS);
        if(z&&z.time<(winner?.time??bestTime)-ETA_EPS)winner={trial,time:z.time};
      }
    }
    if(!winner)break;
    const z=replay(winner.trial,opts,bestTime-ETA_EPS,true);
    if(!z||z.time>=bestTime-ETA_EPS||!z.path?.length)break;
    chosen=z;bestTime=z.time;plan=winner.trial;accepted++;source='manevri';notify();
  }
  if(opts.cancel?.())return baseline;
  if(chosen){
    const {risk,stability,stabilityProgress,precision,precisionSelection,originalCommands,originalETA,stabilized,rawRoute,optimizationCandidates,searchAlternatives,candidates,...rest}=best;
    best={...rest,path:chosen.path,partial:false,completedLegs:opts.targets.length,remaining:0};
    if(!isComplete(best,opts))return baseline;
  }
  if(best===baseline)return {...baseline,tacticalETA:{tested,accepted:0,savedMs:0,source:'original'}};
  return {...best,stable:false,tacticalETA:{tested,accepted:accepted+(source==='pretraga'?1:0),savedMs:baseTime-best.path.at(-1).time,source}};
}

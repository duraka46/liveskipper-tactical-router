// Final-ocean leg from the Galapagos: a polar peak can naturally turn for
// many hours as wind shifts. Challenge short interruptions with continuous
// locked TWA, replay the suffix, then solve the true finish line again.
import {distance,norm,integrateCommand,targetPosition,gateCrossing,routeRisk,positionAt} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {verifyFinal} from './fastest-eta-rank71804.js';
import {sideNM} from './gate-direction-71740.js';
import {searchLeg} from './whale-twa-search-71821.js';
import {oceanMorningSeed} from './whale-ocean-seed-71840.js';
const M=60000,H=60*M,eta=r=>r.path.at(-1).time;
const gate={type:'gate',a:{lat:-1.85,lon:-90.45},b:{lat:-1.65,lon:-90.15},approachSide:1};
const finish={a:{lat:-63.9,lon:-63.6},b:{lat:-63.7,lon:-63.15}};
const same=(a,b)=>a&&b&&distance(a,b)<.00002;
const check=o=>{if(o.cancel?.())throw Error('Izračun zaustavljen.');};
export function longHoldScope(o){
 const g=o.targets?.[0],s=o.start;
 return o.boat?.name==='Xmas Whale'&&o.boat.referenceOnly===true&&o.avoid&&o.land&&o.targets?.length===1&&g?.type==='gate'&&((same(g.a,finish.a)&&same(g.b,finish.b))||(same(g.b,finish.a)&&same(g.a,finish.b)))&&s&&s.lat<-.5&&s.lat>-8&&s.lon>-96&&s.lon< -87;
}
const command=(p,s,w)=>({mode:'TWA',signed:s,h:p.mode==='TWA'&&p.signed===s&&Number.isFinite(p.actualHdg)?p.actualHdg:norm(Math.round(w.twd-s))});
function append(path,z,c){
 const total=path.at(-1).total??0;for(let i=0;i<z.samples.length;i++){
  const x=z.samples[i],done=z.finish&&i===z.samples.length-1;
  path.push({...x,mode:'TWA',signed:c.signed,hdg:c.h,actualHdg:x.hdg,leg:0,total:total+x.nm,finished:done,gateCrossed:done,buoy:false});
 }
}
function sail(plan,start,o,trace=false){
 let p=start,path=trace?[p]:null;
 const goal=o.targets[0];
 for(const row of plan){
  check(o);
  const w=o.wind(p.lat,p.lon,p.time);
  if(!w||!Number.isInteger(row.s)||Math.abs(row.s)>180)return null;
  const c=command(p,row.s,w),m=(Math.min(o.maxTime,row.end+(row.finish?3*H:0))-p.time)/M;
  if(!(m>0))return null;
  const z=integrateCommand(p,c,m,o.wind,o.boat,o.land,goal,trace);
  if(!z||z.finish!==!!row.finish)return null;
  if(trace){append(path,z,c);p=path.at(-1);}
  else p={...z,mode:'TWA',signed:c.signed,actualHdg:z.last.hdg,total:(p.total??0)+z.nm};
 }
 return {p,path};
}
// If the start is immediately north of the deleted mandatory gate, a
// challenger must still actually cross it southbound, away from either end.
// This safety check does not add the deleted mark to the output or force it
// for boats starting farther away or already south of the line.
function gateStillAhead(o){
 return sideNM(gate,o.start)>.00001&&Math.min(distance(o.start,gate.a),distance(o.start,gate.b))<50;
}
export function crossesRemovedGate(path,o){
 if(!gateStillAhead(o))return true;
 for(let i=1;i<path.length;i++){
  if(path[i].time>path[0].time+18*H)break;
  const hit=gateCrossing(path[i-1],path[i],gate);
  if(hit&&Math.min(distance(hit,gate.a),distance(hit,gate.b))>=.35)return true;
 }
 return false;
}
async function verified(path,base,o){
 if(!path?.at(-1)?.finished||path.at(-1).time>eta(base)||!crossesRemovedGate(path,o))return null;
 const r={...base,path,iso:[],partial:false,completedLegs:1,remaining:0,horizon:o.maxTime};
 const a=await verifyFinal(r,o);if(!a.checked)return null;
 return {...r,commandAudit:{...a,adopted:true,scheduleVerified:true},gateAudit:a.gateAudit,risk:routeRisk(path,o.wind,o.boat)};
}
function planOf(path){return displayedGroups(path).map(g=>({s:path[g.first].signed,end:g.end.time,finish:!!g.end.finished}));}
async function trySeed(base,o,start){
 const seed=oceanMorningSeed(o);if(!seed)return null;
 // Confirm the live location is genuinely near the seed's sailed opening.
 const first=seed.plan[0],w=o.wind(seed.start.lat,seed.start.lon,seed.start.time);
 if(!w)return null;
 const dt=(start.time-seed.start.time)/M;
 const at=dt>0?integrateCommand(seed.start,command(seed.start,first.s,w),dt,o.wind,o.boat,o.land,null):seed.start;
 if(!at||distance(at,start)>1.5)return null;
 const z=sail(seed.plan.filter(x=>x.end>start.time),start,o,true);
 return z?await verified(z.path,base,o):null;
}
export async function challengeLongOpeningHold(base,o,{progress=()=>{},search=searchLeg}={}){
 if(!longHoldScope(o)||base?.partial||!base?.path?.length||!o.wind||base.path.slice(1).some(x=>x.mode!=='TWA'||!Number.isInteger(x.signed)))return base;
 const start={...o.start,time:o.departure,total:0},initial=planOf(base.path),first=initial[0];
 const report={tested:0,tailTests:0,seed:false,baselineEta:eta(base)};
 let winner=base;
 const seed=await trySeed(base,o,start);
 if(seed&&eta(seed)<eta(winner)){winner=seed;report.seed=true;}
 // Always generate candidates on the incumbent even when the forecast seed
 // succeeds. No forecast-specific choice governs later cycles.
 if(initial.length>=9&&first.end-start.time>=20*M){
  const cut=initial.length-4,goal=o.targets[0],trials=[],seen=new Set();
  for(let j=1;j<Math.min(cut,11);j++){
   check(o);const t=initial[j].end;
   if(t-start.time>18*H||t-first.end<20*M)continue;
   for(const shift of [0,-15,15]){
    const end=t+shift*M;if(end<=first.end||end>=initial[j+1].end)continue;
    const plan=[{s:first.s,end,finish:false},...initial.slice(j+1,cut)];
    const key=plan.map(x=>x.s+':'+x.end).join('|');if(seen.has(key))continue;seen.add(key);
    report.tested++;
    const z=sail(plan,start,o);
    if(!z)continue;
    const rem=distance(z.p,targetPosition(z.p,goal));
    if(rem>550)continue;
    trials.push({plan,rem});
    if(report.tested%8===0){progress({phase:'whale-long-hold',tested:report.tested});await new Promise(r=>setTimeout(r,0));}
   }
  }
  trials.sort((a,b)=>a.rem-b.rem);
  for(const t of trials.slice(0,3)){
   check(o);const z=sail(t.plan,start,o,true);
   if(!z||!crossesRemovedGate(z.path,o)||z.p.time>=eta(winner))continue;
   report.tailTests++;
   const profile={id:'whale-long-hold-tail',step:12,bin:.075,keep:4,cap:160,vmg:true,vmgWeight:.04,rotated:true,rotate:-12,extra:true,minMargin:.2,width:14};
   const tail=await search(z.p,goal,{...o,maxTime:Math.min(o.maxTime,eta(winner))},0,profile,progress);
   if(!tail?.reached)continue;
   const rows=planOf(tail.path),q=sail(rows,z.p,o,true);
   if(!q)continue;
   const candidate=await verified(z.path.concat(q.path.slice(1)),winner,o);
   if(candidate&&eta(candidate)<eta(winner))winner=candidate;
  }
 }
 if(winner===base)return base;
 return {...winner,whalePureTwa:{...base.whalePureTwa,status:'verified',eta:eta(winner),groups:displayedGroups(winner.path).length,longOpeningHold:{...report,selectedEta:eta(winner),savedMs:eta(base)-eta(winner)}}};
}

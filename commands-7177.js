// The controls shown in game use whole-degree HDG and signed whole-degree TWA.
import {norm,lonNorm,diff,distance,integrateCommand,sailingBearing,targetPosition,R,gateFraction,gatePoint,gateCrossing} from './core-7165.js';
import {rapidChanges} from './stability-716.js';
export const displayedHeading=h=>norm(Math.round(h));
export const displayedTwa=a=>lonNorm(Math.round(a));
export function commandKey(p){return p?.mode==='TWA'?'T'+displayedTwa(p.signed):'H'+displayedHeading(p?.hdg);}
export function sameDisplayedCommand(a,b){return !!a&&!!b&&commandKey(a)===commandKey(b)}
export function displayedCommandEnd(path,i){let j=i;while(j+1<path.length&&sameDisplayedCommand(path[i],path[j+1]))j++;return j;}
export function displayedGroups(path){
 const result=[];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],last=result.at(-1),key=commandKey(b);
  if(last&&last.leg===b.leg&&last.key===key&&!last.end.finished){last.end=b;last.last=i;}
  else result.push({key,leg:b.leg,start:a,end:b,first:i,last:i,mode:b.mode??'HDG'});
 }
 return result;
}
const MIN=60000,pointRadius=.01;
const pos=p=>({lat:p.lat,lon:p.lon});
const valid=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
function onGate(p,g){const f=gateFraction(p,g);return f>=-1e-6&&f<=1+1e-6&&distance(p,gatePoint(g,Math.max(0,Math.min(1,f))))<.002;}
// Independently re-sail exactly the controls printed in the maneuver list.
// Command durations are kept; a planned gate-arrival command may continue up
// to two extra minutes, or finish early at the actual crossing. No extra turns,
// no endpoint snapping, and no made-up waypoint radius beyond the stated 0.01 NM.
export async function replayDisplayedPlan(seed,opts){
 const base=seed?.path,targets=opts.targets||[];
 const report={status:'unverified',checked:false,groups:0,expectedMarks:targets.length,marks:0,maxDriftNM:0,deltaMs:null,pointRadiusNM:pointRadius};
 const fail=(reason,status='unverified')=>({report:{...report,status,reason},candidate:null});
 if(!Array.isArray(base)||base.length<2||!valid(base[0])||!Number.isFinite(base[0].time)||!targets.length)return fail('Neispravni podaci rute.');
 const groups=displayedGroups(base);report.groups=groups.length;
 let path=[{...base[0],...pos(base[0]),total:0}],leg=0,work=0,originalHeadingChanges=0;
 let prevKey=null;
 for(const g of groups){
  if(opts.cancel?.())return fail('Provjera zaustavljena.');
  if(++work%8===0)await new Promise(r=>setTimeout(r,0));
  const p=path.at(-1),target=targets[leg],duration=(g.end.time-g.start.time)/MIN;
  if(!target||g.leg!==leg||!valid(g.end)||!Number.isFinite(duration)||duration<=0)return fail('Redoslijed i vrijeme oznaka nisu valjani.');
  const w=opts.wind(p.lat,p.lon,p.time);if(!w)return fail('Nedostaje prognoza za ponovno jedrenje.');
  const isTwa=g.mode==='TWA';
  const signed=isTwa?displayedTwa(base[g.first].signed):undefined;
  const h=isTwa?(p.mode==='TWA'&&p.signed===signed?p.actualHdg:displayedHeading(w.twd-signed)):displayedHeading(base[g.first].hdg);
  if(!Number.isFinite(h)||isTwa&&!Number.isFinite(signed))return fail('Neispravna naredba kursa.');
  const cmd={mode:isTwa?'TWA':'HDG',h,signed},gate=target.type==='gate',final=!!g.end.finished;
  const cap=(opts.maxTime-p.time)/MIN,d=Math.min(cap,duration+(final&&gate?2:0));
  if(d<=0||(!final&&d<duration-1e-6))return fail('Naredbe izlaze iz horizonta prognoze.');
  const z=integrateCommand(p,cmd,d,opts.wind,opts.boat,opts.land,gate?target:null,true);
  if(!z?.samples?.length)return fail('Ponovljene naredbe nisu izvedive (kopno ili nedostaje prognoza).','warning');
  if(gate&&z.finish!==final)return fail(final?'Naredba zaokružena na cijeli stupanj ne presijeca gate na vrijeme.':'Zaokružena naredba presijeca gate prije planirane naredbe.','warning');
  if(final&&gate&&!onGate(z,target))return fail('Prolazak kroz konačni gate nije potvrđen.','warning');
  if(final&&!gate&&distance(z,target)>pointRadius)return fail('Naredbe ne dosežu točkastu oznaku unutar 0,01 NM.','warning');
  let startTotal=p.total??0;
  const key=commandKey({mode:cmd.mode,hdg:cmd.h,signed:cmd.signed});if(key!==prevKey){originalHeadingChanges++;prevKey=key;}
  for(let i=0;i<z.samples.length;i++){
    const v=z.samples[i],last=path.at(-1),done=final&&i===z.samples.length-1;
    const c={mode:cmd.mode,hdg:cmd.h,signed:cmd.signed},same=sameDisplayedCommand(last,c);
    path.push({...v,...c,actualHdg:v.hdg,total:startTotal+v.nm,commands:(last.commands??0)+(same?0:1),lastTurn:same?last.lastTurn:last.time,vmg:v.bsp*Math.cos(diff(v.hdg,sailingBearing(last,targetPosition(last,target)))*R),leg,finished:done,gateCrossed:done&&(gate||!!target.buoy),buoy:done&&!!target.buoy});
  }
  report.maxDriftNM=Math.max(report.maxDriftNM,distance(z,g.end));
  if(final){report.marks++;leg++;}
 }
 if(!seed.partial&&leg!==targets.length)return fail('Nisu potvrđene sve oznake.','warning');
 if(seed.partial&&leg!==(seed.completedLegs??base.filter(p=>p.finished).length))return fail('Djelomična ruta ne prolazi iste oznake.','warning');
 report.checked=true;report.status='passed';report.deltaMs=path.at(-1).time-base.at(-1).time;report.commands=originalHeadingChanges;
 report.finishDriftNM=distance(path.at(-1),base.at(-1));report.rapidChanges=rapidChanges(path);
 let result={...seed,path,completedLegs:leg,remaining:seed.partial&&targets[leg]?distance(path.at(-1),targetPosition(path.at(-1),targets[leg])):0,iso:[],risk:undefined};
 return {report,candidate:result};
}
// Verify the schedule actually printed to the player when no replacement is
// adopted. This version never changes the timestamps to make a gate pass.
export async function auditPrintedSchedule(seed,opts){
 const targets=opts.targets||[],base=seed?.path,report={status:'unverified',checked:false,groups:0,expectedMarks:targets.length,marks:0,maxDriftNM:0,deltaMs:0,pointRadiusNM:pointRadius};
 const fail=reason=>({...report,status:'warning',reason});
 if(!Array.isArray(base)||base.length<2||!valid(base[0])||!targets.length)return fail('Neispravni podaci rute.');
 const groups=displayedGroups(base);report.groups=groups.length;
 let p={...base[0]},leg=0,work=0,gateErrorMs=0;
 for(const g of groups){
  if(opts.cancel?.())return fail('Provjera zaustavljena.');if(++work%8===0)await new Promise(r=>setTimeout(r,0));
  const target=targets[leg],d=(g.end.time-p.time)/MIN,w=opts.wind(p.lat,p.lon,p.time);
  if(!target||g.leg!==leg||!w||!Number.isFinite(d)||d<=0)return fail('Nedostaju podaci za objavljeni raspored.');
  const first=base[g.first],isTwa=g.mode==='TWA',signed=isTwa?displayedTwa(first.signed):undefined,h=isTwa?(p.mode==='TWA'&&p.signed===signed?p.actualHdg:displayedHeading(w.twd-signed)):displayedHeading(first.hdg);
  if(!Number.isFinite(h)||isTwa&&!Number.isFinite(signed))return fail('Neispravna naredba kursa.');
  const cmd={mode:isTwa?'TWA':'HDG',h,signed},z=integrateCommand(p,cmd,d,opts.wind,opts.boat,opts.land,null,true);
  if(!z?.samples?.length)return fail('Objavljeni raspored nije izvediv (kopno ili nedostaje prognoza).');
  let crossed=null,prev=p;
  if(target.type==='gate')for(const q of z.samples){const c=gateCrossing(prev,q,target);if(c&&!crossed)crossed=prev.time+(q.time-prev.time)*c.fraction;prev=q;}
  if(crossed!==null&&!g.end.finished)return fail('Objavljeni raspored presijeca gate prije planirane naredbe.');
  if(g.end.finished){
   if(target.type==='gate'){
    // Only a numerical endpoint tolerance (under 2 mm), not a simulated
    // extra second after a scheduled turn, can count as a crossing.
    if(crossed===null&&onGate(z,target)&&distance(z,gatePoint(target,Math.max(0,Math.min(1,gateFraction(z,target)))))<1e-6)crossed=z.time;
    if(crossed===null)return fail('Objavljeni raspored ne presijeca gate do planiranog vremena.');
    gateErrorMs=Math.max(gateErrorMs,Math.abs(crossed-g.end.time));
   }else if(distance(z,target)>pointRadius)return fail('Objavljeni raspored promašuje točkastu oznaku (0,01 NM).');
   report.marks++;leg++;
  }
  report.maxDriftNM=Math.max(report.maxDriftNM,distance(z,g.end));
  p={...z,time:g.end.time,mode:cmd.mode,hdg:cmd.h,signed:cmd.signed,actualHdg:z.last.hdg};
 }
 const expected=seed.partial?(seed.completedLegs??base.filter(p=>p.finished).length):targets.length;
 if(leg!==expected)return fail('Nisu potvrđene sve planirane oznake.');
 report.checked=true;report.status='passed';report.maxGateTimeErrorMs=gateErrorMs;report.finishDriftNM=distance(p,base.at(-1));return report;
}
// Only a complete Race route can be replaced without re-ranking the two
// forecast cycles. Preserve the robust recommendation in Endurance/Adaptive.
export function chooseVerifiedPlan(seed,check,{robust=false}={}){
 const report=check?.report??{status:'unverified',reason:'Provjera nije dovršena.'},candidate=check?.candidate;
 const accepted=!robust&&!seed.partial&&report.checked&&candidate&&!candidate.partial&&report.deltaMs<=60000&&report.commands<=displayedGroups(seed.path).length&&report.rapidChanges<=rapidChanges(seed.path)&&candidate.path.filter(p=>p.finished&&(!p.gateCrossed||p.buoy)).every(p=>distance(p,seed.path.find(q=>q.finished&&q.leg===p.leg)??p)<.002);
 if(!accepted)return {...seed,commandAudit:{...report,adopted:false}};
 const stable=candidate.stability?{...candidate.stability,commands:report.commands,rapidChanges:report.rapidChanges,extraMs:Math.max(0,(candidate.stability.extraMs??0)+report.deltaMs)}:undefined;
 return {...candidate,stability:stable,commandAudit:{...report,adopted:true}};
}
// Compare the actual game position/time against the previous plan before the
// import clears it. This is measured feedback, not a claim of accuracy.
export function compareBoatObservation(path,observation){
 const time=observation?.tick*1000;
 if(!valid(observation)||!Number.isFinite(time)||!path?.length||time<path[0].time||time>path.at(-1).time)return null;
 let lo=0,hi=path.length-1;while(lo<hi){const m=(lo+hi)>>1;if(path[m].time<time)lo=m+1;else hi=m;}
 const b=path[lo],a=path[Math.max(0,lo-1)],f=a===b?0:(time-a.time)/(b.time-a.time),p={lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)};
 if(!valid(p))return null;
 return {time,positionErrorNM:distance(observation,p),expected:p,observed:pos(observation),plannedHeading:b.actualHdg??b.hdg,actualHeading:Number.isFinite(observation.heading)?observation.heading:null};
}

// Only claim a verified schedule once its actual displayed times also pass.
export async function verifyAndSelectPlan(seed,opts,{robust=false}={}){
 if(robust||seed.partial){const audit=await auditPrintedSchedule(seed,opts);return {...seed,commandAudit:{...audit,adopted:false}};}
 const check=await replayDisplayedPlan(seed,opts),selected=chooseVerifiedPlan(seed,check);
 if(selected.commandAudit.adopted){const actual=await auditPrintedSchedule(selected,opts);if(actual.checked)return {...selected,commandAudit:{...selected.commandAudit,maxGateTimeErrorMs:actual.maxGateTimeErrorMs,scheduleMaxDriftNM:actual.maxDriftNM,scheduleVerified:true}};}
 const audit=await auditPrintedSchedule(seed,opts);return {...seed,commandAudit:{...audit,adopted:false}};
}

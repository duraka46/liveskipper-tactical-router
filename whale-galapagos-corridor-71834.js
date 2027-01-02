// Independent geographic corridor probe for the Galapagos Whale gate.
// This is an INTERNAL search line, never a race mark or a displayed order.
// Full commands returned here are only hints: the calling solver re-sails
// them from the observed fix, verifies land and the real directed gate,
// and compares strictly by ETA. No change to polar data or coastline.
import {distance,integrateCommand,lonNorm,norm,diff,R,sailingBearing,speed,gatePoint} from './core-71750.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {galapagosSide} from './whale-north-gate-71813.js';
const M=60000,H=60*M;
const EAST={type:'gate',a:{lat:.03,lon:-90.22},b:{lat:-.39,lon:-90.22}};
const end=r=>r?.path?.at(-1);
const pure=r=>r?.path?.length>1&&r.path.slice(1).every(p=>p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180);
function openingBacktrack(r){const p=r?.path;if(!p?.length)return false;const a=p[0];return p.some(x=>x.time<=a.time+45*M&&lonNorm(x.lon-a.lon)<-.003);}
export function shouldProbeGalapagosEast(origin,goal,o,incumbent){
 if(o?.boat?.name!=='Xmas Whale'||o.boat.referenceOnly!==true||!o.avoid||!o.land?.galapagos||!galapagosSide(goal))return false;
 // Only the approach from N/W, within range of the detailed island patch.
 // Do not reopen already completed island passages or any other race.
 if(!Number.isFinite(origin?.lat)||!Number.isFinite(origin?.lon)||origin.lat<-.10||origin.lat>2||origin.lon>=EAST.a.lon-.04||distance(origin,gatePoint(EAST,.5))>180)return false;
 if(!incumbent?.path?.length||incumbent.partial)return true;
 const groups=displayedGroups(incumbent.path).length;
 // Fragmented plans, reverse opening, or sustained nearly calm wind can
 // indicate that isochrones lost the east-side corridor. Ordinary stable
 // plans with no such symptom are not charged for the extra searches.
 let calm=0;for(let i=1;i<incumbent.path.length;i++){const x=incumbent.path[i];if(Number.isFinite(x.tws)&&x.tws<1)calm+=Math.max(0,x.time-incumbent.path[i-1].time);}
 return groups>=26||openingBacktrack(incumbent)||calm>=30*M;
}
const plans=r=>displayedGroups(r.path).map(g=>({s:r.path[g.first].signed,m:(g.end.time-g.start.time)/M}));
export async function probeGalapagosEast(origin,goal,o,{incumbent,search,offer,progress=()=>{},cancel=()=>false,margin=.35}={}){
 const report={status:'skipped',searches:0,trials:[],baselineEta:end(incumbent)?.time??null,selectedEta:end(incumbent)?.time??null};
 if(!shouldProbeGalapagosEast(origin,goal,o,incumbent)||cancel())return report;
 const maxTime=Math.min(o.maxTime,origin.time+48*H,report.baselineEta??Infinity),prof={id:'galapagos-east-corridor',step:10,bin:.055,keep:4,cap:170,vmg:true,vmgWeight:.04,rotated:true,rotate:0,extra:true,approachCorridor:60,minMargin:.2};
 const check=()=>{if(cancel())throw Error('Izračun zaustavljen.');};
 let needsForward=openingBacktrack(incumbent);report.status='retained';
 for(const kind of ['independent','forward-opening']){
  if(kind==='forward-opening'&&!needsForward)break;
  check();let start=origin,lead=[];const trial={id:kind,adopted:false};report.trials.push(trial);
  try {
  if(kind==='forward-opening'){
   const w=o.wind(origin.lat,origin.lon,origin.time);if(!w){trial.status='wind-missing';continue;}
   const aim=sailingBearing(origin,gatePoint(EAST,.5));
   const choices=[-35,35,-110,110,-180].map(s=>({s,h:norm(Math.round(w.twd-s)),vmg:speed(w.tws,Math.abs(s),o.boat)*Math.cos(diff(w.twd-s,aim)*R)})).filter(c=>Math.sin(c.h*R)>.1).sort((a,b)=>b.vmg-a.vmg||a.s-b.s);
   const c=choices[0];if(!c){trial.status='no-forward-peak';continue;}
   const z=integrateCommand(origin,{mode:'TWA',signed:c.s,h:c.h},8,o.wind,o.boat,o.land,null,true);
   if(!z?.last){trial.status='blocked-opening';continue;}
   start={...z,mode:'TWA',signed:c.s,actualHdg:z.last.hdg,hdg:c.h,total:(origin.total??0)+z.nm,finished:false,gateCrossed:false};lead=[{s:c.s,m:8}];
  }
  const deadline=Math.min(maxTime,report.selectedEta??Infinity);const preDeadline=Math.min(deadline,start.time+20*H);
  if(preDeadline<=start.time){trial.status='deadline';continue;}
  progress({phase:'whale-island-corridor',branch:kind,stage:'east',eta:report.selectedEta});
  report.searches++;const prefix=await search(start,EAST,{...o,maxTime:preDeadline,steeringMode:'twa'},0,prof,progress);check();
  if(!prefix?.reached||!pure(prefix)){trial.status='no-corridor';continue;}
  if(openingBacktrack(prefix))needsForward=true;
  const p={...end(prefix),finished:false,gateCrossed:false,buoy:false};trial.corridorEta=p.time;
  if(p.time>=deadline){trial.status='deadline';continue;}
  progress({phase:'whale-island-corridor',branch:kind,stage:'gate',eta:report.selectedEta});
  report.searches++;const tail=await search(p,goal,{...o,start:{lat:p.lat,lon:p.lon},departure:p.time,maxTime:deadline,steeringMode:'twa'},0,{...prof,cap:220,minMargin:margin},progress);check();
  if(!tail?.reached||!pure(tail)){trial.status='no-crossing';continue;}
  trial.nominalEta=end(tail).time;
  // No internal crossing flag survives: only a sequence of real TWA commands.
  const accepted=await offer([...lead,...plans(prefix),...plans(tail)],'galapagos-east-'+kind,Math.min(deadline,trial.nominalEta+30*M));
  if(Number.isFinite(accepted)&&accepted<(report.selectedEta??Infinity)-.01){trial.status='verified';trial.adopted=true;trial.eta=accepted;report.selectedEta=accepted;report.status='adopted';}else trial.status='not-faster-or-replay-failed';
  }catch(error){if(cancel())throw error;trial.status='unavailable';trial.reason=String(error?.message??error);}
 }
 report.savedMs=Number.isFinite(report.baselineEta)&&Number.isFinite(report.selectedEta)?report.baselineEta-report.selectedEta:0;
 return report;
}

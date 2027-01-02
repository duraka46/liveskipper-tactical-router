import {bearing,distance,gatePoint,R,positionAt} from './core-7165.js';
import {stabilityProfile,tacticalWeight} from './forecast-stability-7172.js';
const center=g=>g.type==='gate'?gatePoint(g,.5):g;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Common geographic progress sections (not extra mandatory gates). A section
// measures last crossing before the real gate, so loops cannot earn early credit.
export function routeSections(opts){
 let from=opts.start;const sections=[];
 for(const [leg,g] of opts.targets.entries()){
  const to=center(g),nm=distance(from,to),hdg=bearing(from,to),n=Math.min(8,Math.max(0,Math.floor(nm/180)));
  if(nm>300)for(let k=1;k<=n;k++)sections.push({leg,from,hdg,nm:nm*k/(n+1),virtual:true});
  sections.push({leg,virtual:false});from=to;
 }
 return sections;
}
function along(s,p){
 const d=distance(s.from,p)/3440.065,br=(bearing(s.from,p)-s.hdg)*R;
 return Math.atan2(Math.sin(d)*Math.cos(br),Math.cos(d))*3440.065;
}
export function checkpointTimes(replay,sections,departure){
 const track=replay.track,arr=replay.gateTimes;
 return sections.map(s=>{
  if(!s.virtual)return arr[s.leg];
  const start=s.leg?arr[s.leg-1]:departure,end=arr[s.leg],a=positionAt(track,start),b=positionAt(track,end);
  if(!a||!b)return null;
  const points=[a,...track.filter(p=>p.time>start&&p.time<end),b];
  let prev=along(s,points[0]),cross=null;
  for(let i=1;i<points.length;i++){
   const cur=along(s,points[i]);
   if(prev<s.nm&&cur>=s.nm){const f=clamp((s.nm-prev)/(cur-prev),0,1);cross=points[i-1].time+f*(points[i].time-points[i-1].time);}
   prev=cur;
  }
  return prev>=s.nm?cross:null;
 });
}
export function adaptiveRank(rows,choices,opts,scenarios,sections,referenceId){
 if(rows.length<2)return null;
 const profile=stabilityProfile(choices.map(c=>c.result.path),scenarios,opts.departure);
 if(!profile.bands.some(b=>b.validTimes>=2))return null;
 // Only common sections with validated chronological crossing times participate.
 const usable=sections.map((s,i)=>({s,i})).filter(({s,i})=>!s.virtual||rows.every(row=>row.scenarios.every(v=>{
  const t=v.checkpoints?.[i];return Number.isFinite(t)&&(i===0||!Number.isFinite(v.checkpoints[i-1])||t>=v.checkpoints[i-1])&&t<=v.eta;
 })));
 if(!usable.length)return null;
 const best=scenarios.map((_,j)=>usable.map(({i})=>Math.min(...rows.map(r=>r.scenarios[j].checkpoints[i]))));
 if(best.some(a=>a.some((t,i)=>!Number.isFinite(t)||(i&&t<a[i-1]))))return null;
 const ranked=rows.map(r=>{
  const ss=r.scenarios.map((v,j)=>{
   const weights=best[j].map(t=>tacticalWeight(profile,t));
   // Discount incremental losses at common progress sections: equivalently,
   // non-negative weighted cumulative regret (telescoping). Virtual sections
   // get only half influence; the remainder is reserved for the real gate/finish.
   const regrets=usable.map(({i},k)=>v.checkpoints[i]-best[j][k]);
   let weighted=0;
   for(let k=0;k<usable.length;k++){
    const weight=weights[k]-(weights[k+1]??0);
    if(usable[k].s.virtual){
     const gate=usable.findIndex((u,l)=>l>=k&&!u.s.virtual);
     weighted+=weight*(.5*regrets[k]+.5*regrets[gate]);
    }else weighted+=weight*regrets[k];
   }
   const next=opts.targets.length>1?Math.max(0,v.nextEta-Math.min(...rows.map(r=>r.scenarios[j].nextEta))):0;
   const finish=v.eta-best[j].at(-1);
   // Keep part of full ETA regret independent of discounting (avoid sacrificing
   // the finish altogether). Existing next-gate term stays a separate preference.
   return {...v,finishRegret:finish,nextRegret:next,weightedRegret:weighted,loss:.35*finish+.65*weighted+.5*tacticalWeight(profile,Math.min(...rows.map(r=>r.scenarios[j].nextEta)))*next};
  });
  return {...r,scenarios:ss,score:Math.max(...ss.map(s=>s.loss)),meanLoss:ss.reduce((a,s)=>a+s.loss,0)/ss.length,worstFinish:Math.max(...ss.map(s=>s.finishRegret)),worstNext:Math.max(...ss.map(s=>s.nextRegret))};
 }).sort((a,b)=>a.score-b.score||a.meanLoss-b.meanLoss||a.id.localeCompare(b.id));
 const pick=ranked.find(r=>r.id===referenceId&&r.score<=ranked[0].score+5000)||ranked[0];
 return {ok:true,ranked,selectedId:pick.id,scenarioIds:scenarios.map(s=>s.id),profile,checkpointCount:usable.length};
}

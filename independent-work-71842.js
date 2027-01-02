// Scheduling only. An absent, failed or malformed worker response is never
// treated as a completed search; the caller repeats the exact original job.
export function startIndependent(adapter,kind,base,q,config={}){
 if(typeof adapter!=='function'||q.cancel?.()||!base?.path?.length||base.partial||!base.commandAudit?.checked)return null;
 try{
  return Promise.resolve(adapter(kind,base,q,config)).then(r=>{
   if(q.cancel?.()||!r?.path?.length||r.partial||!r.commandAudit?.checked||!Number.isFinite(r.path.at(-1)?.time)||Math.abs(r.path[0].time-base.path[0].time)>1||r.path[0].lat!==base.path[0].lat||r.path[0].lon!==base.path[0].lon)return null;
   if(kind==='joint-branch'&&(!r.jointManeuvers?.rounds?.length||r.jointManeuvers.rounds.some(x=>x.status==='retained-error')))return null;
   if(kind==='strategic-expanded'&&(!r.strategicFront?.legs?.length||r.strategicFront.legs.some(x=>x.polishError)))return null;
   return r;
  },()=>null);
 }catch{return null;}
}

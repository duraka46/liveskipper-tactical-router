// The accepted whale plan is a sequence of timed HDG/TWA orders, NOT a
// series of tiny waypoint headings. Preserve and replay those exact orders.
import {makeRouteReference,replayPreviousRoute as oldReplay,comparePreviousRoute as oldCompare} from './route-compare-71714.js';
import {stableHistoryRecord,archivedSeeds,replayArchived} from './stable-history-71761.js';
import {whaleGateMode} from './whale-next-gate-71794.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
const invalid=reason=>({ok:false,reason});
const equalPoint=(a,b)=>a?.lat===b?.lat&&a?.lon===b?.lon;
const equalSample=(a,b)=>equalPoint(a,b)&&a.time===b.time&&a.leg===b.leg&&!!a.finished===!!b.finished;
const equalMark=(a,b)=>a?.type==='gate'&&b?.type==='gate'&&((equalPoint(a.a,b.a)&&equalPoint(a.b,b.b))||(equalPoint(a.a,b.b)&&equalPoint(a.b,b.a)));
export function validWhaleCommands(ref,record){
 try{
 if(!ref||record?.version!==1||record.boat!=='Xmas Whale'||ref.marks?.length!==1||record.marks?.length!==1||!equalMark(ref.marks[0],record.marks[0])||!Array.isArray(record.path)||record.path.length<2||record.path.length>20000||!makeRouteReference({path:record.path},record.marks))return false;
 if(!equalSample({...ref.path[0],leg:record.path[0].leg},record.path[0])||!equalSample(ref.path.at(-1),record.path.at(-1)))return false;
 const byTime=new Map(ref.path.map(p=>[p.time,p]));
 return record.path.every((p,i)=>equalSample({...byTime.get(p.time),...(i===0?{leg:p.leg}: {})},p)&&(!i||p.mode==='TWA'&&Number.isInteger(p.signed)&&Math.abs(p.signed)<=180||p.mode==='HDG'&&Number.isInteger(p.hdg)&&p.hdg>=0&&p.hdg<360));
 }catch{return false;}
}
export function attachWhaleCommands(ref,result,targets,boat){
 if(boat?.name!=='Xmas Whale'||boat.referenceOnly!==true||targets?.length!==1||targets[0].type!=='gate')return ref;
 const record=stableHistoryRecord(result,targets,boat);
 if(validWhaleCommands(ref,record))return {...ref,whaleCommands:record};
 return ref;
}
export function recoverWhaleCommands(ref,raw,snapshot,history=[]){
 if(validWhaleCommands(ref,raw?.whaleCommands))return raw.whaleCommands;
 for(const r of history)if(validWhaleCommands(ref,r))return r;
 const saved=snapshot?.routeOptions?.[0];
 if(!saved?.commandAudit?.checked||!saved?.whaleNextGate||saved.partial||saved.path?.length!==ref?.path?.length||!saved.path.every((p,i)=>equalSample({...p,...(!i?{leg:ref.path[i].leg}:{})},ref.path[i])))return null;
 const r=stableHistoryRecord(saved,ref.marks,{name:'Xmas Whale'});
 return validWhaleCommands(ref,r)?r:null;
}
export async function replayPreviousRoute(reference,opts){
 if(!whaleGateMode(opts))return oldReplay(reference,opts);
 if(!validWhaleCommands(reference,reference?.whaleCommands))return invalid('Nedostaju spremljene HDG/TWA naredbe · izračunaj novu rutu.');
 // Only the timed continuation is a fair baseline for the previously
 // accepted plan. Do not select a different archive rejoin or repair it.
 const seeds=archivedSeeds(reference.whaleCommands,opts);
 const seed=seeds.find(x=>x.kind==='clock')?.seed;
 if(!seed)return invalid('Položaj nije usklađen sa spremljenim naredbama.');
 const r=await replayArchived(seed,opts,true);
 if(!r||(await verifyFinal(r,opts)).checked!==true)return invalid('Stare naredbe više ne prolaze provjeru do gatea.');
 const t=r.path.at(-1).time;
 return {ok:true,eta:t,track:r.path,gateTimes:[t],distance:r.path.at(-1).total};
}
export async function comparePreviousRoute(reference,newResult,opts){
 if(!whaleGateMode(opts))return oldCompare(reference,newResult,opts);
 if(!(await verifyFinal(newResult,opts)).checked)return invalid('Nova ruta nije potvrđena.');
 const previous=await replayPreviousRoute(reference,opts);
 if(!previous.ok)return previous;
 const newEta=newResult.path.at(-1).time;
 return {...previous,newEta,deltaMs:previous.eta-newEta,newGateTimes:[newEta]};
}
// Keep the previous check's clock when a manual recalculation accepts a
// new plan for the same boat, marks and physical model. New forecast is due
// immediately. Cancelling an unfinished background check never advances it.
export function whaleCheckAfterPlan(last,previous,next,now){
 if(!next?.whaleCommands)return null;
 if(!previous)return {forecast:next.alertForecast,planId:next.createdAt,time:now};
 if(!previous.whaleCommands||previous.alertModel!==next.alertModel||previous.alertIdentity!==next.alertIdentity||!equalMark(previous.marks?.[0],next.marks?.[0])||previous.alertForecast!==next.alertForecast)return null;
 return last?.forecast===next.alertForecast?{...last,planId:next.createdAt}:null;
}

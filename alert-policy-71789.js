// Notification-only policy. No changes to the routing solver or to the
// physical replay used to validate an opportunity.
export const ALERT_OFFER_KEY='ls-route-alert-offer-71789';
const finite=Number.isFinite;
const text=x=>typeof x==='string'&&x.length>0;
const eta=r=>r?.path?.at(-1)?.time;
const pos=p=>[p?.lat,p?.lon];
const markKey=g=>g?.type==='gate'?JSON.stringify(['gate',...[pos(g.a),pos(g.b)].sort((a,b)=>a[0]-b[0]||a[1]-b[1])]):JSON.stringify(['point',!!g?.buoy,pos(g)]);
export function alertScope(reference,model){
 return {model:String(model??''),identity:reference?.alertIdentity??null,planId:reference?.createdAt,acceptedEta:eta(reference),marks:(reference?.marks??[]).map(markKey)};
}
function sameScope(a,b){
 if(!a||!b||a.model!==b.model||a.identity!==b.identity||!Array.isArray(a.marks)||!Array.isArray(b.marks)||!a.marks.length||!b.marks.length)return false;
 const n=a.marks.length-b.marks.length;
 return n>=0&&b.marks.every((x,i)=>x===a.marks[i+n]);
}
// Recover the accepted forecast for old snapshots only when the entire
// geometry and time sequence match the saved confirmed route exactly.
export function recoverReferenceForecast(reference,snapshot){
 if(text(reference?.alertForecast))return reference.alertForecast;
 const r=snapshot?.routeOptions?.[0],p=r?.path,q=reference?.path;
 if(!text(snapshot?.routeForecast)||!r?.commandAudit?.checked||r.partial||!p||!q||p.length!==q.length)return null;
 return p.every((v,i)=>v.lat===q[i].lat&&v.lon===q[i].lon&&v.time===q[i].time&&(i===0||v.leg===q[i].leg&&!!v.finished===!!q[i].finished))?snapshot.routeForecast:null;
}
// On the already accepted forecast, the accepted ETA is a ceiling on
// the comparison baseline. Fixed-path replay can produce a slightly later
// arrival even when the displayed plan was already faster. A new forecast
// is different: compare both routes under the newly loaded conditions.
export function compareAlertEta(result,reference,forecast){
 if(!result?.ok||!finite(result.oldEta)||!finite(result.newEta)||!finite(result.deltaMs))return result;
 const acceptedEta=eta(reference);
 const sameForecast=text(reference?.alertForecast)&&reference.alertForecast===forecast;
 const oldEta=sameForecast&&finite(acceptedEta)?Math.min(result.oldEta,acceptedEta):result.oldEta;
 return {...result,oldEta,deltaMs:Math.min(result.deltaMs,oldEta-result.newEta),acceptedEta,sameForecast};
}
export function readOffer(storage){
 try{const r=JSON.parse(storage.getItem(ALERT_OFFER_KEY)||'null');
  return r?.version===1&&text(r.forecast)&&finite(r.newEta)&&finite(r.time)&&r.scope&&Array.isArray(r.scope.marks)?r:null;
 }catch{return null;}
}
export function writeOffer(storage,result,forecast,scope,time){
 const r={version:1,forecast,scope,newEta:result.newEta,time};
 try{storage.setItem(ALERT_OFFER_KEY,JSON.stringify(r));}catch{}
 return r;
}
export function isNewOffer(result,prior,forecast,scope,threshold){
 if(!result?.ok||!finite(result.deltaMs)||!finite(result.newEta)||result.deltaMs<threshold)return false;
 if(!prior||prior.forecast!==forecast||!sameScope(prior.scope,scope))return true;
 if(prior.newEta-result.newEta>=threshold)return true;
 // A genuinely different, newly accepted position can have lost time.
 // Do not permanently mute a distinct faster alternative after that loss.
 // Require a material change in both accepted baseline and candidate ETA,
 // never just a fresh plan id or a few seconds of projection noise.
 return finite(scope.planId)&&finite(prior.scope.planId)&&scope.planId!==prior.scope.planId&&
  finite(scope.acceptedEta)&&finite(prior.scope.acceptedEta)&&scope.acceptedEta-prior.scope.acceptedEta>=threshold&&result.newEta-prior.newEta>=threshold;
}

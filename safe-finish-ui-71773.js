// The advisory is a disposable side task; no writes to the original route,
// position, forecast, alert archive or routing options.
export function mountSafeFinish({getContext,showAlternative,showFastest,isAlternative,canStart,onVisibility=()=>{},now=()=>Date.now(),makeWorker=()=>new Worker(new URL('./safe-finish-worker-71773.js',import.meta.url),{type:'module'}),elements}){
 const {panel,description,select,back,dismiss}=elements;
 let timer=null,worker=null,token=0,current=null,answer=null;
 const stop=()=>{token++;if(timer!==null)clearTimeout(timer);timer=null;if(worker)worker.terminate();worker=null;};
 const clear=()=>{stop();current=null;answer=null;panel.hidden=true;select.disabled=true;onVisibility(false);};
 const valid=()=>!!current&&getContext()?.base===current.base&&getContext()?.context===current.context&&canStart()&&current.base.path.at(-1).time>now();
 const fmt=t=>new Date(t).toLocaleString('hr-HR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 function draw(){
  if(!answer||!valid()||answer.report.switchTime<=now()){clear();return;}
  const r=answer.report,delta=r.deltaMs>=0?'+'+Math.ceil(r.deltaMs/1000)+' s':'−'+Math.floor(-r.deltaMs/1000)+' s';
  description.textContent='Najbrža '+fmt(r.baselineEta)+' · ravna '+fmt(r.eta)+' ('+delta+'). HDG '+r.heading+'° od '+fmt(r.switchTime)+'. Prolaz '+r.marginNM.toFixed(2)+' NM od bove; '+r.directPass+'/'+r.total+' provjera. Plan vrijedi iz predviđene pozicije. Prije promjene ponovno izračunaj s točnim koordinatama i aktualnim GFS-om.';
  select.disabled=false;select.hidden=isAlternative();back.hidden=!isAlternative();panel.hidden=false;onVisibility(true);
 }
 function start(){
  clear();
  const c=getContext(),o=c?.context?.options,b=c?.base,p=b?.path,g=o?.targets?.[0];
  if(!canStart()||!o?.avoid||o.steeringMode==='twa'||o.tacticalOptimizer===false||o.targets.length!==1||g?.type!=='gate'||g.role!=='finish'||!b?.commandAudit?.checked||b.partial||p?.length<3||!p?.at(-1)?.finished||p.at(-1).time-p[0].time>21600000||p.at(-1).time-p[0].time<600000||p.at(-1).time<=now())return;
  current=c;const id=token;
  // Defer all extra setup to a later task, after the main solver has rendered.
  timer=setTimeout(()=>{
   timer=null;if(id!==token||!valid())return;
   try{
    worker=makeWorker();worker.onmessage=({data})=>{
     if(id!==token)return;
     stop();if(!valid()||!data?.result?.candidate?.commandAudit?.checked){clear();return;}
     const a=data.result,r=a.report;
     if(!r||!Number.isFinite(r.deltaMs)||r.deltaMs>30000||!Number.isFinite(r.marginNM)||r.marginNM<.10||r.total!==47||r.directPass!==r.total||a.candidate.path?.[0]?.time!==current.base.path[0].time||a.candidate.path?.at(-1)?.time!==r.eta||r.baselineEta!==current.base.path.at(-1).time||Math.abs(r.eta-r.baselineEta-r.deltaMs)>1||r.switchTime<now()){clear();return;}
     answer=a;draw();if(answer)timer=setTimeout(clear,Math.max(1,r.switchTime-now()));
    };
    worker.onerror=()=>{if(id===token)clear();};worker.onmessageerror=worker.onerror;
    const {manifest,frames,calibration,options,referenceBytes}=current.context;
    timer=setTimeout(clear,8000);
    worker.postMessage({notBefore:now()+30000,context:{manifest,frames,calibration,options,referenceBytes},base:{path:current.base.path,partial:false,completedLegs:1,commandAudit:current.base.commandAudit,race:current.base.race,smart:current.base.smart,searchQuality:current.base.searchQuality}});
   }catch{clear();}
  },250);
 }
 select.onclick=()=>{
  if(!answer||!valid()||answer.report.switchTime<now()){clear();return;}
  showAlternative(answer.candidate);draw();
 };
 back.onclick=()=>{showFastest();draw();};
 dismiss.onclick=()=>{if(isAlternative())showFastest();clear();};
 return {start,clear,refresh:()=>{if(answer&&!valid())clear();else if(answer)draw();}};
}

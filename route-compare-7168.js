import {distance,lonNorm,R,sailingBearing,integrateCommand,gateCrossing,gatePoint,gateFraction} from './core-7165.js';

const MIN=60000, MAX_NODES=20000, EPS_NM=.00002, MAX_REJOIN_NM=5;
const valid=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<89.5&&Math.abs(p.lon)<=180;
const pos=p=>({lat:p.lat,lon:p.lon});
function normalizeTarget(g){
 if(g?.type==='gate'&&valid(g.a)&&valid(g.b)&&distance(g.a,g.b)>.001)return {type:'gate',a:pos(g.a),b:pos(g.b)};
 if(valid(g))return {...pos(g),...(g.buoy?{buoy:true}:{})};
 return null;
}
const matches=(a,b)=>a&&b&&(a.type==='gate'&&b.type==='gate'
 ? (distance(a.a,b.a)<EPS_NM&&distance(a.b,b.b)<EPS_NM)||(distance(a.a,b.b)<EPS_NM&&distance(a.b,b.a)<EPS_NM)
 : a.type!=='gate'&&b.type!=='gate'&&!!a.buoy===!!b.buoy&&distance(a,b)<EPS_NM);
const unavailable=reason=>({ok:false,reason});
const onGate=(p,g)=>{
 const f=gateFraction(p,g);
 return Number.isFinite(f)&&f>=-1e-6&&f<=1+1e-6&&distance(p,gatePoint(g,Math.max(0,Math.min(1,f))))<.002;
};
function validFinish(p,g){return g.type==='gate'?onGate(p,g):distance(p,g)<.002;}

export function makeRouteReference(result,targets,createdAt=Date.now()){
 if(result?.partial||!Array.isArray(result?.path)||result.path.length<2||result.path.length>MAX_NODES||!targets?.length)return null;
 const marks=targets.map(normalizeTarget);if(marks.some(x=>!x))return null;
 const path=result.path.map((p,i)=>({...pos(p),time:p.time,...(i?{leg:p.leg,finished:!!p.finished}:{})}));
 if(path.some((p,i)=>!valid(p)||!Number.isFinite(p.time)||i&&(p.time<=path[i-1].time||!Number.isInteger(p.leg)||p.leg<0||p.leg>=marks.length)))return null;
 let leg=0;
 for(let i=1;i<path.length;i++){
   const p=path[i];
   if(p.leg!==leg)return null;
   if(p.finished){if(!validFinish(p,marks[leg]))return null;leg++;}
 }
 if(leg!==marks.length||!path.at(-1).finished)return null;
 return {version:1,createdAt,marks,path};
}
export function readRouteReference(value){
 if(value?.version!==1||!Number.isFinite(value.createdAt))return null;
 return makeRouteReference({path:value.path},value.marks,value.createdAt);
}

function projection(start,a,b){
 const c=Math.max(.02,Math.cos(start.lat*R)),ax=lonNorm(a.lon-start.lon)*c,ay=a.lat-start.lat,bx=ax+lonNorm(b.lon-a.lon)*c,by=b.lat-start.lat,dx=bx-ax,dy=by-ay;
 const f=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/Math.max(1e-20,dx*dx+dy*dy)));
 const p={lat:a.lat+(b.lat-a.lat)*f,lon:lonNorm(a.lon+lonNorm(b.lon-a.lon)*f)};
 return {dist:distance(start,p),f,time:a.time+(b.time-a.time)*f};
}
function chooseRejoin(ref,start,departure,offset){
 const path=ref.path,first=path.findIndex((p,i)=>i>0&&p.leg===offset),last=path.findIndex((p,i)=>i>0&&p.leg===offset&&p.finished);
 if(first<1||last<first)return null;
 let best=null,alternatives=[];
 for(let i=first;i<=last;i++){
   const q=projection(start,path[i-1],path[i]);alternatives.push({...q,i});
   if(!best||q.dist<best.dist)best={...q,i};
 }
 if(!best||best.dist>MAX_REJOIN_NM)return null;
 // At a self-crossing avoid jumping to a later part of the track merely
 // because of sub-metre position rounding. Timing resolves nearby matches.
 const close=alternatives.filter(q=>q.dist<=best.dist+.03);
 close.sort((a,b)=>Math.abs(a.time-departure)-Math.abs(b.time-departure)||a.i-b.i);
 return close[0]||best;
}

// Only evaluate a fixed geometric continuation, with the SAME physics,
// boat, current start, UTC departure, horizon and forecast as the new route.
// Never search for a different old-route tactic or substitute a stored ETA.
export async function replayPreviousRoute(reference,opts){
 if(!reference||!valid(opts.start)||!Number.isFinite(opts.departure)||!Number.isFinite(opts.maxTime))return unavailable('Nedostaju podaci za usporedbu.');
 const marks=opts.targets.map(normalizeTarget),offset=reference.marks.length-marks.length;
 if(!marks.length||offset<0||marks.some((g,i)=>!matches(g,reference.marks[i+offset])))return unavailable('Oznake su promijenjene. Usporedba je moguća samo za isti preostali redoslijed.');
 const join=chooseRejoin(reference,opts.start,opts.departure,offset);
 if(!join)return unavailable('Brod nije dovoljno blizu staroj putanji na dionici prema sljedećoj oznaci (do 5 NM).');
 const old=reference.path;
 let p={...pos(opts.start),time:opts.departure},track=[p],gateTimes=[],leg=0,steps=0,nm=0;
 const started=Date.now();
 for(let i=join.i;i<old.length;i++){
   const waypoint=old[i],assigned=waypoint.leg-offset;
   if(assigned<0||assigned>=marks.length||assigned<leg-1||assigned>leg)return unavailable('Stari redoslijed oznaka nije izvediv.');
   const goal=marks[assigned];
   // Sail the retained waypoints in their original order, re-aiming at each
   // waypoint from the actual current position. This is fixed-path replay,
   // not the old transient HDG/TWA clock schedule.
   let arrived=distance(p,waypoint)<EPS_NM;
   if(arrived&&waypoint.finished&&leg===assigned)return unavailable('Brod je na staroj oznaci; potvrdi preostale oznake prije usporedbe.');
   while(!arrived){
     if(opts.cancel?.())return unavailable('Usporedba zaustavljena.');
     if(++steps>25000||Date.now()-started>2500)return unavailable('Prethodna putanja nije potvrđena unutar ograničenja provjere.');
     if(steps%64===0)await new Promise(r=>setTimeout(r,0));
     const remaining=(opts.maxTime-p.time)/MIN;
     if(remaining<=1e-8)return unavailable('Stara putanja ne doseže cilj unutar iste prognoze i horizonta.');
     const h=sailingBearing(p,waypoint),z=integrateCommand(p,{mode:'HDG',h},Math.min(5,remaining),opts.wind,opts.boat,opts.land,waypoint);
     if(!z||!z.last||!valid(z)||!Number.isFinite(z.time)||z.time<=p.time)return unavailable('Stara putanja se ne može potvrditi (kopno, vjetar ili horizont).');
     // An actual gate crossing is counted, never just proximity to a buoy.
     if(leg===assigned&&goal.type==='gate'){
       const cross=gateCrossing(p,z,goal);
       if(cross){
         const t=p.time+(z.time-p.time)*cross.fraction;
         gateTimes.push(t);leg++;
         if(leg===marks.length){
           const end={lat:cross.lat,lon:cross.lon,time:t};
           track.push(end);
           return {ok:true,eta:t,track,gateTimes,distance:nm+z.nm*cross.fraction,joinDistance:join.dist};
         }
       }
     }
     nm+=z.nm;p={lat:z.lat,lon:z.lon,time:z.time};track.push(p);
     arrived=z.finish||distance(p,waypoint)<EPS_NM;
   }
   if(waypoint.finished){
     if(goal.type==='gate'){
       // No actual intersection means no comparable complete route.
       if(leg!==assigned+1)return unavailable('Stara putanja nije presjekla obavezni gate.');
     }else{
       if(leg!==assigned||distance(p,goal)>.002)return unavailable('Stara putanja nije dosegnula obaveznu oznaku.');
       gateTimes.push(p.time);leg++;
       if(leg===marks.length)return {ok:true,eta:p.time,track,gateTimes,distance:nm,joinDistance:join.dist};
     }
   }
 }
 return unavailable('Stara putanja nije dovršena kroz sve oznake.');
}

export async function comparePreviousRoute(reference,newResult,opts){
 if(newResult?.partial||!newResult?.path?.length)return unavailable('Nova ruta nije dovršena; završni ETA nije usporediv.');
 const first=newResult.path[0],last=newResult.path.at(-1);
 if(!valid(first)||distance(first,opts.start)>.00001||Math.abs(first.time-opts.departure)>1||!Number.isFinite(last.time)||last.time>opts.maxTime+1)return unavailable('Početak ili horizont nove rute nije isti.');
 const checked=makeRouteReference(newResult,opts.targets);
 if(!checked)return unavailable('Novi prolazi kroz oznake nisu potvrđeni.');
 const previous=await replayPreviousRoute(reference,opts);
 if(!previous.ok)return previous;
 return {...previous,newEta:last.time,deltaMs:previous.eta-last.time,newGateTimes:newResult.path.filter(p=>p.finished).map(p=>p.time)};
}

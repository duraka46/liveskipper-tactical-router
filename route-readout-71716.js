import {norm,lonNorm,diff,R} from './core-71714.js';
import {referenceSpeed,hasReference} from './reference-714.js';

// Display-only: sample the ORIGINAL route forecast at the cursor's projected
// position and time. Never modify path points or the integration statistics.
export function routeReadout(from,to,fraction,wind,boat){
 if(!from||!to||!Number.isFinite(fraction)||!hasReference()||!boat)return null;
 const f=Math.max(0,Math.min(1,fraction));
 const lat=from.lat+(to.lat-from.lat)*f,lon=lonNorm(from.lon+lonNorm(to.lon-from.lon)*f),time=from.time+(to.time-from.time)*f;
 const w=wind?.(lat,lon,time);
 if(!w||!Number.isFinite(w.tws)||!Number.isFinite(w.twd)||w.tws<0)return null;
 const locked=to.mode==='TWA',signed=Math.round(to.signed);
 if(locked&&!Number.isFinite(signed)||!locked&&!Number.isFinite(to.hdg))return null;
 const planned=norm(Math.round(to.actualHdg??to.hdg));
 // For locked TWA, predict the integer heading at this point, using the
 // integrator's one-degree deadband around the stored segment heading.
 const desired=locked?norm(w.twd-signed):norm(Math.round(to.hdg));
 const hdg=locked&&Number.isFinite(planned)&& (w.tws<=.1||diff(planned,desired)<1)?planned:norm(Math.round(desired));
 const twa=diff(hdg,w.twd),raw=referenceSpeed(w.tws,twa,boat);
 if(!Number.isFinite(raw)||raw<0)return null;
 const bsp=raw*(boat.speedFactor??1)*(boat.simulationSpeed??1);
 if(!Number.isFinite(bsp))return null;
 return {lat,lon,time,hdg,twa,tws:w.tws,twd:w.twd,bsp,vmg:Math.abs(bsp*Math.cos(twa*R)),signed:locked?signed:lonNorm(w.twd-hdg),avgBsp:to.bsp};
}

// Never substitute a later GFS cycle for the one used to compute this route.
export function routeReadoutSource(key,sources,keyOf){
 if(!key)return null;
 return sources.find(s=>s?.manifest&&s.frames?.length&&keyOf(s.manifest)===key)||null;
}

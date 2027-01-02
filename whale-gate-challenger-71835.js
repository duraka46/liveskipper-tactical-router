// Independent fine-resolution, complete-gate challenges. A slower raw
// isochrone is not a losing route until its maneuvers have been optimized.
// Bounded deterministic work; the outer solver audits every adoption.
import {distance,targetPosition} from './core-71750.js';
import {galapagosSide} from './whale-north-gate-71813.js';
export const GATE_CHALLENGER_VERSION=71835;
const M=60000,H=60*M;
export function gateChallengerProfiles(origin,goal,o,incumbent){
 if(o?.boat?.name!=='Xmas Whale'||o.boat.referenceOnly!==true||!o.avoid||!o.land?.galapagos||!galapagosSide(goal))return [];
 const nm=distance(origin,targetPosition(origin,goal)),duration=incumbent?.path?.at(-1)?.time-origin.time;
 if(!Number.isFinite(nm)||nm<35||nm>220||Number.isFinite(duration)&&(duration<3*H||duration>36*H))return [];
 // Existing coarse profiles are biased by the gate-relative beam. Search
 // both opposite rotated bands at smaller time/space steps, even if a
 // visually smooth archived route is available.
 return [-20,20].map(rotate=>({id:'locked-fine-gate-'+rotate,step:6,bin:.028,keep:5,cap:360,vmg:true,vmgWeight:.025,rotated:true,rotate,extra:true,approachCorridor:60,minMargin:.35}));
}
export const challengerDeadline=(maxTime,incumbentEta)=>Math.min(maxTime,Number.isFinite(incumbentEta)?incumbentEta+45*M:Infinity);

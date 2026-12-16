import {integrateCommand,distance,sailingBearing,signedTWA,norm,R,lonNorm,targetPosition,gateCrossing} from './core-716.js';
// Recover the actual port/starboard TWA families, including HDG commands
// which were sailed at the same relative angle. Do not equate automatic HDG
// changes with a new signed TWA command.
export function tackFamilies(path,i,j){const sides=[{t:0,a:0},{t:0,a:0}];let swaps=0,prev=0;for(let k=i+1;k<=j;k++){const p=path[k],a=p.mode==='TWA'?p.signed:signedTWA(p.actualHdg??p.hdg,p.twd),t=(p.time-path[k-1].time)/60000;if(!Number.isFinite(a)||Math.abs(a)<12||Math.abs(a)>174)continue;const sign=Math.sign(a);if(prev&&sign!==prev)swaps++;prev=sign;const item=sides[sign>0?0:1];item.t+=t;item.a+=a*t;}if(swaps<2||sides.some(s=>s.t<2))return null;return sides.map(s=>({signed:Math.round(s.a/s.t),minutes:s.t}));}
function sail(p,signed,minutes,wind,boat,land=null,goal=null,trace=false){if(minutes<.00001)return null;const w=wind(p.lat,p.lon,p.time);if(!w)return null;const cmd={mode:'TWA',signed,h:p.mode==='TWA'&&p.signed===signed?(p.actualHdg??p.hdg):norm(Math.round(w.twd-signed))};const z=integrateCommand(p,cmd,minutes,wind,boat,land,goal,trace);return z?.first?{cmd,z}:null;}
function error(p,aim){return [lonNorm(p.lon-aim.lon)*60*Math.cos(aim.lat*R),(p.lat-aim.lat)*60];}
// Fit durations of two long TWA holds to the original anchor. The numerical
// fit uses real wind and polar integration, not a straight-line approximation.
// A final tiny physical HDG interception is allowed; never snap coordinates.
export function fitTwaPair(p,path,i,j,goal,deadline,wind,boat,land){
 if(!boat.sail||boat.sail==='auto')return [];
 const families=tackFamilies(path,i,j);if(!families)return [];
 const aim=path[j],gate=!!aim.finished&&goal.type==='gate',available=(deadline-p.time)/60000;if(available<=4)return [];
 const variants=[];
 for(const pair of [families,[...families].reverse()]){
  const [a,b]=pair,scale=Math.min(1,available/(a.minutes+b.minutes));let x=Math.max(.2,a.minutes*scale),y=Math.max(.2,b.minutes*scale),best=null;
  function solve(u,v){if(u<.05||v<.05||u+v>available+.0001)return null;const A=sail(p,a.signed,u,wind,boat);if(!A)return null;const B=sail(A.z,b.signed,v,wind,boat);if(!B)return null;const e=error(B.z,aim);return {u,v,e,d:Math.hypot(...e)}}
  for(let n=0;n<9;n++){
   const q=solve(x,y);if(!q)break;if(!best||q.d<best.d)best=q;if(q.d<.00003)break;
   const d=Math.min(1,Math.max(.15,(x+y)*.01));const ax=x>d+.05?-d:d,ay=y>d+.05?-d:d;
   const u=solve(x+ax,y),v=solve(x,y+ay);if(!u||!v)break;
   const A=(u.e[0]-q.e[0])/ax,B=(v.e[0]-q.e[0])/ay,C=(u.e[1]-q.e[1])/ax,D=(v.e[1]-q.e[1])/ay,det=A*D-B*C;if(Math.abs(det)<1e-8)break;
   let dx=(-q.e[0]*D+B*q.e[1])/det,dy=(C*q.e[0]-A*q.e[1])/det;const f=Math.max(1,Math.abs(dx)/40,Math.abs(dy)/40);dx/=f;dy/=f;
   let improved=false;for(const k of [1,.5,.25]){let nx=Math.max(.06,x+dx*k),ny=Math.max(.06,y+dy*k);if(nx+ny>available){const f=available/(nx+ny);nx*=f;ny*=f}const trial=solve(nx,ny);if(trial&&trial.d<q.d-1e-7){x=nx;y=ny;improved=true;break}}if(!improved)break;
  }
  if(!best||best.d>.16)continue;
  // Re-run the fitted holds with coast checks and the actual gate. An anchor
  // near a gate can finish at a slightly different valid crossing, no snap.
  const A=sail(p,a.signed,best.u,wind,boat,land,goal.type==='gate'?goal:null,true);if(!A||A.z.finish)continue;
  if(gate){const B=sail(A.z,b.signed,Math.min(available-best.u,best.v+3),wind,boat,land,goal,true);if(B?.z.finish&&distance(B.z,aim)<.04)variants.push([A,B]);}
  // Try a small interception from slightly before the fitted endpoint. Both
  // the interception and the original holds must be physically navigable.
  for(const trim of [0,.15,.5,1.5]){const B=sail(A.z,b.signed,best.v-trim,wind,boat,land,goal.type==='gate'?goal:null,true);if(!B)continue;if(B.z.finish){if(gate&&distance(B.z,aim)<.04)variants.push([A,B]);continue;}const remain=(deadline-B.z.time)/60000;
   if(distance(B.z,aim)<.00001&&!aim.finished){variants.push([A,B]);continue;}
   if(remain<=0||distance(B.z,aim)>.25)continue;
   const cmd={mode:'HDG',h:sailingBearing(B.z,aim)},z=integrateCommand(B.z,cmd,remain,wind,boat,land,{lat:aim.lat,lon:aim.lon},true);if(z?.finish&&z.samples.length)variants.push([A,B,{cmd,z}]);
  }
 }
 return variants;
}
// At the forecast horizon the endpoint is not a mandatory waypoint. Try two
// long tack holds, sailing to the SAME absolute time, and evaluate actual
// distance to the next mark. A small equivalent-progress margin is enforced
// by the caller. Never report a gate crossed if the candidate did not cross.
export function horizonTwaPair(p,path,i,j,goal,wind,boat,land){
 if(!boat.sail||boat.sail==='auto')return null;const f=tackFamilies(path,i,j);if(!f)return null;
 const end=path[j].time,duration=(end-p.time)/60000;if(duration<4)return null;
 let best=null;for(const pair of [f,[...f].reverse()]){
  const test=r=>{r=Math.max(.01,Math.min(.99,r));const A=sail(p,pair[0].signed,duration*r,wind,boat,land,goal,true);if(!A||A.z.finish)return;
   const B=sail(A.z,pair[1].signed,(end-A.z.time)/60000,wind,boat,land,goal,true);if(!B||B.z.finish)return;
   // A partial leg must really stay before the next gate/point.
   const left=distance(B.z,targetPosition(B.z,goal));if(!best||left<best.left)best={parts:[A,B],left,r,pair};};
  const estimate=pair[0].minutes/(pair[0].minutes+pair[1].minutes);
  for(const r of [.02,.15,.3,.45,.6,.75,.9,.98,estimate])test(r);
  if(best?.pair===pair){let center=best.r;for(const d of [-.08,-.04,-.02,.02,.04,.08])test(center+d);}
 }
 return best;
}

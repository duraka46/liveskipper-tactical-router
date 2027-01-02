// Independent correction layer using the user's sparse on-screen performance
// observations. These are calibration anchors, not a game polar export.
export const observations={
 Class40:[[25,37,7.6],[25,140,16.1],[25,155,15.4],[30,35,8.1],[30,150,19.0],[30,160,18.0],[35,35,8.1],[35,90,14.5],[35,110,16.9],[35,125,18.4],[35,140,19.9],[35,155,21.3],[35,161,21.1],[35,180,19.3]],
 'Imoca 2018':[[25,45,13.8],[25,130,29.8],[25,155,26.1],[30,40,12.0],[30,135,29.0],[30,160,26.7],[34,40,11.3],[34,135,27.5],[34,160,25.4],[37,125,25.7],[37,140,23.2],[37,143,22.3],[37,160,18.8],[37,170,17.5]],
 'Foil MAX':[[25,47,22.7],[25,120,46.3],[25,145,39.7],[30,45,18.1],[30,110,39.2],[30,160,33.0],[35,45,16.8],[35,89,31.3],[35,110,36.5],[35,125,37.7],[35,145,38.9],[35,155,36.7],[35,160,35.6],[35,180,25.0]]
};
// Observed maximum speed and upwind/downwind VMG speed/angle summaries.
const envelopes={
 Class40:{25:{top:[140,16.1],up:[37,7.6],down:[155,15.4]},30:{top:[150,19],up:[35,8.1],down:[160,18]},35:{top:[155,21.3],up:[35,8.1],down:[161,21.1]}},
 'Imoca 2018':{25:{top:[130,29.8],up:[45,13.8],down:[155,26.1]},30:{top:[135,29],up:[40,12],down:[160,26.7]},34:{top:[135,27.5],up:[40,11.3],down:[160,25.4]},37:{top:[125,25.7],down:[143,22.3]}},
 'Foil MAX':{25:{top:[120,46.3],up:[47,22.7],down:[145,39.7]},30:{top:[110,39.2],up:[45,18.1],down:[160,33]},35:{top:[145,38.9],up:[45,16.8],down:[160,35.6]}}
};
const gridAngles=[35,45,60,75,90,110,125,140,155,170,180],memo=new Map();
const lerp=(a,b,t)=>a+(b-a)*t;
function valueAt(points,x){
 if(x<=points[0][0])return points[0][1];if(x>=points.at(-1)[0])return points.at(-1)[1];
 if(points.length===181){const lo=Math.floor(x),hi=Math.ceil(x);return lerp(points[lo][1],points[hi][1],x-lo)}
 let i=1;while(points[i][0]<x)i++;const [a,v]=points[i-1],[b,q]=points[i];return lerp(v,q,(x-a)/(b-a));
}
function makeProfile(name,base,boat){
 const grouped=new Map();
 for(const [w,a,v] of observations[name]){if(!grouped.has(w))grouped.set(w,[]);grouped.get(w).push([a,v-base(w,a,boat)])}
 const rows=[[20,[[0,0],[180,0]]]];
 for(const [w,arr] of grouped){
   let points=[];
   // When the original table already has an observation at the selected wind,
   // keep those grid nodes unmodified unless superseded by a new observation.
   if(w===25||w===30)points=gridAngles.map(a=>[a,0]);
   else{
     // Sparse 34/35 kn samples: conservative local extrapolation. A broader
     // correction for downwind speed is an estimate, not observed data.
     const sorted=arr.slice().sort((a,b)=>a[0]-b[0]);
     const up=sorted.filter(([a])=>a<80),down=sorted.filter(([a])=>a>=80);
     const last=sorted.at(-1);
     if(!up.length)points.push([Math.max(boat.dead,Math.min(90,sorted[0][0]-30)),0]);
     else if(down.length&&down[0][0]-up.at(-1)[0]>80)points.push([90,0]);
     if(last[0]<180)points.push([180,last[1]*.65]);
   }
   points.push([boat.dead,0],[0,0]);
   for(const p of arr){points=points.filter(q=>q[0]!==p[0]);points.push(p)}
   points.sort((a,b)=>a[0]-b[0]);
   // Build a small interpolation cache of this independent correction curve.
   // Known peak/VMG measurements constrain unrealistic overshoot, with a tiny
   // taper away from the observed optimum to avoid flat numerical plateaus.
   const envelope=envelopes[name][w],curve=[];
   const pts=observations[name].filter(p=>p[0]===w).map(p=>[p[1],p[2]]).sort((a,b)=>a[0]-b[0]);
   for(let a=0;a<=180;a++){
     const raw=base(w,a,boat);
     let v=Math.max(0,raw+valueAt(points,a));
     if(w>30){
       // Close measured points support direct speed interpolation rather than
       // preserving curvature from the coarser original model.
       for(let j=1;j<pts.length;j++)if(a>=pts[j-1][0]&&a<=pts[j][0]&&pts[j][0]-pts[j-1][0]<=35){v=valueAt([pts[j-1],pts[j]],a);break}
     }
     if(a>boat.dead){
       const [topA,topV]=envelope.top;
       v=Math.min(v,topV*(1-.00005*Math.abs(a-topA)));
       const bound=a<90?envelope.up:envelope.down,cos=Math.abs(Math.cos(a*Math.PI/180));
       if(bound&&cos>1e-5){
         const [optA,optV]=bound,vmg=optV*Math.abs(Math.cos(optA*Math.PI/180));
         v=Math.min(v,vmg*(1-.0001*Math.abs(a-optA))/cos);
       }
     }else v=0;
     curve.push([a,v-raw]);
   }
   rows.push([w,curve]);
 }
 rows.push([40,[[0,0],[180,0]]]);return rows.sort((a,b)=>a[0]-b[0]);
}
export function calibratedGlobalSpeed(w,a,boat,base){
 const v=base(w,a,boat);
 if(!observations[boat.name]||w<=20||w>=40||a<=boat.dead)return v;
 let rows=memo.get(boat.name);if(!rows){rows=makeProfile(boat.name,base,boat);memo.set(boat.name,rows)}
 let i=1;while(rows[i][0]<w)i++;
 const [lo,l]=rows[i-1],[hi,h]=rows[i];
 return Math.max(0,Math.min(boat.max,v+lerp(valueAt(l,a),valueAt(h,a),(w-lo)/(hi-lo))));
}

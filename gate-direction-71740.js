// Course-specific directions for the verified Friday Race S1 gates. A gate
// line has two sides; the Cape Agulhas/Algoa/Wild Coast/Durban course goes
// from the negative to the positive signed side of the listed A->B order.
// Do not guess directions for races without a confirmed course definition.
const friday=[[-35.22,19.88,-35.48,20.12],[-34.45,25.75,-34.75,25.85],[-32.33,29.33,-32.57,29.57],[-30,31.38,-30.2,31.62]];
const normLon=x=>((x+180)%360+360)%360-180;
const near=(p,lat,lon)=>p&&Math.abs(p.lat-lat)<.004&&Math.abs(normLon(p.lon-lon))<.004;
export function directedTargets(targets){return targets.map(g=>{
 if(g?.type!=='gate')return g;
 for(const [a,b,c,d] of friday){
  if(near(g.a,a,b)&&near(g.b,c,d))return {...g,approachSide:-1};
  if(near(g.a,c,d)&&near(g.b,a,b))return {...g,approachSide:1};
 }return g;
});}
export function sideNM(g,p){
 const c=Math.max(.02,Math.cos((g.a.lat+g.b.lat)*Math.PI/360));
 const x=normLon(g.b.lon-g.a.lon)*c,y=g.b.lat-g.a.lat;
 return 60*(x*(p.lat-g.a.lat)-y*normLon(p.lon-g.a.lon)*c)/Math.max(1e-12,Math.hypot(x,y));
}
// A small physical clearance from either buoy prevents clipping an endpoint.
export function gateMarginAllowed(g,p){
 if(!g.approachSide)return true;
 const c=Math.max(.02,Math.cos((g.a.lat+g.b.lat)*Math.PI/360)),x=normLon(g.b.lon-g.a.lon)*c,y=g.b.lat-g.a.lat,dx=normLon(p.lon-g.a.lon)*c,dy=p.lat-g.a.lat;
 const width=60*Math.hypot(x,y),f=(dx*x+dy*y)/Math.max(1e-20,x*x+y*y);
 return Math.min(f,1-f)*width>=Math.min(.03,width*.1)-1e-7;
}
export function directionAllowed(p,q,g){
 if(!g.approachSide)return true;
 return sideNM(g,p)*g.approachSide>1e-8&&sideNM(g,q)*g.approachSide<=1e-8;
}
// Demand actual movement across the line, not merely a geometric touch.
// Intermediate gates need 0.02 NM on the exit side before returning.
export function checkGateDirections(result,targets){
 const gates=directedTargets(targets),path=result?.path||[];if(!gates.some(g=>g.approachSide))return {ok:true,checked:0};
 let checked=0;
 for(let i=1;i<path.length;i++){
  const p=path[i],g=gates[p.leg];if(!p.finished||!g?.approachSide)continue;
  if(!gateMarginAllowed(g,p))return {ok:false,checked,index:i,leg:p.leg,reason:'Gate '+(p.leg+1)+': prolaz preblizu kraja linije.'};
  const approach=g.approachSide;let prev=i-1;
  while(prev>0&&Math.abs(sideNM(g,path[prev]))<1e-7)prev--;
  if(sideNM(g,path[prev])*approach<=1e-7)return {ok:false,checked,index:i,leg:p.leg,reason:'Gate '+(p.leg+1)+': prilaz s pogrešne strane.'};
  if(p.leg<gates.length-1){
   let exit=false;for(let j=i+1;j<path.length;j++){
    const side=sideNM(g,path[j])*approach;
    if(side>1e-7)break;
    if(side<=-.02){exit=true;break;}
    if(path[j].finished)break;
   }
   if(!exit)return {ok:false,checked,index:i,leg:p.leg,reason:'Gate '+(p.leg+1)+': putanja dodiruje liniju bez potvrđenog izlaska.'};
  }
  checked++;
 }
 return {ok:true,checked};
}

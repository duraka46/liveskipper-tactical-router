// Obstacle-aware distance field for recovery searches. The graph provides
// ranking only; every actual sailing step still uses the exact land mask
// and real weather/polars. No synthetic marks or forced waypoint crossings.
import {distance,lonNorm,gatePoint,targetPosition} from './core-71750.js';

class Heap{
 constructor(){this.a=[];}
 push(q){const a=this.a;let i=a.length;a.push(q);while(i){const p=(i-1)>>1;if(a[p][0]<=q[0])break;a[i]=a[p];i=p;}a[i]=q;}
 pop(){const a=this.a,r=a[0],q=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[c][0]>=q[0])break;a[i]=a[c];i=c;}a[i]=q;}return r;}
}
const DIR=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1],[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[1,-2],[-1,2],[1,2]];
export async function makeCoastalGuide(start,goal,land,{spacing=4,padding=70,cancel=()=>false}={}){
 const aims=goal.type==='gate'?Array.from({length:11},(_,i)=>gatePoint(goal,i/10)):[goal];
 const mid=aims[Math.floor(aims.length/2)],cos=Math.max(.15,Math.cos((mid.lat+start.lat)*Math.PI/360));
 const xy=p=>[lonNorm(p.lon-mid.lon)*60*cos,(p.lat-mid.lat)*60];
 const all=[start,...aims].map(xy);
 const left=Math.floor((Math.min(...all.map(x=>x[0]))-padding)/spacing)*spacing;
 const bottom=Math.floor((Math.min(...all.map(x=>x[1]))-padding)/spacing)*spacing;
 const nx=Math.ceil((Math.max(...all.map(x=>x[0]))+padding-left)/spacing)+1,ny=Math.ceil((Math.max(...all.map(x=>x[1]))+padding-bottom)/spacing)+1;
 const size=nx*ny;if(!land||size>45000||nx<2||ny<2)return null;
 const points=Array.from({length:size},(_,i)=>({lat:mid.lat+(bottom+Math.floor(i/nx)*spacing)/60,lon:lonNorm(mid.lon+(left+i%nx*spacing)/(60*cos))}));
 const costs=new Float64Array(size);costs.fill(Infinity);const water=new Uint8Array(size),q=new Heap();
 for(let i=0;i<size;i++){if(cancel())return null;const p=points[i];water[i]=Math.abs(p.lat)<89.5&&!land.point(p)?1:0;}
 // Seed only nodes with an actual unobstructed connection to a real mark.
 for(let i=0;i<size;i++)if(water[i]){
  let best=Infinity;for(const a of aims){const d=distance(points[i],a);if(d<=spacing*3&&d<best&&!land.segment(points[i],a))best=d;}
  if(Number.isFinite(best)){costs[i]=best;q.push([best,i]);}
 }
 let visited=0;while(q.a.length){
  if(cancel())return null;const [d,i]=q.pop();if(d!==costs[i])continue;
  const x=i%nx,y=Math.floor(i/nx);
  for(const [dx,dy] of DIR){const xx=x+dx,yy=y+dy;if(xx<0||xx>=nx||yy<0||yy>=ny)continue;const j=yy*nx+xx;
   if(!water[j])continue;const length=distance(points[i],points[j]),v=d+length;
   if(v>=costs[j]||land.segment(points[i],points[j]))continue;costs[j]=v;q.push([v,j]);}
  if(++visited%512===0)await new Promise(r=>setTimeout(r,0));
 }
 if(!visited)return null;
 function guide(p){
  const [x,y]=xy(p),ix=Math.floor((x-left)/spacing),iy=Math.floor((y-bottom)/spacing);
  const direct=distance(p,targetPosition(p,goal));
  if(ix<0||iy<0||ix>=nx-1||iy>=ny-1)return {remaining:direct+padding*2,aim:targetPosition(p,goal)};
  // Avoid a false shortcut across an island: only use graph nodes visible
  // from the actual sailing position. Try nearby cells, then expand once.
  let score=Infinity,aim=null;
  for(let radius=1;radius<=3;radius+=2){
   for(let yy=Math.max(0,iy-radius+1);yy<=Math.min(ny-1,iy+radius);yy++)
   for(let xx=Math.max(0,ix-radius+1);xx<=Math.min(nx-1,ix+radius);xx++){
    const i=yy*nx+xx;if(!Number.isFinite(costs[i]))continue;const a=points[i],v=costs[i]+distance(p,a);
    if(v<score&&!land.segment(p,a)){score=v;aim=a;}
   }
   if(aim)break;
  }
  // Straight-to-gate remains available whenever the grid is unnecessary.
  if(direct<=score&&direct<spacing*4){const a=targetPosition(p,goal);if(!land.segment(p,a))return {remaining:direct,aim:a};}
  return {remaining:Math.max(direct,score===Infinity?direct+padding*3:score),aim:aim??targetPosition(p,goal)};
 }
 return guide;
}

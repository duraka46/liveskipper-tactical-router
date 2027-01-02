// Nearest drawn segment, in CSS pixels. Skip map-wrap seams.
export function nearestSegment(path,project,x,y,maxDistance=12,maxJump=Infinity){
  let best=null, limit=maxDistance*maxDistance;
  for(let i=1;i<path.length;i++){
    const [ax,ay]=project(path[i-1]),[bx,by]=project(path[i]);
    if(Math.abs(bx-ax)>maxJump)continue;
    const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy;
    if(!d2)continue;
    const fraction=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/d2));
    const px=ax+fraction*dx,py=ay+fraction*dy,d=(x-px)**2+(y-py)**2;
    if(d<=limit){limit=d;best={index:i,fraction,x:px,y:py,from:path[i-1],to:path[i],time:path[i-1].time+fraction*(path[i].time-path[i-1].time)}}
  }
  return best;
}

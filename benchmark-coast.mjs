import {synthetic,run} from './fine-fixtures.mjs';
function circleIsland(lat,lon,r){
 return {segment(a,b){const x=b.lon-a.lon,y=b.lat-a.lat,q=Math.max(0,Math.min(1,((lon-a.lon)*x+(lat-a.lat)*y)/Math.max(x*x+y*y,1e-20)));return Math.hypot(a.lon+q*x-lon,a.lat+q*y-lat)<=r;}};
}
let j=synthetic('class40','shift');j.label='class40/shift artificial island plus narrow exit';
j.opts.land=circleIsland(.035,.65,.065);
j.opts.targets[1]={...j.opts.targets[1],a:{...j.opts.targets[1].a,lat:.15},b:{...j.opts.targets[1].b,lat:.21}};
console.log(JSON.stringify(await run(j)));

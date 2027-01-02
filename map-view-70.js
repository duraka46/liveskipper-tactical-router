import {R,clamp,lonNorm} from './core-70.js';
export const MIN_SCALE=2.2,MAX_SCALE=22000;
export function zoomView(center,scale,factor,width,height,x=width/2,y=height/2){
 const next=clamp(scale*factor,MIN_SCALE,MAX_SCALE);
 if(next===scale)return {center,scale};
 const lat=clamp(center.lat+(height/2-y)*(1/scale-1/next),-85,85);
 const anchorLon=center.lon+(x-width/2)/(scale*Math.cos(center.lat*R));
 const lon=lonNorm(anchorLon-(x-width/2)/(next*Math.cos(lat*R)));
 return {center:{lat,lon},scale:next};
}
export function gridSpacing(scale){
 const target=100/scale,exp=10**Math.floor(Math.log10(target));
 return ([1,2,5,10].find(v=>v*exp>=target)||10)*exp;
}
export function visibleGrid(center,scale,width,height){
 const step=gridSpacing(scale),halfX=Math.min(180,width/2/(scale*Math.cos(center.lat*R))),halfY=height/2/scale;
 const values=(lo,hi)=>Array.from({length:Math.max(0,Math.floor(hi/step+1e-8)-Math.ceil(lo/step-1e-8)+1)},(_,i)=>(Math.ceil(lo/step-1e-8)+i)*step);
 return {step,lons:values(center.lon-halfX,center.lon+halfX).map(lonNorm),lats:values(Math.max(-90,center.lat-halfY),Math.min(90,center.lat+halfY))};
}
export function gridLabel(value,step,isLat){
 const decimals=Math.max(0,Math.ceil(-Math.log10(step)-1e-9));
 return Math.abs(value).toFixed(decimals)+'°'+(isLat?(value<0?'S':'N'):(value<0?'W':'E'));
}
export function scaleBar(scale){
 const nmPerPixel=60/scale,baseNM=100*nmPerPixel,exp=10**Math.floor(Math.log10(baseNM)),n=[1,2,5,10].find(v=>v*exp>=baseNM/2)||10,barNM=n*exp;
 return {width:barNM/nmPerPixel,label:barNM<1?Math.round(barNM*1852)+' m':Number(barNM.toPrecision(3))+' NM'};
}

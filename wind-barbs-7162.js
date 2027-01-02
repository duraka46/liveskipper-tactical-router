// Display only. The barbs use the same TWS (knots) and TWD (direction FROM)
// returned by the existing forecast interpolation, never feed back into routing.
export function barbParts(tws){
 if(!Number.isFinite(tws)||tws<0)return null;
 const rounded=Math.round(tws/5)*5,flags=Math.floor(rounded/50),full=Math.floor(rounded%50/10),half=rounded%10===5;
 return {rounded,flags,full,half};
}
export function drawWindBarb(ctx,x,y,tws,twd,southern=false){
 const parts=barbParts(tws);if(!parts||!Number.isFinite(twd))return;
 const {rounded,flags,full,half}=parts;
 ctx.save();ctx.translate(x,y);ctx.rotate(twd*Math.PI/180);ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();
 if(!rounded){ctx.arc(0,0,3.8,0,Math.PI*2)}else{
  const side=southern?-1:1,span=Math.max(26,flags*6+full*4+(half?6:0)+8),tip=-span/2;
  // The staff extends toward the source of the wind. A northerly wind points up.
  ctx.moveTo(0,span/2);ctx.lineTo(0,tip);
  let pos=tip;
  for(let i=0;i<flags;i++){ctx.moveTo(0,pos);ctx.lineTo(side*10,pos+5.5);ctx.lineTo(0,pos+5.5);ctx.closePath();pos+=6;}
  for(let i=0;i<full;i++){ctx.moveTo(0,pos);ctx.lineTo(side*10,pos+5);pos+=4;}
  if(half){if(!flags&&!full)pos+=4;ctx.moveTo(0,pos);ctx.lineTo(side*5,pos+2.5);}
 }
 // Contrasting outline remains visible on both light and dark wind colours.
 ctx.strokeStyle='#112633b8';ctx.lineWidth=3.1;ctx.stroke();
 ctx.strokeStyle='#effbf7';ctx.lineWidth=1.35;ctx.stroke();
 if(flags){ctx.fillStyle='#effbf7';ctx.fill();}
 ctx.restore();
}

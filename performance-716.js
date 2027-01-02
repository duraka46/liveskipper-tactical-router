import {distance,bearing,move,norm,lonNorm,diff,speed,integrateLeg,integrateCommand,signedTWA} from './core-716.js';
export function correctedWind(w,c={}){if(!w)return null;return {...w,tws:Math.max(0,w.tws*(c.windFactor??1)),twd:norm(w.twd+(c.windOffset??0))}}
export function nightSearch(start,goal,minutes,wind,boat,land){
 let w=wind(start.lat,start.lon,start.time);if(!w)return [];
 let out=[];
 for(let mode of (boat.sail==='auto'?['HDG']:['HDG','TWA']))for(let h=0;h<360;h+=3){
 let signed=Math.round(signedTWA(h,w.twd)),z=integrateCommand(start,{mode,h,signed},minutes,wind,boat,land);
 if(z)out.push({mode,heading:h,twa:signed,end:z,remaining:distance(z,goal)});
 }
 return (boat.sail==='auto'?['HDG']:['HDG','TWA']).map(m=>out.filter(x=>x.mode===m).sort((a,b)=>a.remaining-b.remaining)[0]).filter(Boolean)
}
export function opponentEstimate(history){let b=history.at(-1),a=history.at(-2);if(!a||!b||b.time<=a.time)return null;let hours=(b.time-a.time)/3600000;return {heading:bearing(a,b),speed:distance(a,b)/hours}}

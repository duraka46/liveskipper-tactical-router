import {lonNorm,diff,clamp,signedTWA} from './core-73.js';
import {sameDisplayedCommand as sameCommand,displayedHeading,displayedTwa} from './commands-7177.js';
export function routeStats(path){
 if(path.length<2)return null;let hours=0,bsp=0,tws=0,maxBsp=0,maxTws=0,minBsp=Infinity,minTws=Infinity,tacks=0,gybes=0,changes=0,up=0,down=0,reach=0,prev;
 for(let i=1;i<path.length;i++){let p=path[i],h=(p.time-path[i-1].time)/3600000;if(h<=0)continue;hours+=h;bsp+=p.bsp*h;tws+=p.tws*h;maxBsp=Math.max(maxBsp,p.bsp);maxTws=Math.max(maxTws,p.tws);minBsp=Math.min(minBsp,p.bsp);minTws=Math.min(minTws,p.tws);
 if(p.twa<=60)up+=h;else if(p.twa>=120)down+=h;else reach+=h;
 if(prev&&!sameCommand(prev,p)){const kind=commandChange(prev,p);if(kind==='Tack')tacks++;if(kind==='Gybe')gybes++;changes++}prev=p;}
 return {hours,avgBsp:hours?bsp/hours:0,avgTws:hours?tws/hours:0,maxBsp,maxTws,minBsp,minTws,tacks,gybes,changes,up:hours?up/hours:0,reach:hours?reach/hours:0,down:hours?down/hours:0};
}
export function speedColor(speed,max){let t=clamp(speed/Math.max(1,max),0,1);const stops=[[70,124,236],[45,205,225],[82,229,152],[251,193,78],[253,108,97]];let n=t*(stops.length-1),i=Math.min(stops.length-2,Math.floor(n)),f=n-i;return 'rgb('+stops[i].map((v,j)=>Math.round(v+(stops[i+1][j]-v)*f)).join(',')+')'}
export function profileIndex(path,t){if(path.length<2)return -1;let lo=1,hi=path.length-1;while(lo<hi){let m=(lo+hi)>>1;if(path[m].time<=t)lo=m+1;else hi=m}return lo}

// The only instructions sent to the player: hold a signed TWA or an HDG.
// A forecast wind shift is not itself a new manual control command.
export function commandChange(prev,p){
 if(!prev)return 'Polazak';if(sameCommand(prev,p))return 'Drži naredbu';
 const side=signedTWA(p.actualHdg??p.hdg,p.twd),old=signedTWA(prev.actualHdg??prev.hdg,p.twd);
 if(Math.sign(side)!==Math.sign(old)&&Math.abs(side)>1&&Math.abs(old)>1){if(Math.abs(side)<100&&Math.abs(old)<100)return 'Tack';if(Math.abs(side)>90&&Math.abs(old)>90)return 'Gybe';}
 return 'Promjena naredbe';
}
export function commandEnd(path,i){let j=i;while(j+1<path.length&&sameCommand(path[i],path[j+1]))j++;return j}
export function commandLabel(p){return p.mode==='TWA'?'TWA '+Math.abs(Math.round(p.signed))+'° '+(p.signed<0?'Port':'Starboard'):'HDG '+displayedHeading(p.hdg)+'°'}
export function headingLabel(p){return displayedHeading(p.mode==='TWA'?(p.actualHdg??p.hdg):p.hdg)+'°'+(p.mode==='TWA'?' (prog.)':'');}

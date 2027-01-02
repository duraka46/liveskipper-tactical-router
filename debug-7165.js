import {lonNorm,clamp,weather} from './core-7165.js';
// Compact snapshot of original forecast bytes around the route/gates. Keeps
// the exact grid values and time steps, not rounded screenshot wind values.
export function routeDiagnostic({manifest,frames,options,calibration,result,gateForecast},padding=4){
 const g=manifest.grid,path=result.path,marks=[...options.targets,...(options.markSettings||[])].flatMap(p=>p.type==='gate'?[p.a,p.b]:[p]).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)),ps=[...path,...marks],ref=path[0].lon,xs=ps.map(p=>ref+lonNorm(p.lon-ref)),ys=ps.map(p=>p.lat);
 const rowStart=clamp(Math.floor((Math.max(...ys)+padding-g.lat0)/g.dlat),0,g.height-1),rowEnd=clamp(Math.ceil((Math.min(...ys)-padding-g.lat0)/g.dlat),0,g.height-1);
 let colStart=Math.floor((Math.min(...xs)-padding-g.lon0)/g.dlon),colEnd=Math.ceil((Math.max(...xs)+padding-g.lon0)/g.dlon);if(colEnd-colStart+1>g.width){colStart=0;colEnd=g.width-1;}
 const cols=Array.from({length:colEnd-colStart+1},(_,i)=>((colStart+i)%g.width+g.width)%g.width),rows=Array.from({length:rowEnd-rowStart+1},(_,i)=>rowStart+i),len=rows.length*cols.length*2;
 const encode=bytes=>{let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(str)};
 const crop=frames.map(f=>{let bytes=new Uint8Array(len),k=0;for(let y of rows)for(let x of cols){let i=(y*g.width+x)*2;bytes[k++]=f[i];bytes[k++]=f[i+1];}return encode(bytes)});
 return {version:'7.16.5',forecast:manifest,routeForecast:gateForecast,options,calibration,crop:{rows,cols,frames:crop},result:{partial:!!result.partial,completedLegs:result.completedLegs,remaining:result.remaining,stopReason:result.stopReason,precision:result.precision,tacticalETA:result.tacticalETA,path}};
}
// Test/replay helper. Missing cells are never silently interpreted as calm.
export function diagnosticWind(data){const m=data.forecast,g=m.grid,{rows,cols,frames:crop}=data.crop,rr=new Set(rows),cc=new Set(cols),frames=crop.map(s=>{const b=Uint8Array.from(atob(s),x=>x.charCodeAt(0)),f=new Uint8Array(g.width*g.height*2);let k=0;for(let y of rows)for(let x of cols){const i=(y*g.width+x)*2;f[i]=b[k++];f[i+1]=b[k++];}return f;});return (lat,lon,t)=>{const y=clamp((lat-g.lat0)/g.dlat,0,g.height-1),x=((lon-g.lon0)/g.dlon%g.width+g.width)%g.width;if(!rr.has(Math.floor(y))||!rr.has(Math.min(g.height-1,Math.floor(y)+1))||!cc.has(Math.floor(x))||!cc.has((Math.floor(x)+1)%g.width))return null;return weather(m,frames,lat,lon,t)};}


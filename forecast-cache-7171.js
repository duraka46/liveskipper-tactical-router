// Up to two recent, read-only GFS snapshots, only used by Endurance.
import {validateManifest} from './core-7165.js';
const HOURS=3600000;
export function isSnapshot(s){try{const m=validateManifest(s.manifest);return Array.isArray(s.frames)&&s.frames.length===m.steps.length&&s.frames.every(f=>f instanceof Uint8Array&&f.length===m.encoding.raw_byte_length)&&Number.isFinite(Date.parse(m.published_at));}catch{return false;}}
const run=s=>Date.parse(s.manifest.init_time);
export function mergeSnapshots(current,incoming){
 const byId=new Map();
 for(const s of [...(current||[]),...(incoming||[])])if(isSnapshot(s)){const id=s.manifest.run_id,old=byId.get(id);if(!old||Date.parse(s.manifest.published_at)>=Date.parse(old.manifest.published_at))byId.set(id,{manifest:s.manifest,frames:s.frames});}
 return [...byId.values()].sort((a,b)=>run(b)-run(a)).slice(0,2);
}
export function previousSnapshot(current,history){
 if(!isSnapshot(current))return null;
 return (history||[]).filter(isSnapshot).filter(s=>run(s)<run(current)&&run(current)-run(s)<=12*HOURS).sort((a,b)=>run(b)-run(a))[0]||null;
}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('ls-endurance-7171',1);r.onupgradeneeded=()=>r.result.createObjectStore('forecast');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function archiveSnapshots(...snapshots){
 let d;
 try{
  d=await db();return await new Promise((resolve,reject)=>{
   const tx=d.transaction('forecast','readwrite'),store=tx.objectStore('forecast'),q=store.get('cycles');let all=[];
   q.onsuccess=()=>{all=mergeSnapshots(q.result,snapshots);store.put(all,'cycles');};
   tx.oncomplete=()=>resolve(all);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 }catch{return [];}finally{d?.close();}
}

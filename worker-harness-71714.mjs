// Node harness for browser-style dedicated and nested workers. Test only.
import {Worker as NodeWorker,parentPort,workerData} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
globalThis.self={postMessage:m=>parentPort.postMessage(m)};
if(workerData.parallel){
 Object.defineProperty(globalThis,'navigator',{value:{hardwareConcurrency:4},configurable:true});
 globalThis.Worker=class {
  constructor(url){
   if(workerData.failChild)throw Error('Nested workers unavailable');
   this.child=new NodeWorker(new URL('./worker-harness-71714.mjs',import.meta.url),{workerData:{url:String(url),parallel:false}});
   this.child.on('message',data=>this.onmessage?.({data}));
   this.child.on('error',e=>this.onerror?.(e));
  }
  postMessage(m){this.child.postMessage(m);}
  terminate(){return this.child.terminate();}
 };
}
globalThis.fetch=async url=>{
 try{const data=await readFile(new URL(String(url),workerData.url));return {ok:true,json:async()=>JSON.parse(data.toString('utf8'))};}
 catch{return {ok:false,status:404};}
};
await import(workerData.url);
parentPort.on('message',data=>self.onmessage({data}));

import {boats} from './core-7165.js';
import {synthetic,historic,run} from './fine-fixtures.mjs';
const DIR=process.env.LS_HISTORICAL_DIR??'../../upload';
const args=process.argv.slice(2);
let jobs=[];
if(args[0]==='historical')jobs=[historic(`${DIR}/liveskipper-debug (1)(2).json`),historic(`${DIR}/liveskipper-debug (1)(3).json`)];
else for(const name of args.length?args:Object.keys(boats))for(const kind of ['steady','shift','storm','light'])jobs.push(synthetic(name,kind));
for(const j of jobs){try{console.log(JSON.stringify(await run(j)))}catch(e){console.log(JSON.stringify({label:j.label,error:String(e.stack??e)}))}}

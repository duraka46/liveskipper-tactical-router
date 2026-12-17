import {readFileSync} from 'node:fs';
import {checkedForecast,evaluateCalibration} from './calibration-718.mjs';
import {loadReference} from './reference-714.js';
const args=process.argv.slice(2);
if(args[0]==='--reference'){args.shift();await loadReference(readFileSync(args.shift()));}
if(args.length<2)throw Error('Usage: node evaluate-calibration-718.mjs [--reference local.wasm] measurements.json forecast1.json [forecast2.json ...]');
const samples=JSON.parse(readFileSync(args.shift(),'utf8'));
const forecasts=args.map(p=>checkedForecast(JSON.parse(readFileSync(p,'utf8'))));
console.log(JSON.stringify(evaluateCalibration(samples,forecasts),null,2));

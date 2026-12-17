import fs from 'node:fs';
import {loadReference,hasReference} from './reference-714.js';
const argv=process.argv.slice(2),file=argv.shift();
if(!file)throw Error('Provide user-supplied reference WASM path');
await loadReference(fs.readFileSync(file));
if(!hasReference())throw Error('Reference failed');
process.argv=[process.argv[0],process.argv[1],...argv];
console.error('Validated optional reference loaded');
await import('./benchmark-fine.mjs');

import assert from 'node:assert/strict';
import {barbParts,drawWindBarb} from './wind-barbs-7162.js';
for(const [speed,rounded,flags,full,half] of [[0,0,0,0,false],[2.49,0,0,0,false],[2.5,5,0,0,true],[5,5,0,0,true],[10,10,0,1,false],[15,15,0,1,true],[25.4,25,0,2,true],[47.4,45,0,4,true],[47.5,50,1,0,false],[65,65,1,1,true],[105,105,2,0,true]])assert.deepEqual(barbParts(speed),{rounded,flags,full,half});
for(const speed of [NaN,Infinity,-1])assert.equal(barbParts(speed),null);
// Check the actual geometry: wind-from direction, flag shape and southern mirroring.
function recordingContext(){const calls=[];return {calls,ctx:Object.fromEntries(['save','restore','translate','rotate','beginPath','arc','moveTo','lineTo','closePath','stroke','fill'].map(name=>[name,(...args)=>calls.push([name,...args])]))};}
let a=recordingContext();drawWindBarb(a.ctx,30,30,25,0);assert.deepEqual(a.calls.find(c=>c[0]==='rotate'),['rotate',0]);assert.deepEqual(a.calls.filter(c=>c[0]==='lineTo').map(c=>c[1]),[0,10,10,5]);assert.ok(!a.calls.some(c=>c[0]==='fill'));
let b=recordingContext();drawWindBarb(b.ctx,30,30,65,90);assert.equal(b.calls.find(c=>c[0]==='rotate')[1],Math.PI/2);assert.equal(b.calls.filter(c=>c[0]==='closePath').length,1);assert.equal(b.calls.filter(c=>c[0]==='fill').length,1);
let s=recordingContext();drawWindBarb(s.ctx,30,30,25,180,true);assert.deepEqual(s.calls.filter(c=>c[0]==='lineTo').map(c=>c[1]),[0,-10,-10,-5]);
let calm=recordingContext();drawWindBarb(calm.ctx,30,30,0,0);assert.equal(calm.calls.filter(c=>c[0]==='arc').length,1);
console.log('PASS: calm, thresholds, 5/10/50-knot glyphs, directions, filled flags, southern hemisphere.');
// Exercise the actual animation controller without a browser/GFS server.
import fs from 'node:fs';import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app-7162.js',import.meta.url),'utf8'),previous=fs.readFileSync(new URL('./app-7161.js',import.meta.url),'utf8');
const routing=s=>s.slice(s.indexOf("$('calculate').onclick=async()=>"),s.indexOf("$('export').onclick="));assert.equal(routing(app),routing(previous));
const controls={windToggle:{checked:true},barbsToggle:{checked:false}},canvas={width:10,height:10,hidden:false},jobs=new Map();let sequence=0,clears=0;
const sandbox=vm.createContext({$:id=>controls[id],particleCanvas:canvas,particleCtx:{clearRect(){clears++}},requestAnimationFrame:fn=>{jobs.set(++sequence,fn);return sequence},cancelAnimationFrame:id=>jobs.delete(id),animateParticles:()=>{}});
vm.runInContext('let particleFrame=null, particleKey="old";'+app.slice(app.indexOf('function particlesEnabled()'),app.indexOf('function animateParticles(t)')),sandbox);
vm.runInContext('syncParticleAnimation();syncParticleAnimation()',sandbox);assert.equal(jobs.size,1);assert.equal(canvas.hidden,false);
controls.barbsToggle.checked=true;vm.runInContext('syncParticleAnimation()',sandbox);assert.equal(jobs.size,0);assert.equal(canvas.hidden,true);assert.equal(clears,1);assert.equal(vm.runInContext('particleKey',sandbox),'');
controls.barbsToggle.checked=false;vm.runInContext('syncParticleAnimation()',sandbox);assert.equal(jobs.size,1);assert.equal(canvas.hidden,false);
controls.windToggle.checked=false;vm.runInContext('syncParticleAnimation()',sandbox);assert.equal(jobs.size,0);assert.equal(canvas.hidden,true);
const migration=app.match(/if\(typeof savedRace\.fields\?\.barbsToggle[^;]+;/)[0];for(const [fields,want] of [[{particlesToggle:false},true],[{particlesToggle:true},false],[{particlesToggle:false,barbsToggle:false},false]]){const el={checked:false};vm.runInNewContext(migration,{savedRace:{fields},$:()=>el});assert.equal(el.checked,want)}
assert.ok(app.match(/const raceFields=\[[^\]]+'barbsToggle'/));assert.ok(app.includes("physicsVersion:716"));
console.log('PASS: same route calculation code, one animation loop, immediate clearing, resume, wind-off and older snapshot migration.');

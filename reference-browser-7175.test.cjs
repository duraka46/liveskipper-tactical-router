const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({acceptDownloads:true});
 const errors=[];
 const t=Date.now()-3600000, init=new Date(t).toISOString(),run='2026121700',published=init;
 const grid={width:720,height:361,lat0:90,lon0:-180,dlat:-.5,dlon:.5,wrap_longitude:true},encoding={format:'uint8_interleaved_uv',unit:'m/s',scale:.3,offset:128,raw_byte_length:720*361*2};
 const manifest={run_id:run,published_at:published,init_time:init,grid,encoding,steps:[0,3,6,9,12,24].map(hour=>({hour,valid_time:new Date(t+hour*3600000).toISOString(),path:'synthetic-'+hour+'.bin'}))};
 const uv=Buffer.alloc(encoding.raw_byte_length);for(let i=0;i<uv.length;i+=2){uv[i]=128;uv[i+1]=85}
 await context.route('https://storage.googleapis.com/liveskipper-data/forecast/**',async r=>{
  const u=r.request().url();
  if(u.endsWith('latest.json'))return r.fulfill({json:{run_id:run,published_at:published,steps_count:manifest.steps.length,manifest_url:'manifest.json'}});
  if(u.endsWith('manifest.json'))return r.fulfill({json:manifest});
  return r.fulfill({body:uv,contentType:'application/octet-stream'});
 });
 const open=async race=>{const p=await context.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.goto('http://127.0.0.1:8766/race-7175-main.html?race='+race);await p.waitForFunction(()=>document.querySelector('#weatherStatus').classList.contains('ok'));return p;};
 const has=async(p,text)=>p.waitForFunction(text=>document.querySelector('#polarModelStatus').textContent.includes(text),text);
 const a=await open('test-a');await has(a,'nije učitan');assert.ok(await a.locator('#calculate').isDisabled());
 const b=await open('test-b');await has(b,'nije učitan');assert.ok(await b.locator('#calculate').isDisabled());
 await a.locator('#referenceFile').setInputFiles(path.resolve(process.argv[2]));await has(a,'spremljen');await has(b,'automatski učitan');assert.ok(await a.locator('#calculate').isEnabled());assert.ok(await b.locator('#calculate').isEnabled());
 const c=await open('test-c');await has(c,'automatski učitan');assert.ok(await c.locator('#calculate').isEnabled());
 await c.reload();await has(c,'automatski učitan');await c.waitForFunction(()=>!document.querySelector('#calculate').disabled);
 // Upload invalid input in one tab. It must not be possible to calculate with stale/estimated data.
 await c.locator('#referenceFile').setInputFiles({name:'invalid.wasm',mimeType:'application/wasm',buffer:Buffer.from('bad')});await has(c,'nije spreman');assert.ok(await c.locator('#calculate').isDisabled());
 assert.ok(await b.locator('#calculate').isEnabled());
 await c.reload();await has(c,'automatski učitan');await c.waitForFunction(()=>!document.querySelector('#calculate').disabled);
 const routeResults=[];
 for(const strategy of ['race','endurance','adaptive']){
  await c.locator('#sLat').fill('40');await c.locator('#sLon').fill('-25');await c.locator('#points input').nth(0).fill('40.02');await c.locator('#points input').nth(1).fill('-24.97');
  await c.locator('#boat').selectOption('foilmax');await c.locator('#routeStrategy').selectOption(strategy);
  // Hidden settings drawer controls: update and dispatch the same change event.
  await c.evaluate(()=>{for(const [id,value] of [['quality','fast'],['step','5'],['horizon','24']]){let el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('change'))}const avoid=document.getElementById('avoid');avoid.checked=false;avoid.dispatchEvent(new Event('change'));});
  await c.locator('#calculate').click();
  await c.waitForFunction(()=>!document.querySelector('#calculate').disabled&&document.querySelector('#cancel').hidden,{},{timeout:90000});
  const progress=await c.locator('#progress').innerText(),disabled=await c.locator('#debugExport').isDisabled();
  assert.ok(progress.includes('Najbolja pronađena ruta'),progress);
  // Browser export proves the actual calculated route is tagged WASM-only.
  const downloadP=c.waitForEvent('download');await c.locator('#debugExport').evaluate(e=>e.click());const download=await downloadP;const d=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(d.physics.polarModel,'wasm');assert.equal(d.physics.referenceActive,true);assert.ok(d.result.path.length>1);assert.equal(d.result.partial,false);
  routeResults.push({strategy,points:d.result.path.length,model:d.physics.polarModel});
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({browser:'Chromium',tabs:3,missing:'blocked',shared:'auto loaded',reload:'auto loaded',badFile:'blocked',routeResults,result:'PASS'}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

import assert from 'node:assert/strict';
import {generateEnduranceDirect} from './endurance-candidates-7171.js';
import {searchStrategicRoutes,fastestStrategic} from './strategic-search-7173.js';
import {selectEnduranceRoute as stable} from './endurance-select-7174.js';
import {selectEnduranceRoute as fine} from './endurance-select-718-integrated.js';
import {makeRouteReference} from './route-compare-7168.js';
import {steeringMetrics} from './precision-716.js';
import {synthetic,historic} from './fine-fixtures.mjs';
let cases=process.argv.length>2?process.argv.slice(2).map(s=>synthetic(...s.split('/'))):[synthetic('class40','shift'),synthetic('mod70','storm'),synthetic('vor65','steady'),synthetic('foilmax','storm'),historic(`${process.env.LS_HISTORICAL_DIR??'../../upload'}/liveskipper-debug (1)(3).json`)];
for(const {label,opts,scenarios} of cases) {
 try{
  const ds=await generateEnduranceDirect(opts);if(!ds.length){console.log(JSON.stringify({label,skip:'no direct route'}));continue;}
  const scan=await searchStrategicRoutes(ds[0].result,opts),race=fastestStrategic(ds[0].result,scan),before=JSON.stringify(race);
  const alternatives=ds.slice(1,3).map(c=>c.result);
  for(const adaptive of [false,true]){
   const rs=[];for(const [id,fn] of [['stable',stable],['fine-integrated',fine]]){
    const t=performance.now(),r=await fn(race,alternatives,opts,scenarios,{adaptive,strategicScan:scan}),ms=Math.round(performance.now()-t);
    assert.equal(JSON.stringify(race),before);assert.ok(makeRouteReference(r.result,opts.targets));
    const m=r.metadata??{},row=m.rows?.find(x=>x.id===m.selectedId);
    rs.push({id,ok:r.ok,reason:r.reason,ms,selected:m.selectedId,currentETA:r.result.path.at(-1).time,rows:row?.scenarios?.map(s=>({id:s.id,eta:s.eta,gateTimes:s.gateTimes})),commands:steeringMetrics(r.result.path),neighborhood:m.neighborhoodTested,fineTested:m.fineTested??0,fineAccepted:m.fineAccepted??0,mode:m.mode});
   }
   console.log(JSON.stringify({label,adaptive,strategicTrials:scan.tested,rs}));
  }
 }catch(e){console.log(JSON.stringify({label,error:String(e.stack??e)}))}
}

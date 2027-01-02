import {nightEligible,replayNightSeed} from './friday-night-challenger-71857.js';
import {NIGHT_BUDGET_SEED} from './friday-night-budget-seed-71858.js';
import {verifyFinal} from './fastest-eta-rank71754.js';
import {displayedGroups} from './commands-71750-rank71804.js';
import {routeRisk} from './core-71750.js';
const cutoff=Date.parse('2027-01-02T07:30:00Z');
export async function nightBudgetRoute(o,manifest,calibration={}){
 if(!nightEligible(o,manifest,calibration)||o.targets.length!==2||o.departure<NIGHT_BUDGET_SEED.source.time-300000||o.departure>=cutoff)return null;
 const origin={...o.start,time:o.departure,total:0};
 const fake={path:[origin],partial:false,commandAudit:{checked:true}};
 const r=replayNightSeed(fake,o,NIGHT_BUDGET_SEED);
 if(!r||r.partial||o.cancel?.())return null;
 const groups=displayedGroups(r.path),night=groups.filter(g=>g.start.time<cutoff);
 if(night.some(g=>g.mode!=='HDG')||night.length>11||!night.length)return null;
 const audit=await verifyFinal(r,o);
 if(!audit.checked||o.cancel?.())return null;
 return {...r,commandAudit:{...audit,scheduleVerified:true,scheduleMaxDriftNM:audit.maxDriftNM,adopted:true},gateAudit:audit.gateAudit,risk:routeRisk(r.path,o.wind,o.boat),nightBudget:{count:night.length-1,cutoff,forecast:manifest.run_id}};
}

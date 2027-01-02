// Preserve the production 7.17.62 solver, then challenge its fully audited
// incumbent with the independent background archive (no changed polars,
// search limits, gate/coast constraints, candidate ranking or steering).
import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71762-perf71855.js';
import {protectAlertHistory} from './route-memory-71766.js';
export async function finalizeExecutablePlan(seed,opts,config={}){return protectAlertHistory(await previousFinalize(seed,opts,config),opts,config);}
export async function improveVerifiedPlan(seed,opts,config={}){return protectAlertHistory(await previousImprove(seed,opts,config),opts,config);}

import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71850-regional.js';
import {safeMixedHolds} from './mixed-holds-71852.js';
export async function finalizeExecutablePlan(seed,o,c={}){return safeMixedHolds(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return safeMixedHolds(await previousImprove(seed,o,c),o,c);}

import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71848-perf71855.js';
import {safeMicroTactics} from './micro-tactics-71850.js';
export async function finalizeExecutablePlan(seed,o,c={}){return safeMicroTactics(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return safeMicroTactics(await previousImprove(seed,o,c),o,c);}

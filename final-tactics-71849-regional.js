import {finalizeExecutablePlan as previousFinalize,improveVerifiedPlan as previousImprove} from './final-tactics-71848-regional.js';
import {safeMicroTactics} from './micro-tactics-71849.js';
export async function finalizeExecutablePlan(seed,o,c={}){return safeMicroTactics(await previousFinalize(seed,o,c),o,c);}
export async function improveVerifiedPlan(seed,o,c={}){return safeMicroTactics(await previousImprove(seed,o,c),o,c);}

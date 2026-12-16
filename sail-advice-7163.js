import {speed} from './core-7161.js';

// Evaluate every named sail explicitly, including with the optional reference WASM.
export function bestSailForPoint(p, boat, tables) {
  if (!Number.isFinite(p?.tws) || !Number.isFinite(p?.twa) || !boat || !tables) return null;
  let best = null;
  for (const [name, polar] of Object.entries(tables)) {
    const v = speed(p.tws, p.twa, {...boat, polar, sail:name});
    if (Number.isFinite(v) && v > 0 && (!best || v > best.v)) best = {name,v};
  }
  return best;
}

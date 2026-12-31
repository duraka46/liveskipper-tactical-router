# 7.18.26 — Whale ocean corridor and physical gate approach

Xmas Whale only. Keep the existing WASM, wind interpolation, TWA integration,
directional gate policy and land masks. Other classes continue using their
previous worker implementations.

- For long gate legs (at least 1,200 NM), use broad rotated ocean bands,
  including the 30-minute, -12-degree search with 14-degree cross-track width
  and a deterministic 300-state cap. Keep an independent second corridor.
- If the exact saved locked-TWA schedule still audits against the current
  forecast, challenge the final leg from its actual prior gate exit as well
  as from the newly optimized gate exit. Preserve the faster fully audited
  complete route, including an exact complete incumbent. If only partial
  candidates survive, retain the best verified partial route.
- Reopen a near-finish partial schedule at a true maneuver boundary; replay
  the resulting tail and audit the complete course. No fabricated future
  wind, artificial gate snap, or HDG command.
- For a short final opposite-tack hook at the directed Galapagos gate, try
  direct locked-TWA arrivals and coordinated timing changes, before polishing
  the actual gate crossing. Retain the existing pole clearance and
  north-side approach rules. No gate or waypoint geometry changes.
- A 168-hour Whale request may continue up to 36 additional hours, but
  never outside the forecast. Shorter horizons, all other classes, and
  the 384-hour horizon keep their previous meaning. Manual and monitoring
  requests share the same horizon policy.
- Replace unbounded per-command fine sweeps and three nested opening
  searches on long legs with the bounded maneuver refinement already used
  in v7.18.25. No stationary time cutoff changes search order or eligibility.

## Verification

User-exported 00Z forecast and authorized local WASM, crop-guarded wind, two
real course gates. No private inputs or calculated route are in this repo.

| Same forecast and start | ETA (CET) |
| --- | --- |
| Original 168h partial route plus verified continuation | Jan 7 15:31:00 |
| Independent wide search retaining the original gate exit | Jan 7 13:44:09 |
| Full new production solver (both gates) | Jan 7 13:23:06 |
| First gate alone, original | Jan 1 04:39:50 |
| First gate alone, new solver | Jan 1 04:38:38 |

Full new route: 81 locked-TWA segments, zero HDG, both exact gate crossings,
zero command replay drift, zero gate crossing time error, land checked.
Independent detailed OpenStreetMap land polygon intersection checks in the
gate regions found no intersection. The final gate's exact finish is roughly
0.37 NM from its nearer buoy, not the previously explored 1 NM variant.

The full local solver test took 229 seconds while other tests were running;
this is additional long-ocean search work, not a measured browser speedup.
The gate-only seeded test took 9.1 seconds. These timings are hardware and
workload dependent. Fixed-search results are not a global optimum guarantee;
the forecast will change.

- 14 focused Node tests passed (ocean/horizon, strict TWA, bounded
  deterministic maneuver search, selection, background eligibility).
- Coastal recovery, Jakarta coast/cache and Galicia coastal mask regressions
  passed, plus gate corridors, gate contract, MOD70, Whale gate approach,
  ordered worker/cache and alert tests with the authorized supplied WASM.
- Full real export and separate first-gate fixture tests both passed.
- Reproduce with `node whale-fixture-71826.test.mjs reference.wasm debug.json full`
  or `gate`; the private inputs must be supplied locally.

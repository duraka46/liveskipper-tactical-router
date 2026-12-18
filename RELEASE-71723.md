# 7.17.23 — Parallel verification, unchanged routing decisions

For a single immutable forecast/boat snapshot, retain the existing secondary worker instead of repeatedly rebuilding it, recompiling WASM, cloning the full snapshot and indexing land. Reset it on setup, dispose of it on request failure, and retain the established sequential fallback. The parent/child split is still enabled only on devices reporting at least four logical CPUs.

The existing maximum of three independent future-turn route constructions now executes on two lanes. Consume candidates in the original order; compare and audit every candidate with the same maneuver thresholds, gate, land, current and archived forecast rules as 7.17.22. No new or removed candidates, no changes in command resolution, forecast interpolation, polar, gate geometry, primary solver, strategy ranking, route horizon, angular spacing, or cancellation policy. No runtime cutoff. If a separate worker fails, resolve that candidate with the original local solver.

In initial deterministic comparisons of the final executable-plan verification (not full-route elapsed time), identical route samples, commands, finish timestamps and all non-timing diagnostics were asserted:
- Friday Race VOR65, archived 13:23 CET snapshot: 34.31 s → 24.65 s (28.2% less time), all four marks.
- Athens Class40, archived 11:48 CET snapshot: 20.15 s → 10.95 s (45.7% less time), all three marks.
- Seven boat classes × three strategy configurations: 21 audited routes, all confirmed; Race and Endurance/Adaptive result paths compared against 7.17.22, including setup resets and missing/corrupt reference rejection.
- Athens deliberately unavailable nested worker: final output exactly matches the previous sequential implementation.
- Actual-weather test fixtures are debug-export crops, reconstructed in the original global grid with calm outside the exported region; conclusions concern the identical saved-input comparisons, not a fully reproduced live global forecast or a guarantee of winning routes.
- World Tour MOD70, archived start snapshot: 71.59 s → 45.99 s (35.8% less time), both marks, exact full path and non-timing diagnostics unchanged.

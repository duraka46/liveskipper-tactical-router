# 7.18.23 — Coastal stall recovery

The ordinary route calculation, physics, land mask, and strict locked-TWA-only
Xmas Whale solver stay unchanged. Following the final command audit, a separate
coastal recovery now detects a sustained near-stationary interval with
sailable wind and nearby land, or an explicitly blocked coastal partial.
An ordinary forecast horizon or open-water calm is not a trigger.

Recovery constructs two independent obstacle-aware water-distance fields
(5 NM and 4 NM grid spacing) using the existing exact shoreline. They guide
the beam ranking toward a navigable corridor rather than the direct distance
through an island. The grids are steering-search heuristics, not mandatory
waypoints, and do not replace the exact land intersection checks. Sailing
still uses the current forecast, the same polar physics, and real gates.
Complete candidates are independently replayed and checked with whole-degree
commands; selection is deterministic and a completed incumbent is never
replaced by a slower candidate. If no completed recovery is verified, an
affected incomplete plan is explicitly marked blocked and its stationary
tail is removed. No extra time horizon, coastline relaxation, or fake ETA.

All ordinary-class worker variants, foreground main-thread fallback and
background route comparisons use the new recovery; Whale paths are excluded.
The interface and stored race settings are otherwise unchanged.

Regression evidence (private input and reference binary excluded):
- One supplied coastal-stall diagnostic previously remained almost stationary
  for 141 h and ended 180 NM short of the finish. The recovered path completes
  within the original forecast, has 40 actual command groups, zero stopped
  time, exact land/gate audit, and zero command replay drift.
- An independent worker execution reproduces the same verified ETA.
- Synthetic obstacle detour, deterministic replay, calm/Whale/normal-route
  protection, gate-contract and strict Whale policy regressions passed.
- A legacy regression script cannot run because its historical
  worker-harness-71726.mjs dependency is absent from the repository.
  No live browser or deployment-speed assertion is made.

# 7.18.25 — coordinated locked-TWA maneuver search

Xmas Whale only. Extend the existing strict TWA solver rather than changing the
polars, forecast, gate geometry, other boats, or the Jakarta land patch.

- Perform a deterministic coarse swap of time between non-adjacent maneuvers,
  then repeated coarse-to-fine angle and timing passes with the same real
  integration and replay-prefix cache. The first turn participates in each
  pass. Every improvement must be a whole-degree locked TWA schedule with an
  exact physical gate crossing, land avoidance, the existing approach policy
  and independent command audit.
- Preserve the first audited saved schedule **before** its old local polish.
  Even a tiny change to that schedule can put a greedy search in a different
  local minimum. Other independent corridor candidates still compete on ETA.
  Re-optimize a genuinely faster new challenger within an extra bounded budget.
- Fix the impossible opening-corridor reanchor: when all previously anchored
  timing combinations had nonpositive durations, refine the actually simulated
  opening instead of silently dropping every retiming candidate.
- Fixed deterministic budget, 220–1,900 unique full-schedule attempts per
  initial stage, scaled by elapsed voyage hours. A genuinely superior later
  winner can get a smaller extra budget. Reuse exact unchanged prefixes and
  avoid full trace/audit unless a candidate can win. Skip the new stage in
  nested opening-corridor workers. No wall-clock-based pruning.
- Manual, fallback and background Whale routing share the new solver in all
  four regions; non-Whale worker filenames are unchanged.

## Tests

With locally supplied user-exported forecast and authorized WASM (not checked
in), on the 18Z Whale gate fixture:

| | 7.18.24 | 7.18.25 |
| --- | ---: | ---: |
| Audited gate ETA, CET | 2027-01-01 06:33:10.390 | 2027-01-01 06:29:43.965 |
| Locked TWA commands | 11 | 10 |
| HDG commands | 0 | 0 |
| Full worker run, same test environment | 86.337 s | 91.213 s |

The new targeted stage used 1,900 unique schedules (1,086 distant-pair trials,
360 involving the opening command) and accepted 16 verified improvements.
The after-stage ETA and complete worker result were identical. Two repeated
seed-refinement runs produced byte-for-byte identical path geometry and the
same gate ETA; both retained real land and gate validation and zero replay
drift. Both additional previous 12Z exported Whale plans improved, by 14.629 s
and 3.323 s. These are fixed-snapshot comparisons, not predictions under a
subsequent forecast or a guarantee of the globally optimal route.

Run tests:
- `node --test whale-maneuver-schedule-71825.test.mjs whale-pure-twa-71822.test.mjs`
- `node whale-fixture-71825.test.mjs reference.wasm debug.json 2` (local
  exported route and forecast crop, repeated deterministic seed refinement)
- Existing gate direction/land/Class40, coastal recovery and Jakarta patch
  regressions passed. The new selector test verifies each regional non-Whale
  worker is exactly unchanged and the four Whale worker entries use 7.18.25.

The test timings are measurements for one compute environment, not universally
guaranteed browser timings. No private diagnostic data, weather frames, or
WASM binaries are included. Production browser deployment was not verified
by these local tests.

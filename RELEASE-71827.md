# 7.18.27 — deeper Whale gate ETA refinement

Only Xmas Whale. No changes to WASM, wind interpolation, coastline, polar
data, the ocean routing introduced in 7.18.26, or non-Whale worker selection.

- For nearby Whale gate-priority / directed north-side gate legs, perform
  two bounded 2,800-candidate recentered maneuver sweeps. Repeat only when
  the first sweep finds a verified improvement. Reopen this stage if a
  genuinely faster later challenger arrives. The new stage keeps whole-
  degree locked TWA and at least two minutes for nonfinal holds; an already
  audited incumbent remains eligible.
- Preserve the exact clock schedule of a previously sailed/selected
  first-gate plan when the live position advances or the user switches
  between full race and first-gate scope. Only a physically matching
  first gate, recent path, and nearby position are eligible as hints.
  Replay from the live start, never copy the previous ETA or snap geometry.
- Manual and monitor workers in all regions share the logic. Complete
  candidates still require a physical gate crossing, side/margin policy,
  coast avoidance and independent command audit.

## Verification

Local authorized WASM and user-exported forecast crops, no private inputs
or fixed schedules in repository.

| Fixture and mode | Previous gate ETA CET | New gate ETA CET |
| --- | --- | --- |
| 00Z export, 10:47:20 start, current audited seed and full search | Jan 1 04:38:58.399 | Jan 1 04:37:42.254 |
| Same start, only earlier full-course route as seed (scope switch) | Jan 1 04:38:58.399 | Jan 1 04:38:00.067 |
| 00Z export, 10:51:20 start, current audited seed | Jan 1 04:38:14.189 | Jan 1 04:38:14.189 |

The first result was identical with the full search and isolated seeded
refinement; every reported route passed the independent replay and physical
gate/land checks (drift under 0.000000000001 NM). Full search took about
38 seconds in the local test; the latest isolated seeded test took 3.5 s.
Additional fixed work can increase calculation time; browser timings vary.
No guarantee of a globally optimal route or stable ETA under new GFS.

18 focused tests passed, including actual scope clipping and mismatched-gate
rejection, bounded/deterministic refinement, prior Whale gate/ocean policy,
worker selection and background checks.

Fixture commands (local inputs required):
- `node whale-fixture-71827.test.mjs reference.wasm debug.json gate-full`
- `node whale-fixture-71827.test.mjs reference.wasm gate-debug.json gate-full earlier-full-debug.json`

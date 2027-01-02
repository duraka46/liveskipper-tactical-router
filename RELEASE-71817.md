# 7.18.17 — Whale first-turn ordering

Adds an independent tactical check after the normal Galápagos next-gate search and the locked-TWA finish refinement. When a short locked-TWA leg leads into a materially different, long locked-TWA corridor, test running that next command first, postponing the previous maneuver, and reconnecting near actual points along the existing route. Test independent checkpoints and different initial hold durations, solve candidate turn durations with exact simulation, and replay the entire remainder with actual time-dependent wind. Re-optimize the final finite crossing, verify the entire command schedule, north-to-south crossing, land safety, and >=0.35 NM buoy clearance. Never select by wind strength, estimated VMG, or checkpoint ETA alone; only a verified earlier gate ETA may replace the incumbent. No change to other classes, reference polars, full-route search, land mask, route history, or existing candidate search.

Tests on Dec 30 00Z stored forecast and route:
- 09:37:14 CET start: 17:27:52.825 to 17:23:58.750 CET on Jan 1, saved 234.075 s. First signed TWA -110, then original eastward maneuver later. 82 candidate reconnects, 4208 complete-tail trials, 9.46 s additional test host runtime including checks.
- Projected 09:53:14 CET start on incumbent: saved 162.542 s, first signed TWA -110. This is a projection, not the live game position.
- Re-run same inputs returned byte-identical JSON route path; previous Dec 30 fixture retained the incumbent; skip tests for different class, non-next-gate mode, heading mode and missing land; cancellation retained incumbent.
- Finite tactical search, not proof of global optimality.

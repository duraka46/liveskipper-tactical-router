# 7.17.35 — MOD70 independent ocean leg and World Tour recovery

A 2026121818 World Tour archive exposed a major downstream search failure after Cap Finisterre. A completely independent search from the already verified crossing to the real finish found a longer but much faster corridor. The new stage runs only for MOD70 complete, audited smart-steering routes with at least two remaining marks and a final leg of at least 600 NM and 24 hours. It compares the full ETA, not distance to the next gate, and retains the incumbent unless the new route passes the physical command replay, gate and coast checks and existing maneuver policy. Adaptive's previous-cycle guard remains intact. No other class, polar, steering integration, or map is modified.

At the user's request two verified World Tour geometries are also included as a temporary race-specific recovery candidate. Eligible only on 18–19 Dec UTC, exact matching gates and nearby start position/time; the existing continuity layer re-simulates from the actual current position and wind. Stored ETAs are never trusted. The gzip payload is loaded only for this event. These candidates are not imposed on other races.

Validation (same GFS, existing WASM, land and whole-degree command checks):
- 18 Dec 23:48:01 CET archive: 24 Dec 05:07:10 -> 23 Dec 16:18:38, 12 h 48 min saved; both gates passed; coast verified.
- 19 Dec 00:06 CET, 47.40 N 5.83 W: independently reopening only the final leg did not yield a solution for the slightly different crossing; recovery + tactical refinement delivered 23 Dec 16:11:41 vs 24 Dec 05:10:28, 12 h 58 min saved. First gate 19 Dec 20:39:47, both gates and land verified; 50 commands.
- Targeted guard/regression tests passed. This is a forecast-dependent estimate, not guaranteed game arrival or rank. Additional search costs about a minute in the local test, plus time to replay eligible recovery seeds.

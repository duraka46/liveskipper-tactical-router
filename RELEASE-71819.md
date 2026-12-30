# 7.18.19 — Independent long locked-TWA run refinement

The previous implementation tried only joint conversions. A joint conversion can increase the gate ETA even though one independent long hold is faster. Keep all four joint candidates and additionally detect contiguous near-polar HDG runs. Test individual integer locked TWAs of the three most fragmented runs; for long upwind runs also test two adjacent integer TWA holds with a quarter, half or three-quarter split. Replay all remaining commands and optimize the final crossing. The existing final alternation refinement is retained. Adoption still requires a fully audited equal-or-earlier ETA, fewer commands, north-to-south crossing, land safety and at least 0.35 NM buoy clearance. No hardcoded timestamps or positions; no changes to other classes, polar data, safety, alerts or the original route search.

Regression with actual uploaded debug data, exact reference WASM, saved 2026123000 GFS and regional land data (all ETAs CET, Jan 1):
- 10:34:44 departure, v7.18.18 result: 17:31:29.942 → 17:28:46.491 (-163.451 s); 89 → 52 groups. 07:24:56.830–08:44:56.830 TWA +36, then through 12:44:56.830 TWA +35; replaces 31 HDG groups. 0.359947 NM gate clearance.
- 10:31 departure: 17:31:02.037 → 17:28:25.647 (-156.391 s); 89 → 52 groups; 0.350419 NM clearance.
- 10:00:44 departure: 17:38:16.519 → 17:34:07.763 (-248.755 s); 108 → 34 groups; preserves the previous release's best verified result; 0.363565 NM clearance.
- Both repeat evaluations of the latest fixture returned the same ETA and command groups; exact path comparison passed. Original inputs unchanged. Independent full command and crossing audit passed on all three. Non-whale, disabled, heading-only, land-missing and cancelled inputs retained.
- Latest fixture refinement took ~7.1 seconds on test host (not whole browser route computation). Other tested fixtures 10–15 seconds with concurrent test processes. Finite search, not a proof of global optimality.

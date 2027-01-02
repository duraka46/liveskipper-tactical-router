# 7.18.31 — independent locked-TWA gate approach re-search

- Xmas Whale only; all five Whale worker variants and the fallback use the
  same solver, including the background route monitor. Other boat classes,
  the interface layout and the 7.18.30 detailed coastline are unchanged.
- For an independently audited completed gate leg of 4–48 hours, reopen
  up to three real maneuver boundaries roughly 15, 12 and 6 hours before
  arrival (scaled for short legs); no additional long-ocean search.
  Use deterministic fixed beam caps and an incumbent ETA deadline. On a
  rejected first seam, one bounded adjacent-boundary retry is permitted.
- Recheck the whole joined locked-TWA schedule from the original start.
  If integration cadence at the seam fails, re-sail the commands once;
  never accept a geometrical guess or a crossing with a worse audit.
  A faster candidate alone is eligible, respecting the existing coast
  mask, gate direction, minimum buoy clearance and exact physical inputs.
- After an improvement, use at most 320 additional timing/angle probes.
  Preserve the fastest audited full-course incumbent as before; no
  minimum gate improvement is asserted for a different forecast.
- Version exact-input cache keys to re-run old routes once. Previous
  routes remain as audited seeds, and repeated identical input is cached.
- Historical wiring tests now inspect their own immutable release pages;
  the new wiring test checks the live index.

Private 06Z Whale export from 31 December 2026:
old gate 18:44:31 CET (1 January), independent tail search 18:06:49
(two identical runs), complete updated solver and actual worker 17:59:50
(44m 41s faster). All accepted paths passed the original gate/land and
whole-degree TWA schedule audits. No private export or game WASM is
published. The test is reproducible with a local export and WASM using
`whale-gate-tail-fixture-71831.test.mjs`.

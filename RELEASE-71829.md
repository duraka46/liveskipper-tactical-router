# 7.18.29 — keep Whale plan across live tick refresh

7.18.28 captured routeOptions after ensureFresh, whose onChanged callback
could invalidate and erase the full raw prior plan. The exact-input cache
also did not supply its other recent routes as seeds for new live ticks.

- Capture before the live fix, keep the old visible plan marked stale while
  fetching a new fix, retain it on every invalidation, and pass full prior
  plans plus cache entries to the solver.
- Persist compact command-boundary pins for the latest and fastest plan in
  each of the two recent physical scopes, independent of the display
  snapshot. Compact pins cannot be exact cache hits.
- Reanchor complete or gate-only command sequences via clock and closest
  position using actual current origin. Re-sail and audit; no old ETA
  or sampled position may substitute for current physics.
- Start single-leg refinement with the best independently audited plan.
  Try bounded seconds-scale history timing and adjacent-transfer repairs.
- On a slower absolute ETA under the same forecast/scope, explicitly show
  the old/new ETA and retain the prior plan, rather than silently erase it.
  A genuinely different physical origin can still have a later arrival.

No changes to non-Whale worker selection, ship physics, land masking,
wind interpolation or gate-direction requirements. All candidate routes
remain locked integer TWA only.

Private game fixtures not included. With the earlier user snapshots four
minutes apart, verified gate ETA improved from 04:38:14 to 04:37:41 in the
prior-only test. Real fixture tests also compare the current audited
route against the previous raw plan in the same solve.

# 7.17.13 — Endurance full-route departure check

- Adds an independent, symmetric initial heading search after the existing normal Endurance selection: two two-hour HDG departures approximately ten degrees either side of the current best first heading. Each departure gets a full continuation search through the mandatory marks.
- Selects a new route only when complete, executable in rounded-command replay, no additional rapid or alternating turns, and better against both GFS scenarios in the existing finish-first ranking. Retains the old result otherwise. Fast, Race, Adaptive, locked TWA, near-gate and start-stall cases are unchanged.
- Each additional branch has a 65-second search budget. Timeouts keep the existing result.
- Athens replay, same 09:49 input: original ETA 14:36:29, selected 95-degree launch ETA 14:34:22, improvement approximately 126 seconds. Same geometry also saves approximately 67 seconds in previous forecast replay. Both candidate rounded-command replays agreed and physically crossed the three remaining gates. The existing stricter printed-time audit still reports a warning at a fractional integration endpoint; it is deliberately not relabeled as passed. This is a simulation comparison, not guaranteed game ETA.
- Tests: short-horizon unit tests, 7 class x 3 mode worker reference tests, existing command/WASM, finish policy, Adaptive, route comparison, neighborhood and tactical refinement suites.
- Rollback: restore index-71712-release.html as index.html. All prior modules and release files remain unchanged.

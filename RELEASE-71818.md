# 7.18.18 — Consolidate near-constant TWA heading runs

For the directed Galapagos next-gate whale route only, recognize groups of fixed headings whose actual signed wind angle remains near a reference-polar peak. Independently try converting these commands to locked TWA, compact consecutive identical commands, replay the whole route at the actual wind and time, and jointly retime the final section. After a successful conversion, reopen the dense closing alternations with four-, five- and six-command schedules. Accept only a fully audited equal-or-earlier gate ETA and fewer displayed orders, with north-to-south crossing, land safety, and >=0.35 NM buoy clearance. No visual-only smoothing, no change to the original search, early-turn optimizer, other classes, polars, route alerts or safety parameters.

Regression from user's Dec 30 00Z stored GFS, departure 10:00:44 CET:
- Galapagos Jan 1 17:38:16.519 -> 17:34:07.763 CET (-248.755s).
- 108 -> 34 displayed commands. Jan 1 07:36:35 to 12:36:36 CET one TWA +35 command instead of 30 HDG commands. Last closing alternation reduced from 12 to 6 orders.
- 21,064 additional trials, runtime 8.36 seconds on test host. Full independent exact command audit and north direction passed; 0.364 NM clearance.
- Identical re-run path. Prior 7.18.17 fixture retained its faster incumbent. SolOceans and non-next-gate/heading-only/missing-land/cancellation paths retain the input.
- Separate Jakarta comparison: broad independent 60/30 minute fronts, 20 minute continuation and 726 local command variations found no material improvement (0.381 s best), so no change to that class.
Finite additional searches are not a mathematical global-optimality guarantee.

# 7.17.47 — ETA-first routing
- Compare retained complete alternatives by the earliest independently replayed finish on the current forecast. Maneuver count, simplicity and old forecast stability do not override a faster verified schedule in this final comparison.
- Search gate/finish corridors for all boat classes and all legs; no weather-contrast eligibility cutoff. Long legs retain coarse discovery and selected-resolution discovery.
- Enable ETA-first repairs and terminal hold search; older entry points keep their previous policy.
- Retain gate direction, land, endpoint clearance, actual forecast horizon, exact command replay and user-selected forecast resolution. Finite search and candidate-generation heuristics remain; this is not a proof of global optimality.
- Tests: all seven classes passed worker regression against 7.17.45; 74 HDG/TWA cases covering 37 sail modes passed command replay. Serial and parallel corridor worker paths agree. Archived corridor-only replays: Class40 +18.896 s improvement, MOD70 and VOR65 unchanged, valid gate and land audits. Extra serial corridor stage took about 78/116/294 seconds respectively in those runs. Actual browser performance varies.

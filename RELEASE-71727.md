# 7.17.27 – MOD70 VMG and turn challenge

The previously selected route and all existing tactics/physical calculations remain intact. Only when MOD70 has an audited complete standard Smart Steering plan, the final stage challenges poor upwind VMG at the start and in the first 12 hours. It tries integer HDG and locked TWA, including one or two gradual useful trims before returning to the original heading as the wind changes. The original integrator, WASM and performance factors, forecast resolution, gate geometry, existing parallel search and other classes are unchanged.

Each proposed suffix is physically repaired, and winning schedules are independently audited against the full marks and land segments. An alternative cannot arrive later than the original audited incumbent. To relieve a severe stall, a locally stronger trim may be selected within 15 seconds of the fastest candidate already found, only with no later original ETA, materially improved next-30-minute performance, and steering-density safeguards. No unconditional minimum TWA; Adaptive retains its preceding GFS audit. Ineligible routes and failures retain the incumbent. The new stage has at most three windows, up to 43 proposals per turn. Diagnostics expose the tested variants and latest ETA. No user race data is committed.

## Replay evidence
Actual GFS forecast crops from three World Tour (MOD70) exports, current WASM. At the final audited stage:
- 18 Dec 19:27 start: 24 Dec 02:21:07 -> 02:20:11 (56.50 seconds saved); first HDG 260 -> 272; first 2h mean speed 16.03 -> 20.61 kn; first poor turn after 22:25 is relieved by TWA 34 for 25 min, then 46 for 10 min, then heading 207; 50 -> 52 commands, both marks confirmed. Latest final replay 93 trials, 36.48 s local elapsed.
- 18 Dec 19:00 start, first older export: 02:39:59 -> 02:38:42 (76.82 seconds saved); 53 -> 54 commands, both marks verified.
- 18 Dec 19:00 start, second older export: 02:41:08 -> 02:34:12 (415.40 seconds saved); 59 -> 59 commands, both marks verified.
- Friday Race VOR65, 17:46 start: new stage returns original route unchanged; all four marks audited; same ETA 21 Dec 21:40:31. Non-MOD70 classes skip the stage by identity. Unit tests cover skip guards including Adaptive without previous GFS.
- Prior MOD70 polar audit: 810,404 direct WASM comparisons, zero differences. No polar recalibration is part of this release.

Timings are indicative: older archives were run concurrently (29–46 s local). Additional runtime is confined to MOD70; slow hardware may take longer. These tests are on already-calculated full schedules with archived forecast crops, not a guarantee of game telemetry or a full live end-to-end rerun. Later forecasts and actual boat position may change the new route. This is not a global-optimality proof.

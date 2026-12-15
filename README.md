# LiveSkipper Tactical Router 7.0 beta

Independent route planner for virtual sailing. Deploy all contents of this ZIP
at the root of your existing GitHub Pages repository (including .nojekyll).
Overwrite index.html and race.html; the new race-70.html and -70.js modules
avoid stale cached 6.3 code. Existing race tabs, settings and waypoint inputs
are restored from browser storage. Old calculated routes must be recalculated
because the signed TWA convention and integration changed.

## What changed

- Real signed TWA convention: wind direction minus heading, rounded to the
  nearest degree for a held TWA command. Auto Sail remains mutually exclusive
  with Auto TWA. With a fixed sail the planner may select HDG or TWA.
- Advance the actual route in 2-minute (TWA) and 5-minute (HDG) substeps.
  Intersect each sailed segment with the gate and coastline; truncate before
  checking land beyond a gate crossing. Plot and hover the simulated substeps.
- Ranking considers command changes without an artificial physical maneuver
  penalty. The displayed route is the fastest found among internal searches.
  The maneuvers table defaults to command changes only.
- Shape-preserving interpolation of the existing approximate Class40 samples
  in strong wind/near the dead zone. Other classes are unchanged.
- Separate simulation speed multiplier per race. Set 1 for normal races; enter
  the actual race multiplier for accelerated races.
- Existing GFS decoder, seven-day horizon, and multi-race tabs retained.
- Night mode and tactical comparison use the same command integrator.

## Verification (offline, 16 December 2026)

The user-supplied game module was used locally solely as a comparison
reference, and is NOT included in this archive. No game code or assets were
added. These are selected test cases, not a full independently held-out
validation set or a guarantee of matching the live server.

Class40 global polar, 24 combinations: mean absolute error 0.433 -> 0.319 kn;
RMSE 1.084 -> 0.850 kn. Individual sails, 120 combinations: MAE 0.430 -> 0.361 kn.
Example strong wind: 35 kn / TWA 143 degrees reference 20.220 kn, 7.0 model
16.282 kn. Some large errors remain; exact authorized higher-resolution polars
and actual race observations are needed for further calibration.

At 6.6 kn / TWA 144 degrees: reference 5.974 kn; app 6.000 kn.
Uniform 9.719 kn wind and one-hour HDG tests: position error 0.0185 NM on
heading 90, 0.0143 NM on heading 180 (includes differences in polar speed).

Synthetic route tests passed: curved TWA gate crossing, two-gate path,
coast before vs after gate, point arrival, forecast horizon, calm/waiting,
signed TWA, simulation multiplier, vector interpolation across longitude wrap,
and monotonic times/positions. On one synthetic ~55 NM route, 6.3 chose 26
commands vs 7.0's 13; modeled ETA was ~75 seconds longer. This is not a
real-race performance result; forecasts and numerical integration differ.

All JS syntax, HTML IDs and local file references checked. The live game,
live GFS feed, and browser UI were not end-to-end tested in this environment.
The Natural Earth coastline may omit small game-specific islands. Fixed-path
weather sensitivity is not a probability or a fresh TWA reroute. No guarantee
of a globally optimal or winning route.

## Test
For normal races use Class40, simulation multiplier 1, wind calibration 1 / 0,
speed factor 1, and Turbo (adaptive) first. Select Auto Sail for automatic sail
selection or a manual sail to permit Auto TWA. Set the exact gate coordinates,
run the calculation and compare the predicted position and game position at
30, 60 and 120 minutes UTC. Record start position, time, wind, sail, heading or
signed TWA, speed, and actual position for the next calibration.

# LiveSkipper Tactical Router 7.1 — UI Update

Independent route planner for virtual sailing. Deploy all contents of this ZIP
at the root of your existing GitHub Pages repository (including .nojekyll).
Overwrite index.html and race.html and add race-71.html, dashboard-71.css and app-71.js. Retain all other files and .nojekyll. The new filenames avoid stale cached UI. Existing 7.0 race tabs, waypoints, settings and saved routes are compatible; model version remains 70. The tests/ folder is optional for GitHub Pages.

## 7.1 layout only

- Desktop: scrollable plan at left, full-height map and forecast timeline in
  the center, summarized route and tactical results at right. The calculate
  button stays available at the bottom of the desktop plan panel.
- Map layer menu and a collapsible route profile/maneuver panel. The existing
  map full-screen function is retained, and the header's "Šira karta" switch
  hides the two desktop sidebars without changing the route or zoom.
- Compact race tabs, readable typography, adaptable layout for narrower
  screens. All existing form inputs and initial defaults have been preserved.
- First-segment best sail estimate shown in the right column; the existing
  hover tooltip still shows recommended sail along the route.
- The calculation, weather, coast, polar and other original 7.0 JS modules
  are unchanged byte for byte. app-71.js differs from app-70.js only in view
  updates (displaying the first-sail estimate, chart resize, layer menu and
  wider map toggle). New UI uses the same storage and physics version.
- Verified existing HTML input IDs/defaults and module references, JS syntax,
  and reran the 7.0 synthetic physics and gate tests. A full live visual
  browser test and live GFS test were not available in this environment.

## 7.0 physics and routing (unchanged in 7.1)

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

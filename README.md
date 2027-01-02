# LiveSkipper Tactical Router 7.12 — Locked TWA Routing

Independent route planner for virtual sailing. Deploy all contents of this ZIP
at the root of your existing GitHub Pages repository (including .nojekyll).
Overwrite index.html and race.html. Versioned new modules and race-712.html
avoid stale cache. Existing race tabs, waypoint coordinates, and settings are
retained; old calculated routes must be recalculated with the new model.
The tests/ folder is optional for GitHub Pages.

## 7.12 — Locked TWA Routing

- New per-race steering selector: **Automatski · HDG/TWA (7.11)** keeps the
  previous search and local refinement as default. Choose **Zaključani TWA ·
  prati vjetar** to search and sail integer signed TWA commands from the start,
  even with the global Auto Sail polar. The HDG is recalculated from wind
  and the locked signed angle at the existing two-minute simulation interval.
  The plotted path is the actual simulated sample polyline, not a spline.
- Each TWA candidate uses the forecast at its changing position and time;
  candidate angles include the current lock, neighboring integer angles,
  VMG angles, gate approaches and the predicted midpoint wind. The optional
  smart beam gives a ranking preference to long holds and avoids rapid
  alternating large turns. There is no physical maneuver speed/time penalty.
- A finite gate is crossed using a real TWA trajectory. Only a point mark
  may require a final HDG interceptor: it must physically reach the point
  during the current integration layer, and is explicitly tagged.
- In locked mode, the second stage fits two or three actual TWA holds with
  durations solved against the original endpoint and time. No HDG bridge
  is inserted. Reject any new premature active gate crossing, land contact,
  extra commands or rapid reversals, or endpoint/time mismatch. No successful
  smoothing is mandatory: the original physically calculated route remains.
- Map and hover labels clearly separate the command to enter into the game
  (TWA + side, or HDG) from the predicted changing value. Gate, land, Turbo,
  polars and the weather horizon are unchanged. This mode is a steering
  constraint and can produce a different ETA and/or longer calculation than
  automatic mode; it is not guaranteed to match the game's integration
  cadence, rounding, wind snapshot or sail selection exactly.

### Validation

- With the illustrative 4-kn wind turning 114 -> 121 degrees in one hour,
  the simulation keeps TWA 26 degrees locked; predicted HDG progresses
  88, 89, 90, 91, 92, 93, 94, while HDG mode stays exactly 88.
- Bigger rotating-wind fixture: TWA 26 keeps the angle while HDG goes
  88 -> 119. A regular gate is reached on a genuinely curved TWA track.
- An eight-command alternating-TWA fixture is reduced to two holds,
  6 -> 0 alternating large turns, with identical time and endpoint.
  A blocked physical replacement is rejected.
- Exact point interception, two free gates, worker dispatch and automatic
  baseline equality were tested. These are simulation tests, not a live
  Rome-Athens game replay.

## 7.11 — Adaptive Precision Routing

- Keep the 7.10 gate search, weather, polars, physical integration and Turbo
  budget. Select the previous best route first; only prefer a physically
  calculated alternative if no slower / no less forecast-limited progress
  and all command/oscillation metrics are at least as good.
- Run a bounded second pass on the selected route. Test steady HDG and
  locked signed-TWA segments, including neighboring whole-degree candidate
  angles, against the original forecast. Auto Sail's global polar is also
  eligible for TWA holds in this pass; verify actual control and sail choices
  in the game. The final HDG interceptor can be fractional, as before.
- Use the original local anchor position and time (numerical tolerance
  0.0000001 NM and 0.5 ms) and integrate each candidate. Confirm all samples
  are clear of land and do not cross the active gate prematurely. Never
  cosmetically interpolate a track or forcibly round turns through the wind.
- Accept only smoother alternatives with no increase in number of commands,
  rapid large turns, sharp turns, abrupt reversals, or combined tack/gybe
  count. Necessary maneuvers remain permitted. The original route survives
  if no safe improvement exists, or if the second pass fails.
- This is local optimization, not a proof of globally fastest routing;
  some corners can remain, since a proper tack/gybe may be fastest. No
  additional ETA allowance is introduced. Existing estimated sail selection
  is unchanged, and there is no invented sail-change or turning penalty.

### 7.11 verification

- Wind-rotation fixture similar to the video: the 24-degree HDG step becomes
  a locked-TWA arc and small final HDG correction, still two commands and
  the exact same 90-minute endpoint.
- Alternating-heading fixture: 8 -> 4 commands; 6 -> 0 rapid alternating
  large course changes; same time and position. Coast collisions are rejected.
- Replay of the user's saved 72-hour, two-gate Naish Windsurf diagnostic:
  35 -> 33 steering commands; 6 -> 3 alternating large turns within one hour;
  19 -> 15 turns of 60 degrees or larger. Both gate crossings, final position,
  forecast horizon and remaining NM unchanged; no land intersections.
  This is a replay of the saved forecast/route, not a new live race.
- Regression tests cover worker precision dispatch, selected route fallback,
  timing, gate, land, calibrated polars, Turbo and TWA/HDG stability.

## 7.10 — faster Turbo and reference course

- Restores the dashed pale reference line from the boat via gate centers to
  the final mark, separately from any computed route. It is not a land-safe
  sailing recommendation or a requirement to cross the center.
- Turbo retains three diverse crossing areas for long following legs; it
  retains five for a nearby successor (less than 20 NM from a sampled gate
  position). For the longer legs, the center third is only re-searched when missing; both end thirds are also explicitly tested. Nearby gates retain the previous full local fan. Non-Turbo
  modes retain the previous wider gate search. The actual crossing may occur
  anywhere along the finite gate; the classic route comparison still runs.
- Reuse the identical initial wind sample within each expansion and skip
  dominated candidates before expensive nonnegative future-wind scoring.
  These two changes preserve the same physics, weather and score ordering.
- Keep the 7.9 physically re-sailed local optimization, land tests, TWA/HDG
  integration, polar calibration, and forecast horizon. Turbo's smaller
  gate search can miss a faster alternative; use the wider mode to compare.
- Run the regression tests with Node.js from the extracted directory.
  The optional turbo-test.mjs compares the historical and new search.

### Validation

- Long synthetic gate and following mark: 9.0s -> 4.6s on the same
  execution environment, identical crossing (65.185%) and ETA (249.565 min).
- Cropped real forecast from the user's Naish Windsurf 8.4m diagnostic:
  identical gate crossing and ETA (185.30 min), no land intersections;
  forecast evaluations 14.95M -> 9.60M. Wall-clock time did not improve
  reliably for this short, difficult gate approach.
- Regression tests cover gate direction, horizon, land, HDG/TWA, polars,
  command simplification and worker dispatch. The long continuation test
  confirms at most three branch states.

## 7.9 — physically re-sailed local course optimization

- Merge short steering commands independently in windows of up to six hours
  (80 NM). Try dominant compass and locked-TWA sailing families, then an
  actual course to the original endpoint. Solve for a physically sailed
  arrival at the original position and time (sub-millisecond numerical
  tolerance), using the original forecast, polars and land mask. Every
  successful window survives even if later windows cannot be simplified.
- Do not replace windows containing a marked gate crossing; every candidate
  must stay on the original side of the active gate and avoid land. A bridge
  cannot materially increase its sailed distance. All unaffected samples,
  completed gates and horizon timestamps are retained. The final fastest/
  equivalent-progress comparison and original alternatives remain available.
- No physical turn penalty, changed polar, prohibited maneuver, or cosmetic
  smoothing of coordinates. A new search can produce different candidates;
  the approach cannot guarantee every zigzag can be replaced without loss.
- Tested the uploaded 7.8 diagnostic with its original decoded GFS forecast,
  manual Naish 8.4m polar and original coastline mask. Physical post-routing
  optimization: 291 -> 35 commands, 130 -> 18 turns >=100 degrees,
  176 -> 3 holds of 5 minutes or less, 13 -> 2 large turns in the worst
  hour. Original gate positions/times and 72-hour endpoint are unchanged,
  and no new land intersections were found. Remaining distance 179.6244 NM
  unchanged; sailed distance 340.152 -> 328.256 NM. This is a replay of
  the supplied calculated route, not a new complete isochrone search under
  different future weather. The route remains incomplete at its forecast limit.
- Test on your own browser after deployment. Existing saved routes require
  recalculation. Diagnostic export remains available.

## 7.8 — correct intermediate gate defaults

- The submitted 7.7 diagnostic showed the first two marks were passed to the
  routing engine as fixed buoys, not gate lines. A UI default for intermediate
  gates silently selected A. Newly created and previously saved gates without
  an explicit pass mode now use the entire A–B segment by default.
- Manually selected fixed A/B modes are preserved, visibly labeled as fixed
  points. Use **Svi gateovi: slobodan prolaz** to switch every existing gate to
  free crossing; this does not change coordinates or ordinary point waypoints.
- Both endpoints must be valid and distinct before route calculation.
- Diagnostic JSON now contains original mark settings (both ends and chosen
  pass mode) in addition to the effective routing targets. The wind crop also
  includes both ends of a pinned gate for future comparison.
- Keeps the 7.7 route engine, TWA stabilization and polars unchanged. Existing
  saved routes are invalidated; recalculate after the update. Actual faster
  crossing cannot be determined from the submitted 7.7 diagnostic alone
  because it contains only the effective fixed buoy coordinates.
- Regression tests cover unset saved intermediate gates, start/finish gates,
  explicit A/B choices, bulk reset, and diagnostic roundtrip of both ends.

## 7.7 — stable locked TWA and gate alternatives

- Preserve up to five geographically distinct crossing candidates and their
  onward routes for the final physically re-simulated selection. Search five
  portions of the gate, including both ends and the middle, when appropriate.
  No endpoint is mandatory; the earliest completed route wins within the
  existing stability tolerance. Search remains bounded (not a proof of global
  optimality); this wider search can take longer.
- Reduce repeated opposite-tack/gybe commands by solving for two actual
  locked-TWA sailing durations in the forecast, with real land and gate checks.
  A changing heading under one locked TWA is not a new command. Necessary turns
  remain allowed. No changes to the polar tables or physical turn costs.
- For forecast-limited routes compare completed gate count, remaining distance
  to the next mark and time at the forecast limit. A more stable route may lose
  at most 0.15 NM of progress, also bounded by its 0.3%/90 s time allowance
  converted to distance. Resume sailing with time saved by simplification.
- The **Izvezi dijagnostiku** button (beside **Izvezi CSV** in the maneuver plan)
  exports a JSON snapshot of the route, gate geometry, boat/options and
  original forecast UV grid crop. Recalculate before exporting a restored
  route; the diagnostic needs the original calculation context. The crop has
  a four-degree margin around the route and marks; replay outside it needs
  additional forecast data. No account credentials are included.
- Synthetic rotating-wind regression: 72 alternating TWA commands reduced to
  3–4 actual commands through a gate, with the same six-hour horizon and up to
  1.655 NM more progress versus the unsimplified baseline. Gate tests cover
  A, middle, B, reversed ordering, actual first intersection, and partial
  routes. These are synthetic cases, not a replay of the reported race.

## 7.6 — fastest crossing anywhere along each gate

- Intermediate gates are finite continuous line segments. No buoy is selected
  as a mandatory waypoint, and the crossing can lie between the endpoints.
- The stage search uses the onward mark in its approach ranking and keeps
  geographically distinct candidate crossings instead of filling the beam
  with closely spaced early arrivals near a single buoy. Real predicted
  sailing time through subsequent marks chooses the completed route; partial
  routes still maximize progress within the available forecast.
- Where the main beam misses a third of a sufficiently wide gate (>0.35 NM),
  a bounded secondary local search from the previously simulated approach
  tests that region. Every such search checks the FULL gate and rejects
  candidates which first cross elsewhere. It is not a new obligatory gate.
  The classic search remains an independent fallback. Final gate crossing
  still seeks earliest arrival; there is no arbitrary preference for A or B.
- View the selected crossing in the gate-passages panel as percentage along
  the line (0% A, 50% middle, 100% B). No setting required. The actual route
  remains physically simulated; previous course-stability and land checks
  are retained. The bounded beam and local fan do not prove a global optimum.
- Synthetic regressions with ~15 NM gate: B-side exit 19% -> 100%, 33.7 min
  faster; interior exit 22% -> 65%, 13.0 min faster; A-side exit 81% -> 0%,
  34.0 min faster; interior beam reach 10% -> 47%, 22.9 min faster. Partial
  route with identical horizon: 16.88 -> 11.49 NM remaining. These are local
  model scenarios, not actual race replay results.

## 7.5 — actual gate approach optimization

- A second independent physically re-simulated candidate merges repeated
  short course commands into one or two holds, using the original route's
  geographic anchors, including the precise original crossing of each gate.
  The remaining legs are re-sailed to their original anchors with updated
  time and wind. Every candidate checks land and the actual gate intersection.
- The new pass also operates on PARTIAL routes through the forecast horizon.
  It preserves the same completed gates, endpoint and remaining progress;
  it cannot sail beyond the available forecast or falsely mark a goal reached.
  Previously the stabilization pass immediately skipped partial routes.
- Smart search now ranks rapid large course changes lower, without banning
  any heading, imposing a physical turn penalty, or changing the classic
  search. Among completed candidates, the same 0.3% ETA tolerance (maximum 90
  seconds) applies; complexity ranks both total commands and rapid, large
  changes. All evaluated candidate paths remain eligible in the final selection.
- Map course labels appear once per visible held command, rather than many
  repeated labels along the same unchanged command. Actual simulated geometry
  and hourly route markers are retained; no cosmetic path straightening.
- Regression reconstructed from the screenshot (161/228 degrees at about 16°
  wind direction): partial route 13 -> 3 commands across gate and following leg,
  identical gate crossing and final position, 17 seconds faster in this
  synthetic scenario. The completed-route version of the same case was already
  solvable by 7.4. This is not a replay of the actual live race forecast.
- Previous polar calibration, TWA/HDG physics, race tab storage, forecast source,
  and land mask unchanged. Necessary tactical turns remain possible.

## 7.4 — fewer instructions, clear TWA vs HDG

- Re-simulate candidate course blocks up to 12 hours instead of 6, including
  a two-command alternative when a long chord is not viable and the original
  holds four or more different commands. Each accepted route still reaches
  every required mark and gate; no display-only straightening.
- In manual-sail modes, test a fixed signed Auto TWA hold with optional final
  HDG interception, as well as fixed-heading holds. Auto Sail remains exclusive
  of TWA mode. Same command count ties favor fewer completed holds under 30 min.
- The tooltip/table now separates steering commands from predicted heading.
  Changes-only mode includes actual steering changes plus mark passages; a
  forecast HDG shift inside one locked TWA is not counted as a command or
  tack/gybe. The angle profile displays the locked TWA and actual predicted HDG.
- Keep the 7.2 ETA allowance (0.3%, max 90 seconds), original search candidates,
  forecast, coast and 7.3 polar calibration unchanged. A faster complex route
  remains possible if the ETA difference is substantial.
- Synthetic tests: 24h oscillating HDG route 48 -> 4 commands; 4h locked TWA
  with rotating wind remains one command/zero manual changes. Fixed HDG stays
  constant and fixed TWA in steady wind stays constant. Manual-sail shifting
  wind regression 4 -> 3 selected commands versus 7.3. These are local model
  tests, not confirmation of live-game route performance or a guaranteed win.

## 7.3 global polar calibration

- Adjusted the independent global/Auto Sail speed estimate for Class40,
  Imoca 2018 and Foil MAX using 42 sparse performance observations shown on
  user-supplied screenshots. Corrections interpolate between measured wind
  and angle points; they taper to zero at 20 and 40 kn. Measured peak speeds
  and VMG constrain overshoots at observed wind slices.
- No changes to individual sail tables or the other four classes. Fixed-sail
  routing (including Auto TWA) remains an approximate model. No original
  game module or asset is bundled with this release.
- The 7.2 route stabilization, gate/land checks, forecast decoder, controls,
  UI and race storage are retained. The worker, fallback, tactical/night
  simulations and speed/polar chart all reference the new core.
- 54 regression samples/class, global MAE (kn), 7.2 -> 7.3:
  Class40 0.384 -> 0.111; IMOCA 0.381 -> 0.329; Foil MAX 0.767 -> 0.659.
  For wind >=25 kn: Class40 0.831 -> 0.189.
- 32 additional diagnostic samples/class, global MAE (kn):
  Class40 0.883 -> 0.240; IMOCA 0.815 -> 0.484; Foil MAX 0.974 -> 0.673.
  These wind-heavy samples were not used as calibration anchors. Results
  compare against the previously supplied local reference module, not the
  live server; residual error remains, especially between measured wind slices
  and in the low-angle conditions outside the calibration range.
- User-supplied peak/VMG at calibrated conditions: Class40 35 kn top 21.3 kn at
  155°, downwind VMG angle 161°; IMOCA 37 kn top 25.7 kn at 125°, downwind
  VMG angle approximately 143°; Foil MAX 35 kn top 38.9 kn at 145°, downwind
  VMG angle 160°. Those are fitted observations, not independent test data.
- Passed synthetic strong-wind routing, measured anchors, cloned auto boat,
  unchanged manual sails and uncalibrated conditions, the actual worker
  message handler with a mock forecast, and existing physics/gate/stability
  tests. Live browser/game and real-race ETA remain unverified.

## 7.2 course stabilization

- Both existing searches still run internally. For each completed route, test
  a direct passage or one tactical turn on each leg, plus longer safe heading
  holds that replace unnecessary short corrections. All candidate paths are
  sailed with the original numerical integrator, forecast, polars and land
  mask; gate crossings are checked on actual simulated segments.
- Keep the original search result as a fallback. Of the finished routes within
  0.3% modeled ETA (maximum 90 seconds) of the fastest found route, choose the
  one requiring the fewest control commands. No artificial speed penalty.
  A partial route is never substituted for a completed route. A genuinely
  faster complex route outside the margin can still be selected.
- Only a single selected route is displayed. Hovering now shows which command
  to hold and until what time. Actual heading can change during a locked TWA
  command; this is not necessarily a course command change.
- 7.0 model, polars, wind, and 7.1 layout unchanged. The optimization is
  conditional on the supplied forecast and estimated boat speed, not a proof
  of globally fastest real-game route.

## 7.2 synthetic verification (16 December 2026)

Command counts (including departure; classic / smart -> final):
beam reach 1 / 1 -> 1; downwind 10 / 9 -> 2; gently shifting wind 27 / 8 -> 2;
upwind 13 / 7 -> 2; changing wind and fixed sail 16 / 11 -> 4;
gate then point 5 / 3 -> 3; coastal detour 7 / 8 -> 3.
All selected ETAs in these fixtures matched the fastest tested candidate
(within rounding); these are synthetic cases, not actual race results.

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
  penalty. In 7.0/7.1 the displayed route was the fastest found among internal searches.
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

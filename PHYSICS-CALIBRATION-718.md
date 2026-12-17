# Physics and forecast calibration audit (7.17.4)
Baseline: main commit da063142abbe9b75bb9725c9926688e5d0ff88f5. Audit date 2026-12-17.
This branch is offline test tooling only; no website, worker, routing algorithm,
boat table or steering logic is altered. No user archives or reference binary
are committed. Do not deploy this branch as a performance upgrade.

## Results
Reference comparison uses the user's optional local reference module as a
black-box benchmark; this is not independently measured live gameplay.
13,838 speed cases (17 TWS values × 22 TWA values × every auto/fixed sail for
all seven classes) and 119 VMG scenarios. The mean absolute speed error in
knots is for fallback vs reference, not actual race speed.

| Class | Auto MAE | Fixed sail MAE | Auto MAE TWS >=25 | Max auto error |
|---|---:|---:|---:|---:|
| Class40 | 0.093 | 0.396 | 0.128 | 1.15 |
| MOD70 | 0.391 | 0.233 | 0.516 | 3.76 |
| IMOCA 2018 | 0.334 | 0.491 | 0.427 | 4.32 |
| LSK Mono | 0.072 | 0.518 | 0.114 | 2.37 |
| VOR65 | 0.209 | 0.446 | 0.266 | 2.89 |
| Naish | 0.363 | 0.145 | 0.553 | 4.40 |
| Foil MAX | 0.385 | 0.252 | 0.484 | 5.04 |

The worst case does not imply a continuous 5-knot route bias. No single global
factor is justified. Two rounded Class40 Genoa screenshot observations
at TWS 4, TWA 21/26 had fallback absolute errors 0.029/0.022 kn and
reference errors 0.018/0.006 kn. These are isolated rounded observations,
not a validation dataset, and do not establish end-to-end wind agreement.

* 12,000 independent vector/time interpolation comparisons against a
  double-precision oracle (including poles and dateline): max speed residual
  0.00000105 kn, max direction residual 0.000067 degrees for noncalm vectors.
  The tolerance accounts for production's intentional float32 cell blend.
* 2,856 command integration scenarios (1,428 each local/reference),
  across all classes, 5–180 minutes, 4–45 kn, HDG and TWA. Under constant
  wind the independent analytical rhumb-line endpoint max error was
  0.00000356 NM. Wind rotation tests keep HDG fixed when commanded and
  preserve locked TWA within 0.872 degrees (whole-degree/hysteresis behavior).
  These are synthetic mathematical checks, not game-tick verification.
* Four previous JSON export archives (7.7, 7.8, 7.11, 7.12; same run
  2026121600), 6,236 route segments, no missing forecast midpoints.
  Approximate midpoint recomputation average speed residual <0.0005 kn
  in each archive, average direction residual <0.003 degrees. This checks
  reproducibility of the planner's historical forecast crop, not game wind.
  Midpoints are approximations, especially on truncated final segments.
* All eight existing test suites passed, plus 693 local and 693 reference
  sail-advice comparisons. New guard tests pass, including missing/bad
  crop, duplicate observations, separate sessions/runs, insufficient data,
  known synthetic bias and reversed holdout bias.
* Existing debug helper has a potential corrupt-crop failure (short decoded
  data assigned into a zero-initialized array). checkedForecast rejects
  malformed crops and unavailable cells; production unchanged.
* Existing manual wind calibration changes tws/twd, but does not rotate/scale
  u/v used by the wind-particle visualization. This is a separate display
  issue under non-neutral settings, not evidence that the route speed or
  ETA is wrong. Neutral settings are unaffected; production unchanged.

## Usage (Node.js 22+)
    node calibration-718.test.mjs
    node weather-oracle-718.test.mjs
    node physics-audit-718.mjs /path/to/your-own-local-reference.wasm
    node replay-physics-718.mjs /path/to/your-own-local-reference.wasm /path/to/debug.json
    node evaluate-calibration-718.mjs [--reference /path/to/local.wasm] measurements.json debug1.json debug2.json ...

The measurement file is a JSON array with one record per actual game
observation. Required fields:
- source: "game-observation" (never a router projection or predicted waypoint)
- speedUnit: "kn", simulationSpeed: 1 (not accelerated game time)
- session: distinct capture/session label; split: "train" or "validation"
- time: UTC Unix milliseconds from actual game tick, lat/lon: actual signed
  decimal degrees, tws/twd: actual wind speed in knots and from-direction in
  degrees, heading and bsp: actual boat heading and speed
- boat: router boat key, sail: exact selected router sail or "auto"
- forecastRun: exact matching run ID, with complete local forecast crop.

Do not collect cookies, credentials, or authorization headers. Do not enter
future waypoint predictions as observations. Match time and position
precisely and do not mix different classes/sails, forecasts, or simulation
speeds. The current archives are only route predictions and all one run;
there are insufficient independent paired live observations.

Training uses robust speed ratios and circular wind offset. Validation is
chronologically later and disjoint by session and forecast run. Require >=30
training observations across >=2 sessions and >=2 runs, >=20 validation
observations across >=2 further sessions and >=2 further runs, and >=5 kn
wind range on each side. Factors are evaluated individually on withheld
data; improvements must exceed 10% and a practical error floor, with no
held-out session degraded. These are conservative engineering screens chosen
for this experiment, not statistical guarantees. A supported factor is only
a candidate for actual route replay and class-specific review, never a
recommendation to automatically update parameters. The evaluator writes no
settings and rejects unsupported model modes/ambiguous forecast archives.

## Release decision
Keep 7.17.4 and neutral calibration unless actual contemporaneous samples
demonstrate a reproducible difference and the candidate then improves
out-of-sample route replay without worsening gates, coast, turn stability or
ETA. Existing route exports and screenshots cannot answer the missing
live-game physics question by themselves.

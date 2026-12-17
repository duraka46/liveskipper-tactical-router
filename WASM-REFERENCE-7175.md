# Reference model integrity experiment — 7.17.5
Base: 7.17.4 (da063142abbe9b75bb9725c9926688e5d0ff88f5)

The current site already restores a locally imported reference through
IndexedDB and shares it between races through BroadcastChannel. The two
user-provided copies of the reference were byte-identical (122,908 bytes).
No game binary, copied polar table, or user race data is included in this branch.

## Findings and changes
All three speed modules in the active import graph (core-716, 7161,
7165) already call the same reference adapter. Race, Endurance, Adaptive,
refinement, VMG and sail advice use it when the module is active. The old
application can nevertheless enable Calculate once the forecast arrives,
before asynchronous reference restoration completes. Failed restores only
log an error; absent reference bytes allow the worker to use fallback
tables. The screenshot's status shows reference restoration succeeded in
that browser tab; it does not prove all historical routes used it.

Candidate 7.17.5 requires a supported, validated reference before any new
route, including night or background alert calculation. A worker must
confirm it loaded the module before it accepts routing work. A worker
failure may use the main thread only with validated reference still active.
Both forecast and reference must be ready. Restore and import are serialized
and stale requests cannot become ready. All race tabs retain the existing
shared IndexedDB and BroadcastChannel mechanism. Status is visible beside
Calculate and in the import panel; speed/VMG preview is withheld while
reference is unavailable. Route diagnostics record the active speed model.
Missing/corrupt reference intentionally blocks new route calculations rather
than silently using the existing fallback speed model. Users can re-import
their local compatible module if their browser clears the saved one.
Manual wind/speed/simulation calibration is left unchanged; a non-unit
speed factor intentionally changes the displayed/reference speed.
No changes to routing math, gates, land mask, stability, forecast, tables,
or reference adapter implementation. Old versioned files remain untouched.

## Tests
- 14,245 combinations of all seven supported classes, auto and fixed sails,
  TWS 2–50 kn, TWA 10–180 degrees. 42,735 equality checks across the three
  active speed modules: exactly equal to the existing reference call.
- 2,695 global-vs-best-explicit-sail checks: exact equality, including the
  sail advice helper; does not independently verify actual game sail labels.
- Separate Node worker tests: missing/invalid reference blocked, stale
  previous worker context not accepted. 7 Race, 7 Endurance, 7 Adaptive
  calculations with synthetic constant wind, a gate and a finish; all
  completed, both endurance selectors evaluated alternatives in all 7
  cases. Paths exactly identical to 7.17.4 with the same active reference.
  90 returned segment speeds checked against reference, all match.
  Background worker refuses missing reference.
- State guard tests: loading, missing, corrupt, unsupported class or sail,
  concurrent restore/import ordering, stale generation and error recovery.
- All existing eight test suites passed, including 693 local and 693
  reference sail-advice comparisons.
- Syntax checks passed for all new JavaScript modules.

## Remaining release gate
A Playwright browser scenario is included for IndexedDB auto-restoration,
three regatta tabs, invalid import, and all three strategies. It could not
be executed: the Chromium launcher is installed but its actual browser binary
is missing in the execution environment. Therefore do not treat this as a
verified browser release. The main branch and deployed site remain 7.17.4.
The synthetic worker results establish no live-game ETA guarantee;
the speed model itself is not calibrated to independently measured telemetry.

## Reproduce
    node reference-guard-7175.test.mjs /path/to/local/reference.wasm
    node reference-worker-7175.test.mjs /path/to/local/reference.wasm
    # In a local environment with Playwright/Chromium installed:
    python -m http.server 8766 --bind 127.0.0.1
    node reference-browser-7175.test.cjs /path/to/local/reference.wasm

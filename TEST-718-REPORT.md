# 7.18 fine search — extended regression report (17.12.2026)

**Decision: KEEP 7.17.4. No production merge or deploy.** Base SHA: `da063142abbe9b75bb9725c9926688e5d0ff88f5`. This branch adds isolated modules and scripts; no active entrypoint, worker, polar, map, weather or app files were changed.

## Scope and method

- Baseline is exactly the 7.17.4 source ZIP and main commit. Prototype is the previously delivered fine experiment (12 coarse trials, up to 6 extra local trials, shifts ±1/5 min and ±1° around the best current-forecast balanced coarse candidate; shared cooperative 8 s budget).
- 28 local-table fixtures: all seven classes × four wind regimes (steady, shifting, storm, light). 16 reference-WASM fixtures: four classes (IMOCA, Foil MAX, VOR65, MOD70) × those regimes. One extra Class40 synthetic island/narrow-gate fixture. Each ranks the same seed/direct and coarse/fine alternatives in Endurance and Adaptive: 90 local-neighborhood comparisons, not 90 actual races.
- Three synthetic stress weather fields (two perturbations, one current) are not independent historical GFS cycles; identical inputs in both variants. Existing physical replay and gate checks; reject candidate whose stored and replay current ETA differ by over 60 s. Fine batch replay separate to preserve the existing 24-candidate API limit.
- Safety criterion for this review (chosen conservatively, not an existing game rule): no gate or finish worse by >1 s in any replay scenario, no increase in commands/rapid/alternating/hard/sharp turns or summed tacks/gybes. Material = passes criterion and at least 10 s finishing improvement in any scenario. A later gate can be tactically justified, so violating this criterion is not proof of an invalid physical route.
- Two historical Foil MAX diagnostic crops (versions 7.11 and 7.12, same GFS ID 2026121600) were also inspected through the direct/strategic search with the actual land mask. Neither had eligible first-leg strategic seed; both bypassed this prototype. 7.12 additionally passed the full selector comparison (both modes). Missing independent preceding GFS and real VOR65/MOD70 race exports; no live game telemetry, browser workflow or live deployment test.
- Runtime: single measurements, jobs were run concurrently; wall-clock figures are indicative, not browser runtime guarantees. The timing ratio concerns neighborhood only except the separate full-selector table. No external reference WASM binary or user debug JSON is copied to this public branch.

## Results

All 8 original test scripts + prototype test + extra safety test passed (10 scripts). Optional validated WASM reference loaded; 693 sail-advice comparisons across seven classes passed using tables and separately 693 using the reference. Extra test checked 9 bypass conditions, blocked land, cancellation, immutable seed and missing-GFS/partial/cancel selector fallback. All original coarse candidate IDs were preserved in the 45 neighborhood fixture comparisons. All valid candidate tracks had confirmed gate count, chronological samples and land checks where applicable.

| Neighborhood fixture set | Scenarios | Mode comparisons | Same selected candidate | Material improvement | Conservative criterion violated | Current finish slower >1 s | Median added neighborhood time |
|---|---:|---:|---:|---:|---:|---:|---:|
| Local table | 28 | 56 | 34 | 8 | 11 | 3 | +44.8% |
| Reference WASM | 16 | 32 | 18 | 4 | 4 | 0 | +46.0% |
| Synthetic coast/narrow gate | 1 | 2 | 2 | 0 | 0 | 0 | +89.6% |

### Local neighborhood detailed results

Positive seconds = earlier finish in the current artificial forecast. PASS means conservative criterion passed. These are selection results within the same eligible seed neighborhood, **not full route selection**.

| Fixture | Endurance Δ finish s | Criterion | Adaptive Δ finish s | Criterion |
|---|---:|---|---:|---|
| class40/steady | +0.00 | PASS | +0.00 | PASS |
| class40/shift | +0.00 | PASS | +0.00 | PASS |
| class40/storm | +0.00 | PASS | +0.00 | PASS |
| class40/light | -18.28 | FAIL | -18.28 | FAIL |
| imoca2018/steady | +0.00 | PASS | +0.00 | PASS |
| imoca2018/shift | +56.89 | PASS | +56.89 | PASS |
| imoca2018/storm | -0.47 | FAIL | +3.59 | FAIL |
| imoca2018/light | +0.00 | PASS | +0.00 | PASS |
| naish/steady | +0.00 | PASS | +0.00 | PASS |
| naish/shift | +491.91 | FAIL | +491.91 | FAIL |
| naish/storm | +0.00 | PASS | +0.00 | PASS |
| naish/light | +0.00 | PASS | +0.00 | PASS |
| vor65/steady | +0.00 | PASS | +5.20 | PASS |
| vor65/shift | +0.00 | PASS | +0.00 | PASS |
| vor65/storm | +2.29 | PASS | +2.29 | PASS |
| vor65/light | -33.89 | FAIL | +0.00 | PASS |
| lskmono/steady | +0.00 | PASS | +0.00 | PASS |
| lskmono/shift | +0.00 | PASS | +0.00 | PASS |
| lskmono/storm | +0.00 | PASS | +0.00 | PASS |
| lskmono/light | +0.00 | PASS | +0.00 | PASS |
| mod70/steady | +0.00 | PASS | +0.00 | PASS |
| mod70/shift | +188.88 | FAIL | +188.88 | FAIL |
| mod70/storm | +17.74 | PASS | +17.74 | PASS |
| mod70/light | +0.00 | PASS | +0.00 | PASS |
| foilmax/steady | +0.00 | PASS | +0.00 | PASS |
| foilmax/shift | +12.15 | PASS | +12.15 | PASS |
| foilmax/storm | +32.65 | FAIL | +32.65 | FAIL |
| foilmax/light | +33.23 | PASS | +33.23 | PASS |

### Reference neighborhood detailed results

| Fixture | Endurance Δ finish s | Criterion | Adaptive Δ finish s | Criterion |
|---|---:|---|---:|---|
| imoca2018/steady | +1.38 | PASS | +1.38 | PASS |
| imoca2018/shift | +56.05 | FAIL | +56.05 | FAIL |
| imoca2018/storm | +0.00 | PASS | +0.00 | PASS |
| imoca2018/light | +0.00 | PASS | +0.00 | PASS |
| foilmax/steady | +0.00 | PASS | +0.00 | PASS |
| foilmax/shift | +67.28 | PASS | +67.28 | PASS |
| foilmax/storm | +0.00 | PASS | +0.00 | PASS |
| foilmax/light | +0.00 | PASS | +0.00 | PASS |
| vor65/steady | +0.00 | PASS | +0.00 | PASS |
| vor65/shift | +59.58 | FAIL | +59.58 | FAIL |
| vor65/storm | +7.31 | PASS | +7.31 | PASS |
| vor65/light | +0.00 | PASS | +0.00 | PASS |
| mod70/steady | +0.00 | PASS | +0.00 | PASS |
| mod70/shift | +0.00 | PASS | +0.00 | PASS |
| mod70/storm | +3.81 | PASS | +3.81 | PASS |
| mod70/light | +7.34 | PASS | +7.34 | PASS |

Examples: Class40 light wind selected a route arriving 18.28 s later; VOR65 light Endurance 33.89 s later. Naish shifting had 491.91 s finish gain but 264.85 s later first gate; fails conservative criterion, not necessarily tactically invalid. IMOCA shifting current finish 56.89 s earlier in local neighborhood; full selector did not invoke fine refinement for that case.

## Isolated guarded full-selector integration

New module `endurance-select-718-integrated.js` is never imported by the active app or worker. It first chooses the 7.17.4 coarse result as usual. The extra fine batch is filtered against that result and accepted only if it improves finish by ≥10 s in at least one stress scenario, does not worsen any real gate/finish >1 s or current physical ETA, does not increase maneuver counts, and wins the appropriate ranking without degrading confirmed Adaptive to fallback. Otherwise keep the original selection.

| Set | Full selector comparisons | Improved current forecast finish >1 s | Same ETA within 1 s | Slower >1 s | Fine attempted | Median added selector time when fine attempted |
|---|---:|---:|---:|---:|---:|---:|
| Local (includes historical bypass) | 24 | 3 | 21 | 0 | 14 | +33.4% |
| Reference WASM | 8 | 0 | 8 | 0 | 4 | +27.8% |

Three local full-selector improvements: MOD70 storm Endurance 17.74 s; Foil MAX shifting Endurance and Adaptive 12.15 s each. All other 29 full-selector comparisons same current ETA. No gate/finish regression >1 s across corresponding selected replay rows in these 32 comparisons. None of the eight reference full-selector comparisons gained ETA. Same saved Foil MAX historical ETA in both modes. These results do not prove all real races or browser paths have no regression.

## Reproduce

Run from root of a separate checkout on this experiment branch. Existing main is untouched.

```sh
for f in *.test.mjs; do node "$f" || exit 1; done
node benchmark-fine.mjs                       # all seven classes local tables
node benchmark-coast.mjs
node benchmark-reference.mjs /path/to/authorized/reference.wasm imoca2018 foilmax vor65 mod70
node sail-advice-7163.test.mjs /path/to/authorized/reference.wasm
node benchmark-integration.mjs class40/shift mod70/storm vor65/steady foilmax/storm
node benchmark-integration.mjs imoca2018/shift class40/light vor65/light foilmax/shift foilmax/light mod70/shift naish/shift
LS_HISTORICAL_DIR=/path/to/private/debugs node benchmark-fine.mjs historical
LS_HISTORICAL_DIR=/path/to/private/debugs node benchmark-integration.mjs
```

For reference integration, run in same process with `loadReference` before importing benchmark-integration.mjs and provide synthetic case args. Existing historical fixtures and optional binary remain private. Synthetic logs can vary at the cooperative scan deadline; keep exact environment and repeat timings before a release.

## Release decision

Do not deploy the unguarded prototype: 15/90 conservative criteria failures, including three slower current forecast finishes. Guarded integration avoids regressions in tested cases but meaningful gain appeared in only 3/32 full selector comparisons, all local-table mode and two were the same weather fixture ranked twice. No demonstrated gain on reference full-selector inputs, or actual game route. Additional runtime is real. Retain the prototype and guard on isolated branch as a research candidate; next prioritize archived, same-start real multi-GFS race fixtures, profile the candidate generation bottleneck and calibrate exact physics from actual samples rather than increasing attempts. No changes to Race, UI, settings, land or polars.

# Long-race tactical experiments (2026-12-17)
Baseline: 7.17.5, main c3a9d2a5d36fd95dde1a1b0d2d968ba69dff1aec.
Offline branch only. No production worker, page, reference adapter, boat polar,
or existing router file has been changed. No reference binary or private race
archives included. The optional local reference file is used as a black box.

## Confirmed candidate-generation problem
The generator uses a maximum-evaluation cap and a width of 48. A gate can
produce up to 27 headings (9 samples, each +/-1 degree and rounded heading).
With several mandatory gates, expansion can exhaust the total budget before
the final gate and return [] even if there are feasible routes. This is a
loss of alternatives, not proof that the published route cannot pass gates.

The experimental module reserves evaluation capacity for all remaining
mandatory marks. No gate/physics/tack/heading/geography policy is changed.
It never expands the original width, or raises the evaluation limit. It is
identical for the ordinary 2- and 3-gate fixtures (complete result equality).
The conservative upper-bound width can prune some alternatives when a
large-gate race actually requires fewer distinct headings than the worst
case. It is not a proof of globally optimal route quality.

Nine synthetic fixtures, all with the local reference model. Every returned
experimental plan (81) was replayed against the unchanged validator, with
all required marks and <1-minute ETA disagreement. Cancellation, missing
wind, all-land and insufficient-budget tests return no invalid route.

| Boat | Gates | Budget | Old alternatives | New alternatives | New ETA (h) |
|---|---:|---:|---:|---:|---:|
| Class40 | 2 | 3000 | 9 | 9 | 46.89 |
| Class40 | 3 | 3000 | 9 | 9 | 57.47 |
| Class40 | 5 | 3000 | 0 | 9 | 120.25 |
| VOR65 | 8 | 1200 | 0 | 9 | 128.76 |
| IMOCA 2018 | 12 | 3000 | 0 | 9 | 116.36 |
| MOD70 | 5 | 3000 | 0 | 9 | 58.92 |
| Foil MAX | 6 | 3000 | 0 | 9 | 54.35 |
| Naish | 5 | 3000 | 0 | 9 | 15.28 |
| LSK Mono | 5 | 3000 | 0 | 9 | 34.55 |

The experiment's candidate generator took roughly 0.39-1.93 seconds
in these runs; these are workstation timings, not browser guarantees.
On the seven multi-gate fixtures that previously returned no alternatives,
the new generator had 63 independently replayed complete alternatives.

### Integration check
Identical Race isochrone base (fast quality, 60-minute search layers), prior
and current synthetic wind, existing Endurance/Adaptive selection, no strategic
scan in the isolated comparison. No changes to the selector apart from swapping
the underlying direct generator in a separate local module directory. Every
selected plan is replayed with mandatory marks and ETA checks.

| Fixture | Old Endurance/Adaptive | New Endurance/Adaptive | Adaptive ETA old -> new (h) |
|---|---|---|---|
| Class40, 2 gates | confirmed (10 candidates) | identical (10 candidates) | 46.61 -> 46.61 |
| Class40, 5 gates | unavailable (Race fallback) | confirmed (10 candidates) | 120.32 -> 119.92 |
| VOR65, 6 gates | unavailable (Race fallback) | confirmed (10 candidates) | 103.96 -> 99.56 |
| IMOCA, 5 gates | unavailable (Race fallback) | confirmed (10 candidates) | 72.31 -> 69.94 |

These are synthetic comparative results from isolation of the direct
generator. Real production also has other alternatives and strategic scan;
the differences are not guaranteed real-race time gains.

## Receding-horizon tactical choice experiment
The production ranker compares fixed geometry under two forecast cycles.
A sailor can recalculate after the next forecast, so full-route fixed replay
is not sufficient to evaluate early actions. The new offline evaluator
executes the actual HDG/TWA orders for six hours and evaluates a physically
feasible suffix from the resulting position. It never uses withheld fields
in selection. If a candidate crosses the first gate inside the window,
cannot sail, misses weather coverage, or cannot complete within the horizon,
it is rejected, not cosmetically repaired. It is deliberately limited to
the first leg. Selection tests up to six unique eligible candidates and
requires a >=5-minute training-scenario max-regret improvement over Adaptive,
<=10-minute current promised ETA degradation, no increase in first-window
command count, and <=15-minute next-gate degradation. These thresholds
are uncalibrated engineering guardrails, not inferred from live data.

Fields are smooth, deterministic synthetic fronts, corridors, calm pools,
steady and rotating winds, with two prior/current training forecasts and two
different held-out synthetic weather fields. The benchmark uses real router
isochrones (fast quality with coarse 60-minute layers), strategic scan and
existing rankers. Internal integration remains unchanged. This tests tactics
not live prediction skill. Direct suffix is a feasible bound, not a global
optimum. Secondary tests also compare fast isochrone suffixes with direct
suffixes; these can reverse a result, so the new score is not release-ready.

### Results and deployment decision

15 distinct fixtures (all seven classes; 16.64–100.86 hours in baseline
current forecast), 1,488 strategic trials, 30 withheld weather/fixture pairs.
All 30 direct recourse evaluations completed for all four strategies.
No user telemetry was used. Additional repeated VOR65 stronger-suffix run
is excluded from aggregate counts.

| Strategy | Mean arrival delay vs Race (min) | Mean change in worst of two arrivals (min) | Wins / losses / ties vs Race |
|---|---:|---:|---:|
| Race | 0 | 0 | — |
| Endurance | +17.76 | +29.28 | 6 / 12 / 12 |
| Adaptive | +17.76 | +29.28 | 6 / 12 / 12 |
| Experimental rolling selection | +13.01 | +20.62 | 7 / 11 / 12 |

These are direct-suffix counterfactuals, not measured finish times;
ties within 0.1 minute. Fixed-geometry replays completed in 29 of 30
pairs per strategy; numbers with failed finishes are not averaged as zero.
The experiment changed 3 of 15 selected first plans compared with Adaptive.
It improved the mean direct-suffix arrival by about 4.75 minutes vs
Adaptive across the 30 pairs, but was still worse than Race in aggregate.
The worst individual recourse loss vs Race was 180.82 minutes, shared
by the three robust strategies. Future wind pattern distribution is
artificial, and cannot settle which mode is best in actual competition.

More importantly, the stronger suffix check on the three long fixtures
and one repeated short VOR65 case found the direct-suffix improvement could
disappear or reverse when the continuation is itself optimized with
isochrones. Example: the 83.74h IMOCA calm fixture's western held-out
scenario improved from 100.01h to 97.60h with direct suffix, but the
better suffix made Adaptive 95.33h and experimental 96.56h. The initial
ranking is sensitive to its surrogate continuation solver. Do not deploy
it. A real rolling policy benchmark needs multiple independent actual
forecast cycles, genuine game positions and orders, earlier checkpoints
and optimized suffixes for all compared choices. Use race updates to
validate positions and actual speed separately from future weather error.

The multi-gate budget fix is a separate, bounded candidate-generation
experiment with clear positive evidence in the isolated 5–12 gate tests.
Keep it under review for a narrow future patch; do not combine this change
with the unproven rolling scorer. Preserve 7.17.5 main.

### Additional safety and runtime checks
Two more five-gate tests (synthetic island avoidance, and crossing the
dateline) both passed with nine physically replayed alternatives each.
There are therefore 99 validated candidate paths across eleven generator
fixtures, including the two short-track equality cases.
The exploratory complete five-gate strategic scan (both old and new
searches) had not returned its final comparison after about five minutes
and was stopped. No end-to-end speed improvement is inferred from this run.
The existing strategic scan may require many suffix searches and the budget
fix may allow previously discarded suffixes to survive; whole-router runtime
must be tested before deployment. This is the remaining release blocker.

## Reproduction
Use Node 22+ (tested with Node 24). Supply your own existing local reference
file. Never upload the reference file or private telemetry to this branch.

```sh
node rolling-tactics-718.test.mjs /path/to/local/reference.wasm
node budget-718.test.mjs /path/to/local/reference.wasm
node budget-coast-718.test.mjs /path/to/local/reference.wasm
LS_REFERENCE=/path/to/local/reference.wasm node benchmark-long-tactics-718.mjs 0 1 2 3 4 5 6
LS_REFERENCE=/path/to/local/reference.wasm node benchmark-long-tactics-718.mjs 7 8 9 10 11
STRONG=1 LS_REFERENCE=/path/to/local/reference.wasm node benchmark-long-tactics-718.mjs 2 12 13 14
# Make a separate local sibling directory; do not overwrite the baseline:
mkdir -p ../integration
cp *.js ../integration/
cp endurance-candidates-budget-718.mjs ../integration/endurance-candidates-7171.js
node budget-select-integration-718.mjs /path/to/local/reference.wasm
FULL_SCAN=1 node budget-select-integration-718.mjs /path/to/local/reference.wasm
```

All existing test modules passed with their intended arguments: Adaptive,
reference guard, reference worker, route alerts, replay, sail advice,
strategic scan, strategic neighborhood, tactical refinement, wind barbs.
Reference guard rechecked 14,245 samples, 42,735 core comparisons and 2,695
auto-sail samples; worker checks cover every class and all three strategies.
No production file was modified during this experiment.

# 7.18.28 — Whale incumbent ETA protection

Only Xmas Whale. Same physical inputs, forecast, calibrated wind and
reference WASM bytes reuse the exact verified schedule, including after
restoring the saved race snapshot. Changing position, tick, wind, target
scope, horizon or other routing settings invalidates this exact cache.

The strict TWA solver now ranks all physically verified complete historic
plans by actual ETA, rather than taking the first exact archived match.
When a plot is no longer exact, re-sail the original TWA commands from the
current start using clock and duration schedules, and audit the result.
Try limited local repairs of promising slightly missed historical gate
intercepts even when a slower complete candidate exists. Keep both
first-gate and whole-course histories. Preserve the exact earlier
verified plan on ties. No historic absolute ETA is blindly carried over.

Tests: five identical-key lookups; changed inputs and unverified route
rejection; scope switching; real game export with multiple separately
simulated complete candidates, five orderings; integrated same-origin
gate fixture; existing Whale and other-class worker selector tests.
Private game exports and reference WASM are not included.

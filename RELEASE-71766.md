# 7.17.66 — preserve verified background opportunities

- Retain the established foreground solver, six-history archive, and all current boat physics unchanged. Each race retains up to two independently audited background candidates (newest and earliest ETA) in a separate local-storage key. A dismissed alert does not erase the candidate. A cancelled/stale background task cannot write a candidate.
- Both background and manual calculations supply the established history to the final audit. Additional background candidates are re-simulated from current inputs and can only replace a verified complete incumbent if their verified ETA is earlier. Gate, land, horizon and integer commands remain subject to the existing final audit. Previously predicted ETAs are never assumed valid under a changed forecast or start.
- Alert text shows both re-simulated previous ETA and new ETA. The user's boat and active plan are not changed automatically.
- Reject a forecast older than one already loaded, including rollback of a revision within the same cycle; accept an earlier-than-usual publication of a new cycle. Keep the publication timestamp visible on subsequent checks.

## Validation

Run `node memory-71766.test.mjs /path/to/sim_core.wasm`, `node background-71766.test.mjs /path/to/sim_core.wasm`, and `node regression-71766.test.mjs /path/to/sim_core.wasm`. The first includes all eight boat types; the second runs Race, Endurance, Adaptive through the current worker; the third checks identical production/update paths with no archived candidate across the standard classes and verifies the serial/parallel results. Real user-exported data were tested locally, not committed. Browser UI and actual game collision behavior are not reproduced by Node tests.

The archive is bounded and stores local browser data only. It cannot guarantee that an old ETA remains achievable after movement or a forecast change, nor that a heuristic search found the global optimum.

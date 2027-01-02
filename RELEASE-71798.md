# 7.17.98 — SolOceans and Tall Ship
- Enable SolOceans (reference boat ID 7) with Foresail, Genoa Jib, Code 0 and Spinnaker.
- Enable Tall Ship (reference boat ID 15) with ForeSail, Mizzen and Jigger.
- Support Auto Sail and manual sails, and import matching official races from the upcoming/archive catalog.
- Require the locally stored original reference WASM and verify class/sail fingerprints. No estimated polar, or bundled game WASM.
- Only the new classes select the new versioned region-specific workers. The prior route solver and old class worker paths are unchanged. Existing race storage is retained.
- Validation: 77,868 reference polar evaluations; all existing class guards unchanged; 13 full synthetic two-gate worker runs including all seven manual sails and all three region-specific workers, command audits, repeated runs, monitor comparisons; official catalog snapshots for both upcoming races; static UI wiring and JavaScript syntax checks.
- Limitations: no actual future race weather yet; full Chromium UI run unavailable in the test environment (browser executable missing). No claim of future real race ETA validation.

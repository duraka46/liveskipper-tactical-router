# 7.17.6 — Long-distance routing preview

The existing 7.17.5 main entry point remains unchanged. Open preview-7176.html for the experimental routing engine. Both versions use the existing saved settings and local reference WASM; no reference binary is distributed.

- Staged long-distance strategic search, with bounded search time, multiple gates and hybrid route continuations.
- Endurance/Adaptive retains the legacy recommendation when the new recommendation cannot satisfy the current and prior forecast comparison guard.
- No additional artificial tack/gybe/sail-change time penalties. Hybrid candidates must improve ETA and meet command/rapid-turn constraints. Gate order and coast collision replay are checked.
- Fixed-heading direct probes terminate once a gate can no longer be reached in the required direction, without changing successful probe results in 560 deterministic cases.

Validation: worker tests for seven classes and Race/Endurance/Adaptive, 90 reference speed checks; 560 direct probes (328 hits, 232 misses; 49.15% fewer wind queries for these probes); selection guard; island and antimeridian five-gate tests. Synthetic 5-minute-primary-step race scenarios with approximate courses: MOD70 2107 NM, calm zone, Endurance/Adaptive 114.623h to 103.461h. VOR65 825 NM, front, Race 50.996h to 50.900h; Endurance/Adaptive retained legacy 51.022h. These are simulated weather fixtures, not a forecast or actual race performance. Browser end-to-end automation could not launch because the Chromium binary was unavailable. Preview only until real-race and browser validation.

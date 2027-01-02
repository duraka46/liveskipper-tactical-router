# 7.18.15 — independent offshore corridors for Galápagos
- Scope: reference-WASM Xmas Whale, next gate Sud des Galápagos, long ocean approach from the west. No other class, polar, weather interpolation, timing, forecast horizon, or stored race changes.
- Two independent virtual offshore probe bands are searched starting at the actual boat position on the active forecast. These are internal search targets only, never race waypoints. The solver independently replays all probe commands to the actual directed gate and searches the remaining approach.
- Compare complete strictly audited routes by next-gate ETA. Require normal north-to-south approach, buoy clearance, land checks when enabled, and actual whole-degree command replay. Retain the incumbent when no faster valid path is found. No positioning or ETA after the gate.
- Fixed search work, no device-speed or time-based early exit. Added computation applies only to the scoped approach.

# 7.18.24 — Jakarta approach / detailed local coastline

The OSM coastline patch is selected automatically when a start or mark is near its
coverage. All other regions retain their existing land masks and worker entry
points. The new regional worker and every nested worker share the same data.
No sail polar, GFS interpolation, maneuver cost, Whale steering policy or search
quality setting is changed.

## Data and license

- Coverage: 105.5–108.5° E, 6.5–4.5° S.
- Source: [OSM land polygons, split WGS84](https://osmdata.openstreetmap.de/data/land-polygons.html),
  snapshot 2026-12-29 11:00 UTC. © OpenStreetMap contributors.
- The three `jakarta-coast-71824-*.json` files are derived OpenStreetMap data,
  available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  [Attribution](https://www.openstreetmap.org/copyright) is also visible on the map.
- Rebuild from the extracted source shapefile with `ogr2ogr -f GeoJSON -spat 105.5 -6.5 108.5 -4.5 -clipsrc 105.5 -6.5 108.5 -4.5 -lco COORDINATE_PRECISION=9 jakarta-crop.json land_polygons.shp`, then
  `python build-jakarta-coast-71824.py jakarta-crop.json . --source-date 2026-12-29T11:00:00Z`.
  Requires Python, Shapely 2.x and pyshp. The original source is provided by
  [OSM data](https://osmdata.openstreetmap.de/download/land-polygons-split-4326.zip).
- 180 distinct union land polygons (8 on the old Natural Earth mask in this
  coverage), 35,116 encoded vertices, 212 occupied 0.1° cells. The combined
  asset size is 208,128 bytes. No deliberate safety buffer or simplification
  is applied to collision geometry; coordinates are quantized at 1e-8 degree.
  Game collision geometry may differ from OSM.

## Verification

- 9,060 points and 9,060 line segments compared independently to the source
  Shapely union, including probes on and around small islands: zero mismatches.
- Regional worker/display agreement, segment symmetry, cross-patch delegation,
  unchanged distant regions, corrupt/missing asset rejection:
  `node jakarta-coast-71824.test.mjs`.
- 60/60 small consecutive map pans reuse the rendered coastline cache, with
  visible tile culling at high zoom (instrumented canvas test).
- Exact same saved race forecast and WASM: the parallel pair search finished
  both branches in both versions, with identical path arrays and ETAs.
  One measured run: 33.446 s old / 32.436 s new; timing varies by hardware.
  This is the pair search time, not the total final route optimization time.
  The existing saved 25-command plan also passed the independent full
  printed-command replay with zero gate-time and location drift on both masks.
- 300,000 short offshore land checks: warmed runs 18.6–25.6 ms old,
  20.2–30.3 ms new. Local mask construction after the global mask was loaded
  took about 101 ms in the test. Render-only subpixel geometry reduction and
  cache do not change routing physics.
- Whale exclusive locked-TWA policy tests passed; the previous regional worker
  files and routing algorithms remain unchanged outside the patch.
- Live deployed browser and in-game collision equivalence are not certified
  by these tests. The local browser launcher was unavailable.

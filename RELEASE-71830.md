# 7.18.30 — Galápagos high-resolution local coast

Galápagos only, for every boat class whose start or target is near the
archipelago. Original world/Norway/Svalbard/Jakarta coastal handling is
unchanged outside the patch. Galápagos data are lazy-loaded.

Source: OpenStreetMap contributors, OSM split land polygons WGS84
snapshot dated 2026-12-29 11:00 UTC, ODbL 1.0.
https://osmdata.openstreetmap.de/data/land-polygons.html
https://www.openstreetmap.org/copyright

- Bounds -94° to -88° WGS84 longitude, -3° to 2° latitude. Spatial
  extract of the existing source, unioned to 171 land polygons,
  50,617 tile vertices, 152 nonempty 0.1-degree cells. No simplification.
  Gzip/delta encoding and 0.01-degree edge bins, checksummed data parts.
- Map and routing workers share the same actual geometry. Rendering is
  cached and tile-indexed. An additional small 0.02 NM (~37 m) shoreline
  clearance applies to local route collision checks only; it is not
  baked into the drawn coastline or applied to gate buoys or the world.
- Prior route cache cannot bypass the new collision mask. Unsafe prior
  displayed routes invalidate, and prior commands are only reused after
  independent integration against the new mask.
- When a previously fast Whale plan crosses a newly detected island,
  try up to two bounded local reopening searches from audited command
  prefixes. Re-sail the complete joined plan with the real gate, do not
  snap positions or add synthetic race marks.
- Exact geometry and OSM independent intersection tests: 3,200 randomly
  sampled points/segments, zero mismatches; no missed original collisions
  with the clearance. Local rock, open water, checksum/asset failure,
  worker selection and cache invalidation tests included.
- This is virtual-racing land data, not a certified reproduction of the
  game's proprietary collision geometry. Small discrepancies can remain.

No private user exports or WASM are included in this release.

Validation with the private 06Z Whale gate export: the old 17:07:55 ETA
crossed detailed land near 02:52:49 and therefore was not eligible.
A repaired locked-TWA worker route, using the candidate from a prior
exact-coast trial as another seed, reached the gate at 18:02:12 with
the 0.02 NM guard. Independent OGR comparison found no land intersection
and minimum shore distance 0.02549 NM. The prior route was preserved
only as a repair hint. 24 automated regression tests passed.

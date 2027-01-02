# Detailed coastline around Bodø, Norway (7.17.57)

Independent regional dataset: **© OpenStreetMap contributors**, available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright).

Source: [OSM land polygons](https://osmdata.openstreetmap.de/data/land-polygons.html), split WGS84 archive [land-polygons-split-4326.zip](https://osmdata.openstreetmap.de/download/land-polygons-split-4326.zip). Source data timestamp in archive README: 2026-12-15 07:00 UTC. Archive packaged 2026-12-16. The numbered JSON files and manifest are the ODbL regional derivative; they are independent of the router source code and other land datasets. The source coastline is not guaranteed to match the game's server collision mesh.

Coverage: 12.0°E–14.6°E, 66.6°N–67.6°N. The regional extraction unions overlapping split shapes, clips to the region and exact 0.05° cells, preserves all resulting polygons, quantizes clipping intersections at 1e-8 degrees, and gzip-compresses variable-length integer deltas. There is no geographic simplification or minimum island size. Land and sea are still tested geometrically, not as a raster. Map strokes omit artificial tile seams. Render geometry is omitted from routing workers. The secondary index uses 0.005° cells without altering the underlying geometric test.

Reproduce: extract the archived shapefile and index; install Python `shapely` and `pyshp`; run `python build-norway-coast-71757.py /path/land_polygons.shp /path/out --source-date 2026-12-15T07:00:00Z`. Source content evolves; reproduce the same timestamp using the archived source snapshot. The manifest contains uncompressed content lengths and SHA-256 digests. Source code is included separately.

Outside this regional rectangle, the prior base and Galicia layers remain unchanged. Old race settings, search modes, polars, stepping and tactical parameters are unchanged. The new data loads only for courses geographically relevant to Norway; all other courses still use the original worker.

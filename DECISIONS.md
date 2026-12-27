# Omnidash — decision log

## D001 — Geographic and temporal organising principles (2026-12-25, agreed direction)

Human goal: aggregate diverse openly accessible geographic data, explore by location, retain cross-platform access and keep future VR/AR options open. The map is the main organising surface rather than a conventional collection of dashboard cards. Time is integral to data interpretation. Prefer a coherent initial vertical slice over simultaneous integration of all feeds.

## D002 — Initial architecture and technology direction (2026-12-25, agreed in principle; initial scope)

- Web: TypeScript, React and Vite, with PWA installability deferred; MapLibre GL JS for the initial map. Use a suitable, licensed OpenStreetMap-derived basemap provider, not an assumption of unrestricted public tile-server use.
- Backend: Python and FastAPI, with a small adapter per upstream source. Centralise keyed requests, rate limits, caching and transformation; expose an ordinary HTTP API rather than coupling connectors to the map renderer.
- Storage: SQLite for modest local cache and bounded history where terms permit. Revisit PostgreSQL/PostGIS only when actual spatial indexing, concurrent use or volume requires it. Avoid a broker or distributed data platform initially.
- Packaging: Docker is the intended portable runtime. Develop and verify the ordinary local entry point before claiming deployment support.
- Future display: consider Cesium (including Cesium for Unreal) for a separate immersive client. MapLibre is recommended for the initial web interface; no XR renderer selected or implementation authorised.

Rationale: portable clients, familiarity with Python, independently testable feed adapters, low initial operational costs and an explicit boundary between data and presentation. See [MapLibre](https://maplibre.org/projects/gl-js/) and [Cesium](https://cesium.com/platform/cesiumjs/). See the runbook for tested components. Stage 1 was accepted for browser use. Physical device testing, installation and offline support are deferred. Docker and persistent storage remain prospective.

## D003 — Spatial and temporal contract (2026-12-25, agreed principle; schema proposed)

Use standard interoperable geographic coordinates (WGS84 longitude/latitude; explicitly tagged source CRS where transformation is needed). Represent points, lines and polygons with GeoJSON-compatible features; keep raster/time-series imagery as layer descriptors (OGC WMS/WMTS or tiled imagery as appropriate), not converted into fake vector features. The API should filter by bounding box, layer and time, using a lightweight layer catalogue; an individual connector may need polling or streaming depending on its provider.

Each observation or item must carry provenance (source plus attribution reference), stable source identifier where available, observation/valid timestamp in UTC, retrieval time, and a freshness/quality status. Distinguish directly observed, estimated, predicted and historical data; retain altitude with declared units/datum when relevant. Preserve unknown rather than inventing accuracy. Each layer declares access terms, expected refresh interval and permissible retention. Define error/stale/no-coverage states explicitly. Exact schema, bounds, cache TTLs and history policy remain to be designed against first feeds.

## D004 — First delivery direction (2026-12-25, agreed in principle)

Establish a usable map and layer framework, add local forecast, animated precipitation radar and river gauges, then live buses. These exercise tabular/time series, imagery and moving points. Actual feed and basemap selection depends on documented permissions, geographical coverage, and feasibility checks. See [PLAN.md](PLAN.md) for the proposed tests and progression.

## D005 — First test area and host (2026-12-25, confirmed)

Use the Upper Calder Valley from Todmorden to Luddenden Foot and its surroundings for local visual review on a Windows 11 development PC. Target devices deferred. Proposed initial view centred near Hebden Bridge at longitude −2.01, latitude 53.74 with bounds [−2.16, 53.68, −1.87, 53.79]. Allow exploration beyond these bounds. Stage 1B will trial OpenFreeMap Positron for a subdued backdrop. The user subsequently accepted Positron with a dark mode option.

## D006 — Rate of river rise (26 December 2026, agreed for Stage 1D.1)

Use the maximum station contribution at each pixel. Adding overlapping contributions would make dense clusters look more intense solely because of station count. Keep the blue layer independent of point markers and their absolute-height colours. Zoom changes the area shown around each station. The field is a visual cue for recent gauge activity, not a model of flooded land. Revisit the visual scale after wet-weather review. See [PLAN.md](PLAN.md) for deferred approaches.

## Open decisions

- Data access and licence validation, including radar coverage and weather imagery restrictions, refresh limits, caching/retention, and how to handle sources without a suitable API.
- Concrete API contract and cache layout, target devices and test thresholds.
- Whether a public release is desirable and source code licence selection; do not infer these from the public repo's visibility.
- Deferred immersive design and historical replay approach.

Record new decisions with the date, rationale, status and consequences; distinguish human approval from an AI proposal and record if superseded.

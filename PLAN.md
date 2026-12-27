# Omnidash — delivery plan

Milestones reviewed 27 December 2026. See [HANDOVER.md](HANDOVER.md) for the current restart point, [RUNBOOK.md](RUNBOOK.md) for operation and [source notes](docs/DATA_SOURCES.md) for provider checks.

## Stage 0 — complete

The development repository, project brief, decisions, operating notes and handover are in place.

## Stage 1 — Upper Calder Valley

| Stage | Status | Scope and review evidence |
| --- | --- | --- |
| 1A · Feasibility | Complete | Checked basemap, forecast, local gauge access and radar coverage. Rain imagery was subsequently checked at Stage 1E. |
| 1B · Map | Accepted | Windows desktop review of pan/zoom, valley reset and layer controls. Removed duplicate town markers and added light/dark styles at 17cea83. |
| 1C · Forecast | Accepted | User confirmed the forecast at 23782bb. Pin selection, UK hourly slider, temperature, wind, precipitation, provenance and cache handling. |
| 1D · River levels | Accepted with 1F | Six main-river and three tributary gauges, coloured map values, compact station levels, stale and unavailable states. |
| 1D.1 · Rate of river rise | Accepted | User confirmed the independent blue heatmap with maximum intensity blending at 602a059. |
| 1E · Radar | Accepted | User confirmed radar playback works alongside the river rise heatmap at 356f762. |
| 1F · Integration | Accepted for browser use | At 79df05f the user confirmed all four layers working together and approved the portrait mobile layout simulated in Chrome DevTools. |

### Stage 1D review

- Enable River levels at the initial extent. Inspect all nine gauges, including Walsden Water, Hebden Water and Cragg Brook. Check custom red thresholds at Millwood and Dauber Bridge, trend arrows, and five-day graph inspection. Compare a reading and its observation time against the station link, allowing for display rounding and newer samples.
- Zoom to a subset, then pan outside the corridor and reset. Check that the in-view list tracks the map and that unavailable values never appear as zero.
- Turn on Forecast too. Gauge selection must leave the forecast pin unchanged. Changing forecast hour must leave observed levels at their own timestamps. Review both themes and check that each layer can be closed independently.
- Record local feedback before agreeing the next stage.

### Stage 1D.1 review

- Toggle Rate of river rise independently of River levels. Inspect overlap in Todmorden. The strongest local contribution wins and repeated points cannot increase opacity.
- Compare a station's 30-minute rate with its measured history. Verify that flat or falling latest intervals clear that station's contribution. Missing or stale data must never create a blue patch.
- Check the legend, both themes, pan, zoom and reset. The ground radius should shrink as zoom increases. Review calibration during rainfall. Use the [offline tests](RUNBOOK.md) for repeatable overlap and falling-water scenarios.
- Radar and heatmap accepted together. Keep the radar clock independent of gauge observations.

### Stage 1 review

Browser slice accepted. See [RUNBOOK.md](RUNBOOK.md) for clean setup, failure recovery and simulated location tests. Windows geolocation was not separately confirmed. Keep attribution, independent freshness, bounded requests and isolated failure handling in regression checks.

## Stage 2 — moving objects

### 2A · Bus feed feasibility — in progress

Check the DfT vehicle feed within the existing Upper Calder Valley bounds. Confirm access, terms, request limits, geographical filtering and actual local coverage. Compare successive samples during service hours for stable vehicle identifiers, observation times, coordinates, route labels and optional bearing. Distinguish a successful empty response from denied access, an outage or stale records. See [source notes](docs/DATA_SOURCES.md).

### 2B · First bus layer — proposed


Add English live bus vehicle positions as an independently togglable layer, with timestamp, heading if available and status. Verify realistic update cadence, independent caching, handling of vanishing/late objects and bounded requests; compare a sample to source. No false claim of observed position from interpolation. Once buses work, explore rail movements and distinguish inferred location from real GPS.

## Stage 3 — broader atlas

Incrementally evaluate and add aircraft, ships, satellite cloud imagery and overhead pass predictions, traffic and other environmental layers. Each addition needs a source feasibility check and scoped acceptance test. Some sources may be unavailable, restricted to certain regions or too costly; do not let any single provider block the project. Establish a time slider/replay strategy before retaining larger histories, and test temporal semantics and licence/retention limits per layer.

## Stage 4 — additional displays (deferred)

Potential Cesium/Unreal or browser immersive client; evaluate terrain, coordinate conversion, latency, mobile performance and location/heading accuracy. Prove the existing data contract works unchanged for at least one additional display before extending it. No commitment to a specific headset, engine or public hosting.

## Deferred — device support and installation

- Test physical devices after agreeing targets. Chrome portrait emulation is the current mobile check.
- Revisit installable web app support and explicitly labelled offline behaviour. Keep browser access as the current delivery method.

## Deferred — river and rainfall ideas

Keep these options here until a separate backlog is useful. None is scheduled or authorised for implementation.

- Compare maximum intensity with softly blended nearest-station (Voronoi) boundaries where a stronger gauge obscures a neighbouring one.
- Use catchment and watershed boundaries to limit shading across drainage divides.
- Map river-network connectivity, tributary junctions and upstream/downstream relationships.
- Explore how changes propagate along connected river reaches using timestamped gauge histories.
- Evaluate terrain-aware rendering using elevation and valley shape.
- Compare rainfall with later gauge responses and investigate time delays by catchment. Keep observations distinct from estimates and avoid presenting visual correlations as flood predictions.

### Long-term weather and river analysis

Investigate efficient storage for comparing weather, rainfall and river levels across months, seasons and years. The preferred map view would use vector overlays where they preserve the information needed for analysis.

- Distinguish individual gauge time series from gridded rainfall fields. Compare compressed storage of the original measurements with derived vector contours or polygons for map display and replay.
- Measure storage size, retrieval speed and fidelity on representative data. Check whether conversion preserves local extremes, timing, spatial detail and gaps. Determine whether vectors belong in the archive, the display layer or both.
- Verify retention rights and provenance for each source before archiving. No storage format has been selected.

## Ongoing review

Use short meaningful checkpoints and regression tests rather than planning every future layer in advance. Update the runbook with actual commands and keep history/next action in the handover. The plan is not standing authorisation to execute all stages.

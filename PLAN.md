# Omnidash — delivery plan

Milestones reviewed 26 December 2026. See [HANDOVER.md](HANDOVER.md) for the current restart point, [RUNBOOK.md](RUNBOOK.md) for operation and [source notes](docs/DATA_SOURCES.md) for provider checks.

## Stage 0 — complete

The development repository, project brief, decisions, operating notes and handover are in place.

## Stage 1 — Upper Calder Valley

| Stage | Status | Scope and review evidence |
| --- | --- | --- |
| 1A · Feasibility | Complete | Checked basemap, forecast, local gauge access and radar coverage. Wet-weather radar review remains open. |
| 1B · Map | Accepted | Windows desktop review of pan/zoom, valley reset and layer controls. Removed duplicate town markers and added light/dark styles at 17cea83. |
| 1C · Forecast | Accepted | User confirmed the forecast at 23782bb. Pin selection, UK hourly slider, temperature, wind, precipitation, provenance and cache handling. |
| 1D · River levels | Implemented, local review pending | Six main-river and three tributary gauges, coloured map values, compact station levels, stale and unavailable states. |
| 1E · Radar | Proposed | Animate recent precipitation frames with playback controls, honest timing and coverage, visible attribution and a wet-weather comparison. Reassess resolution before acceptance. |
| 1F · Integration | Proposed | Review all layers together, device layout, freshness, failure isolation and reproducible setup. Confirm target devices and scope of installability. |

### Stage 1D review

- Enable River levels at the initial extent. Inspect all nine gauges, including Walsden Water, Hebden Water and Cragg Brook. Check custom red thresholds at Millwood and Dauber Bridge, trend arrows, and five-day graph inspection. Compare a reading and its observation time against the station link, allowing for display rounding and newer samples.
- Zoom to a subset, then pan outside the corridor and reset. Check that the in-view list tracks the map and that unavailable values never appear as zero.
- Turn on Forecast too. Gauge selection must leave the forecast pin unchanged. Changing forecast hour must leave observed levels at their own timestamps. Review both themes and check that each layer can be closed independently.
- Record local feedback before agreeing the next stage.

### Remaining whole-slice acceptance

- Verify startup and recovery from a fresh checkout. Keep credentials outside Git. Preserve offline fixture tests separately from live checks.
- Check manual place selection and opt-in location with permission-denied fallback. Device location is still pending.
- Verify on desktop and a representative phone viewport, then on agreed devices where available. Review PWA installation and labelled offline behaviour if included.
- Check bounded requests, source attribution and permitted caching across every active layer. Confirm visual usefulness before adding moving objects.

## Stage 2 — moving objects

Add English live bus vehicle positions as an independently togglable layer, with timestamp, heading if available and status. Verify realistic update cadence, independent caching, handling of vanishing/late objects and bounded requests; compare a sample to source. No false claim of observed position from interpolation. Once buses work, explore rail movements and distinguish inferred location from real GPS.

## Stage 3 — broader atlas

Incrementally evaluate and add aircraft, ships, satellite cloud imagery and overhead pass predictions, traffic and other environmental layers. Each addition needs a source feasibility check and scoped acceptance test. Some sources may be unavailable, restricted to certain regions or too costly; do not let any single provider block the project. Establish a time slider/replay strategy before retaining larger histories, and test temporal semantics and licence/retention limits per layer.

## Stage 4 — additional displays (deferred)

Potential Cesium/Unreal or browser immersive client; evaluate terrain, coordinate conversion, latency, mobile performance and location/heading accuracy. Prove the existing data contract works unchanged for at least one additional display before extending it. No commitment to a specific headset, engine or public hosting.

## Ongoing review

Use short meaningful checkpoints and regression tests rather than planning every future layer in advance. Update the runbook with actual commands and keep history/next action in the handover. The plan is not standing authorisation to execute all stages.

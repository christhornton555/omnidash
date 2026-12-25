# Omnidash — proposed staged plan

The human and AI have agreed the direction, not started implementation. This plan is iterative; the selected next stage and verified status are maintained in [HANDOVER.md](HANDOVER.md). Reassess scope at each review. Candidate sources and access constraints live in [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

## Stage 0 — project foundation

Deliver an authoritative, concise project brief, decisions, plan, runbook, source catalogue and handover in Git. Confirm a fresh session can orient itself. No code or service accounts are needed.

## Stage 1 — first working vertical slice

### Checkpoints

- 1A — feasibility complete. See [source evidence](docs/DATA_SOURCES.md).
- 1B — approved map foundation. Document Windows 11 local startup. Build responsive MapLibre map with Positron, visible attribution, pan/zoom, reset to valley, layer controls and FastAPI health and layer catalogue endpoints. Test startup, API responses and controls. Review the recognisable valley and visual direction with the human. Keep future feeds visibly inactive.
- 1C — selected point forecast, hourly slider, UK time, source and failure states. Review locally before proceeding.
- Proposed sequence after review — 1D gauges, 1E radar, 1F integration, resilience and device review.

### Full slice

1. Select the exact first-stage scope, a licensed basemap and source access strategy; verify coverage and permitted local usage, attribution, rate limits, retention and credentials. Choose a small test region and fixture samples.
2. Map shell: responsive interface with location permission/manual fallback, pan/zoom, layer controls, and a selected-feature detail display. Add a minimal backend with a versioned geographic/time contract and source catalogue. Document portable setup and local operation.
3. Real data: local forecast plus river gauges, then animated recent precipitation radar (subject to available coverage and licence). These exercise point/time-series and raster imagery. Each adapter has its own refresh and failure behaviour. Weather and radar are distinct: don't substitute model forecasts for measured radar.
4. Human review of visual design and usefulness. Refine only within agreed scope; preserve working behaviour.

Acceptance:
- Reproducible startup from documented commands; no credentials committed.
- Actual nearby forecast and gauge readings shown with source, units and timestamps; comparison against source outputs documented. Radar frames visibly animate through chronological observation times; if coverage/access is absent, state it explicitly and agree a replacement or scope adjustment.
- Changing map view/layer toggles produces appropriate bounded requests; stale/unavailable data shown honestly. Failed feed must not stop other layers.
- Permission-denied location fallback works. Map functions at desktop and representative phone viewport; verify actual target device/browser where available and report limitations. PWA installability/offline shell if within agreed first-stage scope (cached data labelled as such).
- Adapter parser/normalisation, spatial filtering, freshness, time ordering and failure isolation have repeatable fixture tests; local live smoke tests separate from deterministic tests. Human accepts usefulness and look before expanding.

## Stage 2 — moving objects

Add English live bus vehicle positions as an independently togglable layer, with timestamp, heading if available and status. Verify realistic update cadence, independent caching, handling of vanishing/late objects and bounded requests; compare a sample to source. No false claim of observed position from interpolation. Once buses work, explore rail movements and distinguish inferred location from real GPS.

## Stage 3 — broader atlas

Incrementally evaluate and add aircraft, ships, satellite cloud imagery and overhead pass predictions, traffic and other environmental layers. Each addition needs a source feasibility check and scoped acceptance test. Some sources may be unavailable, restricted to certain regions or too costly; do not let any single provider block the project. Establish a time slider/replay strategy before retaining larger histories, and test temporal semantics and licence/retention limits per layer.

## Stage 4 — additional displays (deferred)

Potential Cesium/Unreal or browser immersive client; evaluate terrain, coordinate conversion, latency, mobile performance and location/heading accuracy. Prove the existing data contract works unchanged for at least one additional display before extending it. No commitment to a specific headset, engine or public hosting.

## Ongoing review

Use short meaningful checkpoints and regression tests rather than planning every future layer in advance. Update the runbook with actual commands and keep history/next action in the handover. The plan is not standing authorisation to execute all stages.

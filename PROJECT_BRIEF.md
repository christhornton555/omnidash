# Omnidash — project brief

## Vision

A live geographic atlas that brings diverse public/open data together around a place and time. A person can explore their surroundings, a chosen location or the wider world without having to open separate services for each subject. The same data foundation should eventually be useful for other displays, including VR/AR, without requiring the ingestion system to be rebuilt.

## Product requirements

- Cross-platform access from desktop and mobile (Windows, Linux, Android and iOS), initially in a browser with an installable PWA as the target.
- Map-first interaction: pan, zoom, choose a place, optionally use current location with permission, switch individually useful layers on/off and inspect an item or observation for context. A globe/terrain view is desirable as the spatial scope expands.
- Time-aware displays: show source observation and freshness; animate weather radar; support a shared time selector and, where history is permitted, replay later. Do not fabricate positions between updates or conflate forecasts with observations.
- Weather (forecasts, wind, temperature, precipitation radar, eventually Doppler velocity if obtainable), satellite imagery, live buses and rail, aircraft and ships, traffic/congestion and other geographically meaningful data. See the [candidate catalogue](docs/DATA_SOURCES.md) for provider-specific feasibility rather than assuming every layer is available.
- Visually coherent, useful at different zoom levels, responsive on a phone and attractive on desktop. Make data gaps and stale/unavailable feeds understandable, not misleading.
- Extensible by adding independently replaceable connectors and display layers. Preserve a stable, renderer-independent data API so that a future Unreal or other spatial client can consume the same core data.

## Constraints

Start with public or appropriately licensed sources; favour free, suitable access for personal experimentation. Publicly accessible is not necessarily open for redistribution. Verify the access and licence conditions per source before integrating it; never embed service credentials or personal location data in a public repo. Exact location permission is opt-in and should be used only for the requested view, not persistently collected by default. No safety-critical reliance on the dashboard.

Initial focus is UK data with a useful local/regional test area, but identifiers, spatial reference and adapters should not hard-code one locality or country. Prefer modest self-hostable infrastructure and sensible request limits. The initial technology direction and reasons live in [DECISIONS.md](DECISIONS.md).

## Out of scope until explicitly revisited

Public multi-user hosting, accounts, paid feeds, global completeness, indefinite historical storage, real-time navigation, operational/safety-critical use, a native client, and VR/AR implementation. These are possibilities, not commitments. The project may remain a personal experiment.

## What success looks like

The first useful slice lets the human inspect real nearby conditions with multiple independently working layers, clear source/freshness, and consistent map controls on desktop and mobile. A later new feed or display can be added without rewriting the others. See [PLAN.md](PLAN.md) for stage-specific checks and [HANDOVER.md](HANDOVER.md) for actual current progress.

# Candidate data sources

**Research date: 24 December 2026.** This is a feasibility catalogue, not an active integration list or a grant of data rights. Provider documentation was checked; no credentials created, endpoints exercised, data volumes measured or local coverage independently verified. A source may be open, free for personal use, quota-limited, or restricted; assess terms and attribution before integrating or publishing.

## Initial slice

| Layer | Candidate and evidence | Important caveat / next check |
| --- | --- | --- |
| Basemap / terrain | OpenStreetMap-derived vector tiles via a suitable provider, rendered with [MapLibre GL JS](https://maplibre.org/projects/gl-js/) | Select a provider and confirm terms, attribution, usage limits and coverage. OSM data licensing is separate from tile hosting terms. |
| Forecast (temperature, wind, precipitation etc.) | [Open-Meteo](https://open-meteo.com/) | Free access for non-commercial usage within limits; verify current terms, attribution, timestamp/forecast semantics and suitable model/coverage. Forecast is not a radar measurement. |
| Rainfall radar | [RainViewer Weather Maps API](https://www.rainviewer.com/api/weather-maps-api.html) | Recent past radar tile frames for personal/educational use, not forecast or raw Doppler velocity. Verify actual UK coverage, allowed caching, frame age, tile zoom limits and credit. Explore primary meteorological feeds if necessary. |
| Gauges / flooding | [Environment Agency flood-monitoring API](https://environment.data.gov.uk/flood-monitoring/doc/reference) | England river/station observations and warnings; understand units, time stamps and station metadata, sampled vs updated times, data gaps. Verify local gauges and attribution. |

## Moving objects and wider atlas

| Layer | Candidate and evidence | Important caveat / next check |
| --- | --- | --- |
| Bus positions and routes | [DfT Bus Open Data Service](https://www.gov.uk/guidance/find-and-use-bus-open-data), SIRI-VM GPS and separate timetable/route data | England; check API access, region-filtering and route identifier joins. Refresh cadence and coverage may vary by operator. |
| Rail | [Network Rail feeds](https://www.networkrail.co.uk/who-we-are/transparency-and-ethics/transparency/open-data-feeds/) and [Darwin](https://www.nationalrail.co.uk/developers/darwin-data-feeds/) | Rail movement and signalling events, predictions and schedules, not universal continuous GPS. Join location/network references and label inferred position. Check registration, current access and terms. |
| Aircraft | [OpenSky Network REST API](https://openskynetwork.github.io/opensky-api/rest.html), [terms](https://opensky-network.org/about/terms-of-use) | Candidate for bounded personal research/prototyping; operational integration requires written licence. Rate-limited, uneven coverage. Explore other appropriately licensed data if unsuitable; no commitment. |
| Ships | AIS data | [AISStream](https://aisstream.io/) announces its free stream closes 31 Dec 2026 and new keys are unavailable. Do not choose it as a dependency. Investigate alternative lawful sources and coverage, including contributor networks or other permitted data, before committing. |
| Traffic / congestion | [National Highways NTIS](https://trafficengland.info/), [developer portal](https://developer.data.nationalhighways.co.uk/) | Major road coverage, not universal local congestion. Check feed freshness, traffic flow/speed, road event semantics, access and mapping of road references. |
| Weather satellite imagery | [EUMETView](https://user.eumetsat.int/data-access) | Near-real-time and archived satellite imagery via web map services; verify product-specific time, projection, latency, access and reuse terms for the chosen layer. |
| Overhead satellites | [CelesTrak GP elements](https://celestrak.org/NORAD/elements/) | Calculate passes from orbital elements; predicted positions not directly observed, stale elements reduce fidelity. Use current supported formats and usage policy. |

## Further candidates (not researched yet)

Air quality (station observations and model forecasts); rainfall gauges beyond initial stations; lightning; tides; sunrise/sunset; aurora forecasts; earthquakes. Raw Doppler radial velocity is a separate possible layer from composite precipitation intensity. Additional country-specific connectors, offline maps, and permitted historical replay could follow.

## Integration checklist

For each admitted adapter, record exact dataset/endpoint (no secret keys), terms and attribution link, coverage/geography, authentication mode, rate and request limits, expected sample/update latency, timestamps and units, allowed caching/retention/redistribution, response format, known uncertainties, tests and actual last verified access. Handle unsupported regions and outages independently. Only claim a working feed after a real authorised local query and visible comparison; keep test fixtures synthetic or explicitly redistributable. Never store restricted upstream payloads or exact private user locations in the public repo.

Use the source register for mutable provider-specific facts. The plan and architecture should link here rather than maintain competing copies.

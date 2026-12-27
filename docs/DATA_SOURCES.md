# Integrated and candidate data sources

The 24 December 2026 catalogue below records candidate providers. The 25 December checks cover only the first slice. Recheck terms before integration or redistribution.

## Upper Calder Valley feasibility — 25 December 2026

Cloud HTTP checks used public locations. No signup, keys, paid access, app integration or Windows browser testing. No upstream payloads saved in Git.

- [OpenFreeMap](https://openfreemap.org/) — [Positron](https://tiles.openfreemap.org/styles/positron), the planet catalogue and local vector tile z12/x2024/y1320 returned successfully via curl (36,126 bytes for the tile). Python style requests returned 403. Test MapLibre in the target browser and preserve visible OpenFreeMap, OpenMapTiles and OpenStreetMap credits. Use normal HTTP caching. Public instance has no published request cap or key requirement.
- [Open-Meteo](https://open-meteo.com/en/terms) — GET /v1/forecast at 53.74, −2.01 returned hourly temperature_2m (°C), precipitation (mm over preceding hour) and wind_speed_10m (km/h). Returned grid point 53.74789, −2.013382. Keep grid and requested positions distinct. Credit under CC BY 4.0. Free non-commercial use below 600 calls/minute, 5,000/hour and 10,000/day. Proposed 30-minute latest-forecast cache.
- [Environment Agency](https://environment.data.gov.uk/flood-monitoring/doc/reference) — [local directory](https://check-for-flooding.service.gov.uk/river-and-sea-levels/rloi/8343) lists Calder stations Todmorden 8205, Millwood 9318, Callis Bridge 8343, Hebden Bridge 8097, Mytholmroyd 8048 and Brearley 9031 (GOV.UK IDs). Only Hebden Bridge individually checked via API. [Station L1206](https://environment.data.gov.uk/flood-monitoring/id/stations/L1206.html) exposes two stage measures. Select L1206-level-stage-i-15_min-m by ID and unit. [Latest readings](https://environment.data.gov.uk/flood-monitoring/id/stations/L1206/readings?latest) returned 0.259 m at 00:00 UTC on 25 December, matching GOV.UK at 0.26 m rounded. Sampling every 15 minutes does not guarantee timely publication. Some requests timed out or returned 503. Propose 15-minute refresh, bounded retries and stale labels. No registration. Follow OGL v3 and provider acknowledgement.
- [RainViewer](https://www.rainviewer.com/api.html) — [manifest](https://api.rainviewer.com/public/weather-maps.json) listed 13 past frames at 10-minute intervals over two hours. The 512 px coverage mask z7/x63/y41 indicated coverage in the sampled valley area. The corresponding latest image was transparent locally. See Stage 1E below for the subsequent wet check. Use frame generation time in UTC, never imply exact observation time. Native zoom capped at 7 (about 360 m per displayed source pixel here, no claim of sensor accuracy). Personal use with visible linked RainViewer credit. See below for cache behaviour. No guaranteed availability.

Proposed cache intervals are application choices. Recheck limits, retention and reuse before expansion. Keep tokens, private locations and restricted fixtures out of Git.

## Stage 1C — Open-Meteo, 25 December 2026

[Forecast API](https://open-meteo.com/en/docs) via HTTPS GET api.open-meteo.com/v1/forecast. Request 26 hourly slots in GMT for temperature_2m, wind_speed_10m (mph) and precipitation. Normalise provider mp/h to mph. Browser and independent public query agreed at 53.74, −2.01 for 02:00 UTC on 25 December (12.2 °C, 12.8 mph, 0.0 mm over the preceding hour). Model output, not measured conditions. Credit Open-Meteo under CC BY 4.0.

While enabled, browser checks the local API every five minutes. One local process caches up to 64 rounded points in memory, refreshing after 30 minutes. On failure allow labelled stale results under two hours old, then show unavailable. Limit outbound attempts to 30 per minute and 9,000 per rolling day within the process. Restart clears cache and counters. No persisted history. Personal use only for this installation.

## Stage 1D — Environment Agency, 26 December 2026

The [station query](https://environment.data.gov.uk/flood-monitoring/id/stations?lat=53.74&long=-2.01&dist=12) supplied public locations and measure metadata. These six main-river gauges were the first group checked. The browser values matched independent station readings at **11:30 UTC** on 26 December. This is a historical verification sample.

| Station | EA reference and latest data | Stage (m) |
| --- | --- | --- |
| Todmorden | [F1207](https://environment.data.gov.uk/flood-monitoring/id/stations/F1207/readings?latest) | 0.496 |
| Todmorden Millwood | [L12062](https://environment.data.gov.uk/flood-monitoring/id/stations/L12062/readings?latest) | 0.210 |
| Todmorden Callis Bridge | [L12061](https://environment.data.gov.uk/flood-monitoring/id/stations/L12061/readings?latest) | 0.106 |
| Hebden Bridge | [L1206](https://environment.data.gov.uk/flood-monitoring/id/stations/L1206/readings?latest) | 0.212 |
| Mytholmroyd | [F1204](https://environment.data.gov.uk/flood-monitoring/id/stations/F1204/readings?latest) | 1.512 |
| Brearley | [L12041](https://environment.data.gov.uk/flood-monitoring/id/stations/L12041/readings?latest) | 0.370 |

Select only the station reference followed by `-level-stage-i-15_min-m`. Ignore voltage, unspecified units, invalid timestamps and non-numeric values. The latest observation is relative to a station-specific datum. Publication can lag sampling. These readings do not indicate water depth or flood risk.

This uses Environment Agency flood and river level data from the real-time data API (Beta). [API reference](https://environment.data.gov.uk/flood-monitoring/doc/reference) · [Open Government Licence v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). No key. Cache one result per site in memory, poll upstream at most every 15 minutes on success and back off one minute on failure. Mark stale at one hour of observation age or failed refresh. Discard cached fallback on access after 24 hours since retrieval. These are application choices.

## Tributaries and reference heights — 26 December 2026

The same EA catalogue and stage measure convention apply. Direct checks for 12:00 UTC returned 0.407 m at [Todmorden Salford](https://check-for-flooding.service.gov.uk/station/8310) on Walsden Water, 0.026 m at [Nutclough](https://check-for-flooding.service.gov.uk/station/8152) on Hebden Water and 0.140 m at [Mytholmroyd Dauber Bridge](https://check-for-flooding.service.gov.uk/station/8321) on Cragg Brook.

Reference figures in rivers.py are a dated snapshot from the nine GOV.UK station pages linked by the catalogue. Recheck the pages when records or thresholds change. Live readings refresh separately. Use the highest recorded observation, not a model peak. GOV.UK describes property flooding as possible above the threshold. Millwood and Dauber Bridge have no published property threshold in this check. Their custom red cutoffs are 1.140 m and 0.465 m respectively. These are user-selected comparisons, not published property thresholds. [Environment Agency data on GOV.UK](https://check-for-flooding.service.gov.uk/) under [OGL v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## Stage 1D trends and history

Use the [EA measure readings endpoint](https://environment.data.gov.uk/flood-monitoring/doc/reference) with _sorted and _limit=3 for markers and rise rates and _limit=481 for an open card. Both use the same metre stage series. Compare only samples exactly 900 seconds apart. Trends are calculated locally. The chart shows measured heights over the last five days with missing intervals left unconnected. It does not reproduce forecast model output. Latest and history requests have separate in-memory caches and may update at different times. No persistent history. The history endpoint is GET /api/v1/river-levels/{ref}/history with UTC epoch seconds and metres.

## Stage 1D.1 — derived rise rate

The same per-station request and cache supply both layers. For three consecutive 15-minute stage observations in metres, multiply the 30-minute height difference by 200 to obtain centimetres per hour. Return zero for a non-positive net change or a latest interval that is flat or falling. Set rise_cm_h to null when stale, unavailable or incomplete. The arrow still describes the latest 15 minutes. A rising arrow can therefore coincide with zero 30-minute rise.

Live check at Hebden Bridge on 26 December 2026, 12:45–13:15 UTC. The three heights were 0.223, 0.235 and 0.270 m. The endpoint returned 9.4 cm/h, matching the 0.047 m change over half an hour.

## Initial candidate catalogue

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


## Stage 1E · RainViewer, 26 December 2026

The [Weather Maps API](https://www.rainviewer.com/api/weather-maps-api.html) returned 13 past composites from 12:30 to 14:30 UTC at ten-minute intervals. Live wet imagery was visible in the valley during playback. This checks delivery only. Local accuracy and the usefulness of overzoomed imagery remain open. Frame generation times can differ from actual observation times.

The local endpoint `/api/v1/radar/frames` fetches the past catalogue on demand, caching successes for ten minutes and backing off for one minute on failure. A failed refresh or newest frame over 20 minutes old is marked stale. A newest frame over an hour old is rejected. The browser requests visible tiles and a coverage mask directly from tilecache.rainviewer.com, revealing the viewed area to the provider. Up to 96 tiles are held in memory while enabled. No archive. Keep the linked attribution visible. Recheck [terms](https://www.rainviewer.com/api.html) before any wider use.


## Stage 2A · Upper Calder Valley buses

The [DfT consumer guide](https://www.gov.uk/guidance/find-and-use-bus-open-data) identifies SIRI-VM for actual vehicle locations and TransXChange for timetables. The [implementation guide](https://www.gov.uk/government/publications/bus-open-data-implementation-guide/bus-open-data-implementation-guide) specifies 10–30 seconds for operator updates. Measure delivered age and cadence separately.

An anonymous GET to `https://data.bus-data.dft.gov.uk/api/v1/datafeed/?boundingBox=-2.16,53.68,-1.87,53.79` returned HTTP 401. Authentication remains necessary for this test. The [API portal](https://data.bus-data.dft.gov.uk/api/) timed out during the check. Filtering, access limits, reuse conditions, attribution and local coverage are unverified. Do not infer a lack of buses from a rejected request.

Next, check the account's API terms and quota, then sample twice during service hours within permitted limits. Verify returned coordinates against the valley bounds and compare vehicle identities and observation times. Keep the key on the local machine outside Git, frontend code, logs and shared output. Report counts and ages without publishing payloads.

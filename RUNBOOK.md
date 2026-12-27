# Omnidash — Stage 1F local integration

## Windows 11 setup

Use ordinary PowerShell with Git, Python 3.12 or 3.15 and Node 24 LTS including npm. Check versions before installing anything. No Docker, WSL, keys or script policy changes required. Use a fresh destination only. For an existing checkout inspect git status first.

```powershell
git --version
python --version
node --version
npm.cmd --version
New-Item -ItemType Directory -Force -Path "$HOME\Dev" | Out-Null
Set-Location "$HOME\Dev"
git clone https://github.com/christhornton555/omnidash.git
Set-Location .\omnidash
git status --short --branch
git log -1 --oneline
```

Review the files before installing dependencies. Stop on any error. From the repository root run once per dependency update (create the virtual environment only on first setup).

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm.cmd ci --include=dev --ignore-scripts
.\.venv\Scripts\python.exe -m unittest
npm.cmd run build
```

## Start and stop

After setup, run `python start.py` in the repository root. Open http://127.0.0.1:5173/ once Vite and Uvicorn are ready. One Ctrl+C stops both. Stop existing servers first. No PowerShell policy change or activation required.

Use `python start.py --check` to check imports, Node/npm availability, the Vite and TypeScript launchers and the top-level npm dependency tree without starting servers. The launcher never reinstalls packages. If a check fails, save the diagnostic output before repairing. Missing or invalid packages can be rebuilt with `npm.cmd ci --include=dev --ignore-scripts` after stopping both processes. This replaces node_modules. Run the check again. To isolate a recurrence, check immediately before and after a Git pull. The actual cause of earlier incomplete installations is unknown.

### Manual two-window alternative

In one PowerShell window from the repository root run

```powershell
.\.venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000
```

In a second window run

```powershell
Set-Location "$HOME\Dev\omnidash"
npm.cmd run dev
```

Open http://127.0.0.1:5173/ in a WebGL-capable browser. OpenFreeMap receives map resource requests for the visible area. Location is off by default. Check basemap labels without extra badges, switch dark/light modes, reload to check persistence, drag, zoom, reset, visible attribution and the Layers list. Enable River levels independently of Forecast. Rain radar is optional. Stop both processes with Ctrl+C. Repeat only the start steps next time.

If layers fail check http://127.0.0.1:8000/api/v1/health and /api/v1/layers, restart the API and reload. For a blank map check WebGL and connectivity to tiles.openfreemap.org. Check for an earlier process using either port before restarting.

## Cloud checks — 25 December 2026

Linux, Python 3.12.16, Node 24.24.0, npm 11.21.3. Two API tests passed. Clean npm ci --ignore-scripts and build passed. Headless Chromium loaded the live map through Vite dev and preview, opened the catalogue, exercised zoom and reset and resized to 390 × 800. Cloud browser used the environment proxy and relaxed certificate validation for that test only. Keep normal browser security settings on Windows. Warnings observed for bundle size, upstream road shield filters and TestClient HTTPX deprecation. The user subsequently confirmed Windows startup with Python 3.15.3 via python -m venv .venv and Node 24.24.0. The user subsequently accepted both the map and forecast on Windows.

## Forecast review

Use Layers → Forecast, move the pin with a map click and scrub the slider. Toggle themes and close the panel. Panning alone leaves the forecast pinned. The browser sends the selected latitude and longitude rounded to two decimals to the local API and Open-Meteo receives that rounded location. Coordinates may appear in local access logs. Forecast itself never requests device location.

GET /api/v1/forecast?lat=53.74&lon=-2.01 returns requested and model points in longitude/latitude order, UTC retrieval and validity times and up to 24 upcoming hourly predictions. The UI shows UK time, including GMT/BST. Dashes indicate missing values. See [source checks](docs/DATA_SOURCES.md) for refresh and comparison details. To diagnose failures check the endpoint and outbound HTTPS connectivity. Retry from the panel. The map and other endpoints remain usable during an upstream outage.

Cloud verification on 25 December 2026 passed seven offline API tests and the production build. Chromium checked live point changes, the slider, desktop light and narrow dark layouts, simulated 503 and successful Retry. One earlier point request failed with 503. The rerun passed with a 20-second HTTPX timeout. Cloud-only proxy configuration used the system CA bundle and HTTPS proxy without ALL_PROXY for Python. No Windows environment changes are required by this test.

## River levels — update and review

Stop both processes. From a clean Stage 1C checkout on main run `git pull --ff-only` and restart both processes as above. Dependencies are unchanged. Reload the page if the catalogue is cached.

Select Layers → River levels. The Calder valley summary opens the station list. Select a number or station for the latest observation, top of normal, property flood threshold and record high in metres above the local datum. Hover over the observed UK time for retrieval time. Recent readings start green. Amber starts above the normal top and red above the published property threshold. When absent, red starts above either 70% of the record high or 150% of the normal top, whichever is lower. The card explicitly labels this custom limit. ↑ rising, ↓ falling and → steady compare the last consecutive 15-minute measurements. A missing or stale pair gives no arrow. Grey with a clock indicates stale data. A dash indicates missing data and an ellipsis means loading. These colours are local comparisons, not official warnings. Pin selection in Forecast remains independent. On narrow screens collapse the river summary to reveal Forecast. Reset view restores the test area.

GET /api/v1/river-levels returns the nine configured station features. Optional west, south, east and north bounds filter the catalogue. The browser filters this small catalogue on map movement and requests visible sites plus a one-radius margin when rise shading is enabled through GET /api/v1/river-levels/{ref}, for example /api/v1/river-levels/L1206. Refresh checks run every minute while enabled. See [data sources](docs/DATA_SOURCES.md) for upstream intervals. For missing data check the station page and API status. The layer retries automatically. This application is unsuitable for flood decisions.

### Cloud checks — 26 December 2026

Eleven offline tests and npm run build passed. Chromium displayed six live gauge values matching separate EA queries, opened Mytholmroyd alongside Forecast and exercised both themes and a 390 × 800 viewport. A repeat run encountered a live forecast 503. A separate synthetic browser run verified unavailable and stale gauges, station selection and layer removal with a failed forecast. Windows review and physical device checks remain open.

Open a station to inspect five days of measured heights. Drag the slider or use arrow keys for recorded UK times and values. Gaps remain blank. The separate Full GOV.UK graph link includes model forecasts where published. If the chart is temporarily unavailable, leave it open for automatic retry.

### Tributary review — 26 December 2026

After a clean fast-forward update, restart with python start.py. Thirteen tests and the production build passed in cloud Linux. All three tributaries returned readings on direct checks. A later live browser run showed seven values with Todmorden and Nutclough unavailable. Synthetic browser checks covered all three colours, missing thresholds and non-overlapping labels at 390 × 800. Local review pending.

### River history check — 26 December 2026

Sixteen offline tests and the production build passed. Cloud Chromium verified the Hebden Bridge falling arrow, measured chart, keyboard inspection and narrow dark layout. At 12:30 GMT the latest point and card both showed 0.215 m. Windows review remains open.

## Rate of river rise

Stop the launcher with Ctrl+C, update a clean main checkout with `git pull --ff-only`, then run `python start.py`. No dependency change. Open Layers → Rate of river rise. The legend counts reporting gauges in the view and its margin. Enable River levels to see station labels and the 30-minute value in the selected card.

Shading fades to transparent at the edge. The square-root intensity scale reaches approximately 50% opacity at 40 cm/h. A higher value remains visible numerically in the card. The screen radius grows from 56 to 96 pixels as you zoom in, while its ground footprint shrinks. Each station clears on the first reported flat or falling interval. Another nearby station may still contribute blue at that location. A clear map can also mean missing data. Check the legend. These circles do not model water coverage.

Run the offline checks from the repository root with Node 24 and the project virtual environment.

```powershell
.\.venv\Scripts\python.exe -m unittest
node --test rise.test.mjs
npm.cmd run build
```

Cloud checks on 26 December 2026 passed 18 Python tests, two synthetic rendering tests and the production build. Chromium checked independent toggles, labels, reset and light desktop and dark phone layouts with simulated rates. Live API comparisons matched at Hebden Bridge (9.4 cm/h) and Dauber Bridge (0.8 cm/h) for the 30 minutes ending 13:15 UTC. Physical device validation remains pending.


## Stage 1E rainfall radar

Stop the launcher with Ctrl+C, run `git pull --ff-only` in the repository and restart with `python start.py`. No new dependencies. Enable Rain radar in Layers. It opens paused on the latest available frame. Play loops the available history. Drag the time slider to pause and inspect a frame. Latest resumes following new frames. Adjust opacity and compare with Rate of river rise and River levels in both themes. The clock is UK local time. Only radar rewinds. Grey masking indicates missing coverage. Check for a stale warning before interpreting a clear view. If unavailable, retry after a minute or close radar to continue.

Cloud checks on 26 December 2026 passed 21 Python tests, two Node rendering tests and the production build with the existing chunk size warning. Chromium loaded wet valley frames and played through multiple timestamps. A simulated tile failure verified Retry, stale labelling, playback, pause, theme change, reset and close at desktop and narrow widths. Windows and physical device review remain open.


## Stage 1F · Combined review

After pulling changes run `python start.py --check` and then `python start.py`. No new application packages. Enable Forecast, River levels, Rate of river rise and Rain radar. Select a forecast hour, play radar and open a gauge. Check the gauge observation time and close its panel to restore the rise key. On narrow screens the forecast temporarily hides behind the open gauge panel. Check that the forecast hour survives and that each layer can be disabled independently.

Layers → Centre on my location requests a single browser position only on click. It changes the view and leaves an existing forecast pin in place. Map and active radar providers receive tile requests for the viewed area. Omnidash does not save the device position. Turning Forecast on at the new centre sends the rounded point as described above. Denial leaves manual pan and pin selection available. Reset view returns to the valley.

For an optional repeatable check, use a separate test environment with Python Playwright and its Chromium installed. With the launcher running, run `python check_layers.py` there from the repository root. Set CHROMIUM only to override the executable. The check uses local layer and station lists with simulated map, weather, observation, history and radar responses. It exercises denied and granted synthetic location, outages, retry, stale forecast labelling, layout, gauge inspection and independent controls.

27 December 2026 · Cloud Linux clean source copy from GitHub, fresh virtual environment and npm ci. Launcher preflight, production build, 21 Python and two Node tests passed. Chromium fixtures checked 1280 × 760, 390 × 800 and 800 × 390. A separate live check at 03:29 GMT displayed the forecast, 03:20 radar and eight readings while one gauge was pending. The rise key subsequently gained a partial count. Cloud proxy settings and relaxed browser certificate validation were confined to testing. Existing bundle size, TestClient and upstream map filter warnings remain.

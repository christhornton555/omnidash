# Omnidash — Stage 1C local map and forecast

## Windows 11 setup

Use ordinary PowerShell with Git, Python 3.12 and Node 24 LTS including npm. Check versions before installing anything. No Docker, WSL, keys or script policy changes required. Use a fresh destination only. For an existing checkout inspect git status first.

```powershell
git --version
py -3.12 --version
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
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm.cmd ci --include=dev --ignore-scripts
.\.venv\Scripts\python.exe -m unittest
npm.cmd run build
```

## Start and stop

In one PowerShell window from the repository root run

```powershell
.\.venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000
```

In a second window run

```powershell
Set-Location "$HOME\Dev\omnidash"
npm.cmd run dev
```

Open http://127.0.0.1:5173/ in a WebGL-capable browser. OpenFreeMap receives map resource requests for the visible area. No device location requested. Check basemap labels without extra badges, switch dark/light modes, reload to check persistence, drag, zoom, reset, visible attribution and the Layers list. Gauges and radar remain inactive. Stop both processes with Ctrl+C. Repeat only the start steps next time.

If layers fail check http://127.0.0.1:8000/api/v1/health and /api/v1/layers, restart the API and reload. For a blank map check WebGL and connectivity to tiles.openfreemap.org. Check for an earlier process using either port before restarting.

## Cloud checks — 25 December 2026

Linux, Python 3.12.16, Node 24.24.0, npm 11.21.3. Two API tests passed. Clean npm ci --ignore-scripts and build passed. Headless Chromium loaded the live map through Vite dev and preview, opened the catalogue, exercised zoom and reset and resized to 390 × 800. Cloud browser used the environment proxy and relaxed certificate validation for that test only. Keep normal browser security settings on Windows. Warnings observed for bundle size, upstream road shield filters and TestClient HTTPX deprecation. The user subsequently confirmed Windows startup with Python 3.15.3 via python -m venv .venv and Node 24.24.0. Local theme review remains pending.

## Forecast review

From a clean Stage 1B checkout stop both servers, run git pull --ff-only, then restart both as above. No dependency change. Use Layers → Forecast, move the pin with a map click and scrub the slider. Toggle themes and close the panel. Panning alone leaves the forecast pinned. The browser sends the selected latitude and longitude rounded to two decimals to the local API and Open-Meteo receives that rounded location. Coordinates may appear in local access logs. No device location is requested.

GET /api/v1/forecast?lat=53.74&lon=-2.01 returns requested and model points in longitude/latitude order, UTC retrieval and validity times and up to 24 upcoming hourly predictions. The UI shows UK time, including GMT/BST. Dashes indicate missing values. See [source checks](docs/DATA_SOURCES.md) for refresh and comparison details. To diagnose failures check the endpoint and outbound HTTPS connectivity. Retry from the panel. The map and other endpoints remain usable during an upstream outage.

Cloud verification on 25 December 2026 passed seven offline API tests and the production build. Chromium checked live point changes, the slider, desktop light and narrow dark layouts, simulated 503 and successful Retry. One earlier point request failed with 503. The rerun passed with a 20-second HTTPX timeout. Cloud-only proxy configuration used the system CA bundle and HTTPS proxy without ALL_PROXY for Python. No Windows environment changes are required by this test.

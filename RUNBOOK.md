# Omnidash — Stage 1B local map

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

Open http://127.0.0.1:5173/ in a WebGL-capable browser. OpenFreeMap receives map resource requests for the visible area. No device location requested. Check basemap labels without extra badges, switch dark/light modes, reload to check persistence, drag, zoom, reset, visible attribution and the Layers list. Planned layers are inactive. Stop both processes with Ctrl+C. Repeat only the start steps next time.

If layers fail check http://127.0.0.1:8000/api/v1/health and /api/v1/layers, restart the API and reload. For a blank map check WebGL and connectivity to tiles.openfreemap.org. Check for an earlier process using either port before restarting.

## Cloud checks — 25 December 2026

Linux, Python 3.12.16, Node 24.24.0, npm 11.21.3. Two API tests passed. Clean npm ci --ignore-scripts and build passed. Headless Chromium loaded the live map through Vite dev and preview, opened the catalogue, exercised zoom and reset and resized to 390 × 800. Cloud browser used the environment proxy and relaxed certificate validation for that test only. Keep normal browser security settings on Windows. Warnings observed for bundle size, upstream road shield filters and TestClient HTTPX deprecation. The user subsequently confirmed Windows startup with Python 3.15.3 via python -m venv .venv and Node 24.24.0. Local theme review remains pending.

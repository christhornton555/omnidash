"""Single-process Open-Meteo adapter for a personal, local atlas."""
from asyncio import Lock
from collections import deque
from datetime import datetime, timezone
from math import isfinite
from time import time

import httpx
from fastapi import HTTPException

URL = "https://api.open-meteo.com/v1/forecast"
FIELDS = ("temperature_2m", "wind_speed_10m", "precipitation")
cache = {}
requests = deque()
lock = Lock()


def iso(epoch):
    return datetime.fromtimestamp(epoch, timezone.utc).isoformat()


def parse(raw, now):
    units = raw["hourly_units"]
    if (raw["utc_offset_seconds"] != 0 or units["temperature_2m"] != "°C"
            or units["wind_speed_10m"] not in ("mp/h", "mph")
            or units["precipitation"] != "mm"):
        raise ValueError("Unexpected forecast units")
    lat, lon = raw["latitude"], raw["longitude"]
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("Invalid model location")
    h = raw["hourly"]
    rows = []
    previous = None
    for stamp, temp, wind, rain in zip(h["time"], *(h[k] for k in FIELDS), strict=True):
        dt = datetime.strptime(stamp, "%Y-%m-%dT%H:%M").replace(tzinfo=timezone.utc)
        epoch = dt.timestamp()
        if dt.minute or (previous is not None and epoch != previous + 3600):
            raise ValueError("Invalid hourly sequence")
        previous = epoch
        for value in (temp, wind, rain):
            if value is not None and (type(value) not in (int, float) or not isfinite(value)):
                raise ValueError("Invalid measurement")
        rows.append(dict(valid_at=iso(epoch), temperature_c=temp,
                         wind_mph=wind, precipitation_mm=rain))
    if (len(rows) != 26 or not 0 <= now - datetime.fromisoformat(rows[0]["valid_at"]).timestamp() < 7200
            or not any(row["temperature_c"] is not None for row in rows)):
        raise ValueError("Missing or outdated forecast")
    return {"grid": [lon, lat], "hours": rows}


async def download(lat, lon):
    params = dict(latitude=lat, longitude=lon, hourly=",".join(FIELDS),
                  wind_speed_unit="mph", forecast_hours=26, timezone="GMT")
    async with httpx.AsyncClient(timeout=20) as client:
        result = await client.get(URL, params=params)
        result.raise_for_status()
        return result.json()


async def get_forecast(lat, lon):
    key = (lat, lon)
    async with lock:
        now = time()
        for point, (stamp, _) in list(cache.items()):
            if now - stamp >= 7200:
                del cache[point]
        while requests and requests[0] <= now - 86400:
            requests.popleft()
        limited = len(requests) >= 9000 or (len(requests) >= 30 and requests[-30] > now - 60)
        if key not in cache or now - cache[key][0] >= 1800:
            if not limited:
                requests.append(now)
                try:
                    raw = await download(lat, lon)
                    stamp = time()
                    data = parse(raw, stamp)
                except (httpx.HTTPError, ValueError, KeyError, TypeError, OverflowError):
                    if key not in cache:
                        raise HTTPException(503, "Forecast unavailable") from None
                else:
                    cache.pop(key, None)
                    if len(cache) >= 64:
                        del cache[next(iter(cache))]
                    cache[key] = stamp, data
            elif key not in cache:
                raise HTTPException(429, "Request limit reached")
        stamp, data = cache[key]
        now = time()
        hours = [h for h in data["hours"] if datetime.fromisoformat(h["valid_at"]).timestamp() > now][:24]
        if not hours or now - stamp >= 7200:
            raise HTTPException(503, "Forecast expired")
        return dict(source="Open-Meteo", attribution="https://open-meteo.com/",
                    kind="forecast", requested=[lon, lat], grid=data["grid"],
                    retrieved_at=iso(stamp), stale=now - stamp >= 1800, hours=hours)

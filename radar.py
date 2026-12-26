"""Bounded, read-only catalogue of recent RainViewer radar composites."""
import asyncio
import re
from time import time

import httpx
from fastapi import HTTPException

URL = "https://api.rainviewer.com/public/weather-maps.json"
HOST = "https://tilecache.rainviewer.com"
lock = asyncio.Lock()
cache = None
retry_at = 0


def parse(payload, now):
    if not isinstance(payload, dict) or payload.get("host") != HOST:
        raise ValueError("Unexpected tile host")
    radar = payload.get("radar")
    past = radar.get("past") if isinstance(radar, dict) else None
    if not isinstance(past, list):
        raise ValueError("Missing past frames")
    frames = {}
    for frame in past:
        if not isinstance(frame, dict):
            continue
        stamp, path = frame.get("time"), frame.get("path")
        if (type(stamp) is int and now - 10800 <= stamp <= now
                and isinstance(path, str) and re.fullmatch(r"/v2/radar/[a-zA-Z0-9_-]{1,80}", path)):
            frames[stamp] = path
    if not frames or max(frames) < now - 3600:
        raise ValueError("No recent radar")
    return [{"time": t, "path": frames[t]} for t in sorted(frames)[-13:]]


async def download():
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.get(URL)
        response.raise_for_status()
        return response.json()


async def radar_frames():
    global cache, retry_at
    async with lock:
        if time() >= retry_at:
            try:
                raw = await asyncio.wait_for(download(), 25)
                now = int(time())
                frames = parse(raw, now)
                if cache and frames[-1]["time"] < cache[1][-1]["time"]:
                    raise ValueError("Older catalogue")
                cache = now, frames
                retry_at = now + 600
            except (TimeoutError, httpx.HTTPError, ValueError, TypeError):
                retry_at = time() + 60
        now = int(time())
        if not cache or now - cache[1][-1]["time"] > 3600:
            cache = None
            raise HTTPException(503, "Radar unavailable")
        fetched, frames = cache
        return dict(source="RainViewer", host=HOST, frames=frames,
                    retrieved_at=fetched, time_kind="frame_generation_utc",
                    stale=now - fetched >= 600 or now - frames[-1]["time"] > 1200)

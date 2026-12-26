"""Environment Agency stage readings for the initial River Calder corridor."""
import asyncio
from datetime import datetime, timezone
from math import isfinite
from time import time
from typing import Annotated

import httpx
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/api/v1/river-levels")
ROOT = "https://environment.data.gov.uk/flood-monitoring"
# EA station reference -> name, GOV.UK station ID, WGS84 longitude, latitude
STATIONS = {
    "F1207": ("Todmorden", 8205, -2.096931, 53.716861),
    "L12062": ("Todmorden Millwood", 9318, -2.079095, 53.716039),
    "L12061": ("Todmorden Callis Bridge", 8343, -2.045203, 53.732891),
    "L1206": ("Hebden Bridge", 8097, -2.027245, 53.741165),
    "F1204": ("Mytholmroyd", 8048, -1.983888, 53.730831),
    "L12041": ("Brearley", 9031, -1.961304, 53.729568),
    "L1207": ("Todmorden Salford", 8310, -2.101856, 53.710539),
    "L1231": ("Nutclough", 8152, -2.010569, 53.744763),
    "L1221": ("Mytholmroyd Dauber Bridge", 8321, -1.989756, 53.722779),
}
# GOV.UK station pages, 2026-12-26. Metres above each gauge's own datum.
# Watercourse, top of normal, property flooding possible above, record high.
REFERENCES = {
    "F1207": ("River Calder", 1.30, 1.90, 2.77),
    "L12062": ("River Calder", 0.76, None, 3.98),
    "L12061": ("River Calder", 1.20, 1.75, 2.53),
    "L1206": ("River Calder", 1.60, 2.75, 3.63),
    "F1204": ("River Calder", 2.65, 4.40, 5.74),
    "L12041": ("River Calder", 1.50, 2.00, 3.18),
    "L1207": ("Walsden Water", 1.60, 1.85, 3.09),
    "L1231": ("Hebden Water", 1.48, 1.72, 2.62),
    "L1221": ("Cragg Brook", 0.31, None, 1.13),
}
locks = {key: asyncio.Lock() for key in STATIONS}
cache = {}
retry_after = {}
Longitude = Annotated[float, Query(ge=-180, le=180)]
Latitude = Annotated[float, Query(ge=-90, le=90)]


@router.get("")
def stations(west: Longitude = -180, south: Latitude = -90,
             east: Longitude = 180, north: Latitude = 90):
    if south > north:
        raise HTTPException(422, "Invalid latitude bounds")
    features = []
    for ref, (name, gov, lon, lat) in STATIONS.items():
        inside = west <= lon <= east if west <= east else lon >= west or lon <= east
        if inside and south <= lat <= north:
            river, normal, flood, high = REFERENCES[ref]
            features.append({
                "id": ref, "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {"name": name, "river": river, "normal_top_m": normal,
                               "red_above_m": red_threshold(ref),
                               "property_m": flood, "record_m": high,
                               "url": f"https://check-for-flooding.service.gov.uk/station/{gov}"},
            })
    return {"type": "FeatureCollection", "features": features}


def red_threshold(ref):
    _, normal, flood, high = REFERENCES[ref]
    if flood is not None:
        return flood
    # Published heights have two decimal places. Avoid float drift at equality.
    limits = [factor * height for height, factor in ((normal, 1.5), (high, 0.7))
              if height is not None]
    return round(min(limits), 3) if limits else None


def band(ref, level):
    normal = REFERENCES[ref][1]
    red = red_threshold(ref)
    if red is not None and level > red:
        return "red"
    return "amber" if normal is not None and level > normal else "green"


def direction(points):
    if len(points) < 2 or points[-1][0] - points[-2][0] != 900:
        return None
    change = points[-1][1] - points[-2][1]
    return "rising" if change > 0 else "falling" if change < 0 else "steady"


def measure(ref):
    return f"{ref}-level-stage-i-15_min-m"


def series(ref, payload, now):
    candidates = {}
    for item in payload["items"]:
        if not isinstance(item, dict):
            continue
        value = item.get("value")
        if (str(item.get("measure")).rsplit("/", 1)[-1] != measure(ref)
                or type(value) not in (int, float) or not isfinite(value)):
            continue
        try:
            dt = datetime.fromisoformat(item["dateTime"])
            if dt.tzinfo is None:
                continue
            stamp = dt.timestamp()
        except (KeyError, TypeError, ValueError, OverflowError, OSError):
            continue
        if stamp <= now:
            candidates.setdefault(stamp, value)
    if not candidates:
        raise ValueError("No timestamped stage reading in metres")
    return sorted(candidates.items())


def parse_reading(ref, payload, now):
    return series(ref, payload, now)[-1]


def rise_rate(points):
    """Positive 30-minute rise in cm/h, gated on the latest quarter-hour."""
    if len(points) < 3:
        return None
    (t0, start), (t1, middle), (t2, current) = points[-3:]
    if t2 - t1 != 900 or t1 - t0 != 900:
        return None
    if current <= middle or current <= start:
        return 0.0
    return round((current - start) * 200, 6)


async def download(ref, limit=3):
    async with httpx.AsyncClient(timeout=40) as client:
        response = await client.get(f"{ROOT}/id/measures/{measure(ref)}/readings?_sorted&_limit={limit}")
        response.raise_for_status()
        return response.json()


def iso(seconds):
    return datetime.fromtimestamp(seconds, timezone.utc).isoformat()


@router.get("/{ref}")
async def reading(ref: str):
    if ref not in STATIONS:
        raise HTTPException(404, "Unknown station")
    async with locks[ref]:
        now = time()
        previous = cache.get(ref)
        if previous and now - previous[2] >= 86400:
            del cache[ref]
            previous = None
        if now >= retry_after.get(ref, 0):
            try:
                raw = await asyncio.wait_for(download(ref), timeout=45)
                now = time()
                points = series(ref, raw, now)
                observed, value = points[-1]
                if previous and observed < previous[0]:
                    raise ValueError("Upstream reading went backwards")
                cache[ref] = observed, value, now, direction(points), rise_rate(points)
                retry_after[ref] = now + 900
            except (httpx.HTTPError, TimeoutError, KeyError, TypeError, ValueError, OverflowError):
                retry_after[ref] = time() + 60
        now = time()
        result = dict(station=ref, measure=measure(ref), source="Environment Agency",
                      kind="observation", unit="m")
        if ref not in cache:
            return dict(result, status="unavailable", rise_cm_h=None, level=None, observed_at=None, retrieved_at=None)
        observed, value, fetched, trend, rate = cache[ref]
        status = "stale" if now - observed >= 3600 or now - fetched >= 900 else "recent"
        return dict(result, status=status, band=band(ref, value) if status == "recent" else None,
                    rise_cm_h=rate if status == "recent" else None,
                    trend=trend if status == 'recent' else None,
                    level=value, observed_at=iso(observed),
                    retrieved_at=iso(fetched))


# History requests must never block a current level refresh.
history_locks = {key: asyncio.Lock() for key in STATIONS}
history_cache = {}
history_retry = {}


@router.get("/{ref}/history")
async def history(ref: str):
    if ref not in STATIONS:
        raise HTTPException(404, "Unknown station")
    async with history_locks[ref]:
        now = time()
        if now >= history_retry.get(ref, 0):
            try:
                raw = await asyncio.wait_for(download(ref, 481), timeout=45)
                now = time()
                samples = series(ref, raw, now)
                history_cache[ref] = now, samples
                history_retry[ref] = now + 900
            except (httpx.HTTPError, TimeoutError, KeyError, TypeError, ValueError, OverflowError):
                history_retry[ref] = time() + 60
        now = time()
        stamp, points = history_cache.get(ref, (0, []))
        recent = [(t, v) for t, v in points if t >= now - 5 * 86400]
        if not recent or now - stamp >= 86400:
            history_cache.pop(ref, None)
            raise HTTPException(503, "History unavailable")
        return dict(station=ref, unit="m", source="Environment Agency",
                    retrieved_at=iso(stamp), end=now,
                    stale=now - stamp >= 900 or now - recent[-1][0] >= 3600,
                    points=recent)

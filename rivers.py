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
                               "property_m": flood, "record_m": high,
                               "url": f"https://check-for-flooding.service.gov.uk/station/{gov}"},
            })
    return {"type": "FeatureCollection", "features": features}


def band(ref, level):
    _, normal, flood, _ = REFERENCES[ref]
    if normal is None or flood is None:
        return "amber"
    if level > flood:
        return "red"
    return "amber" if level > normal else "green"


def measure(ref):
    return f"{ref}-level-stage-i-15_min-m"


def parse_reading(ref, payload, now):
    candidates = []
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
            candidates.append((stamp, value))
    if not candidates:
        raise ValueError("No timestamped stage reading in metres")
    return max(candidates, key=lambda pair: pair[0])


async def download(ref):
    async with httpx.AsyncClient(timeout=40) as client:
        response = await client.get(f"{ROOT}/id/stations/{ref}/readings?latest")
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
                observed, value = parse_reading(ref, raw, now)
                if previous and observed < previous[0]:
                    raise ValueError("Upstream reading went backwards")
                cache[ref] = observed, value, now
                retry_after[ref] = now + 900
            except (httpx.HTTPError, TimeoutError, KeyError, TypeError, ValueError, OverflowError):
                retry_after[ref] = time() + 60
        now = time()
        result = dict(station=ref, measure=measure(ref), source="Environment Agency",
                      kind="observation", unit="m")
        if ref not in cache:
            return dict(result, status="unavailable", level=None, observed_at=None, retrieved_at=None)
        observed, value, fetched = cache[ref]
        status = "stale" if now - observed >= 3600 or now - fetched >= 900 else "recent"
        return dict(result, status=status, band=band(ref, value) if status == "recent" else None,
                    level=value, observed_at=iso(observed),
                    retrieved_at=iso(fetched))

from typing import Annotated

from fastapi import FastAPI, Query

from radar import radar_frames
from rivers import router
from forecast import get_forecast

app = FastAPI(title="Omnidash")
app.include_router(router)
app.get("/api/v1/radar/frames")(radar_frames)


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}


@app.get("/api/v1/layers")
def layers():
    return [
        {"id": key, "name": label, "available": key in {"base", "forecast", "levels", "rise", "radar"}}
        for key, label in [
            ("base", "Street map"),
            ("forecast", "Forecast"),
            ("levels", "River levels"),
            ("rise", "Rate of river rise"),
            ("radar", "Rain radar"),
        ]
    ]


@app.get("/api/v1/forecast")
async def forecast(lat: Annotated[float, Query(ge=-90, le=90)],
                   lon: Annotated[float, Query(ge=-180, le=180)]):
    return await get_forecast(round(lat, 2), round(lon, 2))

from fastapi import FastAPI

app = FastAPI(title="Omnidash")


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}


@app.get("/api/v1/layers")
def layers():
    return [
        {"id": key, "name": label, "available": key == "base"}
        for key, label in [
            ("base", "Street map"),
            ("forecast", "Forecast"),
            ("levels", "River levels"),
            ("radar", "Rain radar"),
        ]
    ]

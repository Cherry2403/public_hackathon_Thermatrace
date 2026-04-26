import math
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from contextlib import asynccontextmanager
from typing import Optional

import duckdb
import uvicorn
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from db import apply_pagination, get_db, get_db_fresh, to_dicts
from gee import get_landsat_temps, scan_region_hotspots
from layer import router as layer_router

from dotenv import load_dotenv

load_dotenv()

_GEE_WORKERS = int(os.getenv("GEE_WORKERS", "5"))
# Landsat revisit ~16 days — refresh every 6 h is plenty, keeps demo instant
_CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", str(6 * 3600)))


# ── Threshold helpers ─────────────────────────────────────────────────────────

def _derive_status(delta: float, outlet_temp_c: float | None = None) -> str:
    by_delta = "critical" if delta >= 2.0 else "warning" if delta >= 1.4 else "normal"
    if outlet_temp_c is None:
        return by_delta
    by_outlet = "critical" if outlet_temp_c >= 20.0 else "warning" if outlet_temp_c >= 15.0 else "normal"
    order = {"normal": 0, "warning": 1, "critical": 2}
    return by_delta if order[by_delta] >= order[by_outlet] else by_outlet


# ── GEE fetch helpers ─────────────────────────────────────────────────────────

def _fetch_dc_temps(rows: list[dict]) -> list[dict]:
    results: list[dict] = [None] * len(rows)  # type: ignore[list-item]

    def fetch_one(row: dict) -> dict:
        temps = None
        try:
            temps = get_landsat_temps(row["lat"], row["lon"])
        except Exception:
            pass
        return {**row, "_temps": temps}

    with ThreadPoolExecutor(max_workers=_GEE_WORKERS) as pool:
        futures = {pool.submit(fetch_one, row): i for i, row in enumerate(rows)}
        for fut in as_completed(futures):
            results[futures[fut]] = fut.result()
    return results


def _build_facilities(db: duckdb.DuckDBPyConnection) -> list[dict]:
    dc_rows = to_dicts(db, "SELECT id, name, lat, lon, address FROM datacenters ORDER BY name")
    enriched = _fetch_dc_temps(dc_rows)
    facilities = []
    for row in enriched:
        dc_id = str(row["id"])
        temps = row["_temps"]
        if temps:
            delta = temps["delta"]
            facilities.append({
                "id": dc_id,
                "name": row["name"],
                "type": "datacenter",
                "coords": {"lat": row["lat"], "lng": row["lon"]},
                "outletTempC": temps["outletTempC"],
                "baselineTempC": temps["baselineTempC"],
                "delta": delta,
                "status": _derive_status(delta, temps["outletTempC"]),
                "dataSource": f"{temps['satellite']} · {temps['observedAt']}",
                "description": row.get("address") or None,
            })
        else:
            facilities.append({
                "id": dc_id,
                "name": row["name"],
                "type": "datacenter",
                "coords": {"lat": row["lat"], "lng": row["lon"]},
                "outletTempC": None,
                "baselineTempC": None,
                "delta": 0.0,
                "status": "normal",
                "dataSource": "No satellite data",
                "description": row.get("address") or None,
            })
    return facilities


_HOTSPOT_MIN_DELTA = 1.4
_HOTSPOT_BASE_RADIUS_M = 300
_HOTSPOT_RADIUS_SCALE = 100


def _build_hotspots(db: duckdb.DuckDBPyConnection) -> list[dict]:
    hotspots: list[dict] = []

    dc_rows = to_dicts(db, "SELECT id, name, lat, lon FROM datacenters ORDER BY name")
    enriched = _fetch_dc_temps(dc_rows)
    for row in enriched:
        temps = row["_temps"]
        if not temps:
            continue
        delta = temps["delta"]
        if delta < _HOTSPOT_MIN_DELTA:
            continue
        confidence = round(min(0.99, 0.5 + delta * 0.07), 2)
        radius = int(_HOTSPOT_BASE_RADIUS_M + delta * _HOTSPOT_RADIUS_SCALE)
        hotspots.append({
            "id": f"hs-{row['id']}",
            "coords": {"lat": row["lat"], "lng": row["lon"]},
            "delta": delta,
            "radius": radius,
            "detectedAt": temps["observedAt"] + "T00:00:00Z",
            "suspectedFacilityIds": [str(row["id"])],
            "confidence": confidence,
        })

    try:
        region_spots = scan_region_hotspots()
    except Exception:
        region_spots = []

    for spot in region_spots:
        delta_proxy = round(spot["meanTempC"] - 15.0, 2)
        confidence = round(min(0.99, 0.5 + delta_proxy * 0.07), 2)
        radius = max(300, min(int(math.sqrt(spot["areaSqM"] / math.pi)), 5000))
        hotspots.append({
            "id": spot["id"],
            "coords": {"lat": spot["lat"], "lng": spot["lon"]},
            "delta": delta_proxy,
            "radius": radius,
            "detectedAt": spot["observedAt"] + "T00:00:00Z",
            "suspectedFacilityIds": [],
            "confidence": confidence,
        })

    hotspots.sort(key=lambda h: h["delta"], reverse=True)
    return hotspots


# ── In-memory cache ───────────────────────────────────────────────────────────
# Stores the last computed result + timestamp. Background thread refreshes it
# every _CACHE_TTL seconds. Requests always read from cache — never block on GEE.

class _Cache:
    def __init__(self):
        self._lock = threading.Lock()
        self.facilities: list[dict] = []
        self.hotspots: list[dict] = []
        self.computed_at: float = 0.0
        self.refreshing: bool = False
        # Set once the first successful fill completes — requests block on this
        self.ready = threading.Event()

    def stale(self) -> bool:
        return (time.time() - self.computed_at) > _CACHE_TTL

    def update(self, facilities: list[dict], hotspots: list[dict]) -> None:
        with self._lock:
            self.facilities = facilities
            self.hotspots = hotspots
            self.computed_at = time.time()
            self.refreshing = False
            self.ready.set()  # unblocks any waiting requests


_cache = _Cache()


def _refresh_cache() -> None:
    """Compute facilities + hotspots and store in cache. Runs in background thread."""
    if _cache.refreshing:
        return
    _cache.refreshing = True
    try:
        db = get_db_fresh()
        facilities = _build_facilities(db)
        hotspots = _build_hotspots(db)
        _cache.update(facilities, hotspots)
    except Exception:
        _cache.refreshing = False
        _cache.ready.set()  # unblock waiting requests even on error (returns empty)


def _background_refresh_loop() -> None:
    """Daemon thread: warm cache on startup, then refresh every TTL seconds."""
    _refresh_cache()  # initial warm-up
    while True:
        time.sleep(_CACHE_TTL)
        _refresh_cache()


# ── App ───────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def _lifespan(_app: FastAPI):
    t = threading.Thread(target=_background_refresh_loop, daemon=True)
    t.start()
    yield


app = FastAPI(title="Water Temperature Monitor API", lifespan=_lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(layer_router)


@app.get("/api/facilities")
def get_facilities():
    """Returns cached Landsat-enriched facility list. Blocks until first fill completes."""
    _cache.ready.wait()
    return _cache.facilities


@app.get("/api/hotspots")
def get_hotspots():
    """Returns cached hotspots. Blocks until first fill completes."""
    _cache.ready.wait()
    return _cache.hotspots


@app.get("/api/cache-status")
def cache_status():
    """Debug: when the cache was last computed and whether a refresh is running."""
    age = int(time.time() - _cache.computed_at) if _cache.computed_at else None
    return {
        "computedAt": _cache.computed_at or None,
        "ageSeconds": age,
        "ttlSeconds": _CACHE_TTL,
        "refreshing": _cache.refreshing,
        "facilitiesCount": len(_cache.facilities),
        "hotspotsCount": len(_cache.hotspots),
    }


@app.get("/api/cache-refresh")
def cache_refresh():
    """Manually trigger a background cache refresh (returns immediately)."""
    t = threading.Thread(target=_refresh_cache, daemon=True)
    t.start()
    return {"status": "refresh started"}


@app.get("/v1/datacenter")
def list_datacenters(
    page: Optional[int] = Query(None, ge=1),
    page_size: int = Query(100, ge=1, le=1000),
    db: duckdb.DuckDBPyConnection = Depends(get_db),
):
    query = apply_pagination("SELECT * FROM datacenters ORDER BY name", page, page_size)
    return to_dicts(db, query)


@app.get("/v1/sensor")
def list_sensors(
    linked: Optional[str] = Query(None, description="Datacenter UUID to find nearby sensors"),
    r: float = Query(1000, ge=0, description="Radius in meters (used with linked)"),
    page: Optional[int] = Query(None, ge=1),
    page_size: int = Query(100, ge=1, le=1000),
    db: duckdb.DuckDBPyConnection = Depends(get_db),
):
    if linked is not None:
        dc = db.execute("SELECT id FROM datacenters WHERE id = ?", [linked]).fetchone()
        if not dc:
            raise HTTPException(status_code=404, detail="Datacenter not found")
        radius_km = r / 1000
        query = """
            SELECT
                s.*,
                ROUND(haversine_km(dc.lat, dc.lon, s.lat, s.lon), 4) AS distance_km
            FROM sensors s
            CROSS JOIN (SELECT lat, lon FROM datacenters WHERE id = ?) dc
            WHERE haversine_km(dc.lat, dc.lon, s.lat, s.lon) <= ?
            ORDER BY distance_km
        """
        query = apply_pagination(query, page, page_size)
        return to_dicts(db, query, [linked, radius_km])

    query = apply_pagination("SELECT * FROM sensors ORDER BY name", page, page_size)
    return to_dicts(db, query)


@app.get("/v1/sensor/{sensor_uuid}")
def get_sensor(
    sensor_uuid: str,
    db: duckdb.DuckDBPyConnection = Depends(get_db),
):
    result = to_dicts(db, "SELECT * FROM sensors WHERE id = ?", [sensor_uuid])
    if not result:
        raise HTTPException(status_code=404, detail="Sensor not found")
    return result[0]


@app.get("/v1/sensor/{sensor_uuid}/data")
def get_sensor_data(
    sensor_uuid: str,
    page: Optional[int] = Query(None, ge=1),
    page_size: int = Query(100, ge=1, le=10000),
    beg: Optional[int] = Query(None, description="Start of time range as unix timestamp"),
    end: Optional[int] = Query(None, description="End of time range as unix timestamp"),
    db: duckdb.DuckDBPyConnection = Depends(get_db),
):
    sensor = db.execute("SELECT id FROM sensors WHERE id = ?", [sensor_uuid]).fetchone()
    if not sensor:
        raise HTTPException(status_code=404, detail="Sensor not found")

    conditions = ["m.sensor_id = ?"]
    params: list = [sensor_uuid]
    if beg is not None:
        conditions.append("m.measured_at >= ?")
        params.append(beg)
    if end is not None:
        conditions.append("m.measured_at <= ?")
        params.append(end)

    where = " AND ".join(conditions)
    query = f"""
        SELECT
            m.id,
            m.measured_at,
            mt.name  AS type,
            mt.unit,
            m.value,
            m.limit_qualifier,
            m.quality_flag
        FROM measurements m
        JOIN measurement_types mt ON mt.id = m.measurement_type_id
        WHERE {where}
        ORDER BY m.measured_at
    """
    query = apply_pagination(query, page, page_size)
    return to_dicts(db, query, params)


if __name__ == "__main__":
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)

import os
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Optional

import duckdb
import uvicorn
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from db import apply_pagination, get_db, to_dicts
from gee import get_landsat_temps
from layer import router as layer_router

from dotenv import load_dotenv

load_dotenv()

# Max parallel GEE requests — GEE throttles aggressively above ~5 concurrent
_GEE_WORKERS = int(os.getenv("GEE_WORKERS", "5"))


def _derive_status(delta: float) -> str:
    if delta >= 5.0:
        return "critical"
    if delta >= 2.0:
        return "warning"
    return "normal"


app = FastAPI(title="Water Temperature Monitor API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(layer_router)


@app.get("/api/facilities")
def get_facilities(db: duckdb.DuckDBPyConnection = Depends(get_db)):
    """
    Return all datacenters as Facility records with live Landsat temperature data.

    For each datacenter, queries GEE for the most recent cloud-free Landsat 8/9
    scene within the last 60 days and extracts:
      outletTempC   — mean temp in 300 m outlet zone
      baselineTempC — mean temp in 200–500 m background ring
      delta         — outlet − baseline

    DCs with no valid satellite scene get null temps and status=normal.
    """
    dc_rows = to_dicts(db, "SELECT id, name, lat, lon, address FROM datacenters ORDER BY name")

    def fetch_dc(row: dict) -> dict:
        dc_id = str(row["id"])
        temps = None
        try:
            temps = get_landsat_temps(row["lat"], row["lon"])
        except Exception:
            pass  # GEE unavailable or no auth — degrade gracefully

        if temps:
            delta = temps["delta"]
            return {
                "id": dc_id,
                "name": row["name"],
                "type": "datacenter",
                "coords": {"lat": row["lat"], "lng": row["lon"]},
                "outletTempC": temps["outletTempC"],
                "baselineTempC": temps["baselineTempC"],
                "delta": delta,
                "status": _derive_status(delta),
                "dataSource": f"{temps['satellite']} · {temps['observedAt']}",
                "description": row.get("address") or None,
            }
        else:
            return {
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
            }

    facilities: list[dict] = [None] * len(dc_rows)  # type: ignore[list-item]
    with ThreadPoolExecutor(max_workers=_GEE_WORKERS) as pool:
        futures = {pool.submit(fetch_dc, row): i for i, row in enumerate(dc_rows)}
        for fut in as_completed(futures):
            facilities[futures[fut]] = fut.result()

    return facilities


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
    linked: Optional[str] = Query(
        None, description="Datacenter UUID to find nearby sensors"
    ),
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
    beg: Optional[int] = Query(
        None, description="Start of time range as unix timestamp"
    ),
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

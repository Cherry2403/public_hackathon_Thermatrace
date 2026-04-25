import csv
import os
from datetime import datetime, timezone
from typing import Optional

import duckdb
import uvicorn
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from db import apply_pagination, get_db, to_dicts
from layer import router as layer_router

from dotenv import load_dotenv

load_dotenv()

ANALYSIS_DIR = os.path.join(os.path.dirname(__file__), "../../analysis")
LANDSAT_OBS_CSV = os.path.join(ANALYSIS_DIR, "westeinderplassen_landsat_observations.csv")
LANDSAT_INTERP_CSV = os.path.join(ANALYSIS_DIR, "westeinderplassen_daily_interpolation.csv")

# Westeinderplassen — the one location the analysis covers
_ANALYSIS_LAT = 52.2638
_ANALYSIS_LON = 4.6897
_ANALYSIS_FACILITY_ID = "westeinderplassen"
_ANALYSIS_FACILITY_NAME = "Westeinderplassen"


def _read_csv(path: str) -> list[dict]:
    with open(path, newline="") as f:
        return list(csv.DictReader(f))

app = FastAPI(title="Water Temperature Monitor API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(layer_router)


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

from typing import Optional

import duckdb
from fastapi import APIRouter, Depends, HTTPException, Query

from db import get_db, to_dicts

router = APIRouter(prefix="/v1/layers")


def to_geojson(rows: list[dict]) -> dict:
    features = [
        {
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [row["lon"], row["lat"]]},
            "properties": {k: v for k, v in row.items() if k not in ("lat", "lon")},
        }
        for row in rows
    ]
    return {"type": "FeatureCollection", "features": features}


@router.get("/datacenters")
def layer_datacenters(db: duckdb.DuckDBPyConnection = Depends(get_db)):
    rows = to_dicts(db, "SELECT * FROM datacenters ORDER BY name")
    return to_geojson(rows)


@router.get("/sensors")
def layer_sensors(
    linked: Optional[str] = Query(
        None, description="Datacenter UUID to find nearby sensors"
    ),
    r: float = Query(1000, ge=0, description="Radius in meters (used with linked)"),
    db: duckdb.DuckDBPyConnection = Depends(get_db),
):
    if linked is not None:
        dc = db.execute("SELECT id FROM datacenters WHERE id = ?", [linked]).fetchone()
        if not dc:
            raise HTTPException(status_code=404, detail="Datacenter not found")

        radius_km = r / 1000
        rows = to_dicts(
            db,
            """
            SELECT
                s.*,
                ROUND(haversine_km(dc.lat, dc.lon, s.lat, s.lon), 4) AS distance_km
            FROM sensors s
            CROSS JOIN (SELECT lat, lon FROM datacenters WHERE id = ?) dc
            WHERE haversine_km(dc.lat, dc.lon, s.lat, s.lon) <= ?
            ORDER BY distance_km
        """,
            [linked, radius_km],
        )
        return to_geojson(rows)

    rows = to_dicts(db, "SELECT * FROM sensors ORDER BY name")
    return to_geojson(rows)

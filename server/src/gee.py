"""
Google Earth Engine helper — Landsat 8/9 water temperature extraction.

Mirrors the analysis in analysis/app.py but for arbitrary lat/lon points
and returns a single result dict instead of a full DataFrame.

Auth: run `earthengine authenticate --project ee-ajaynld13` once on the machine,
then credentials are stored in ~/.config/earthengine/credentials and reused here.
"""

import math
import os
import threading
from datetime import datetime, timedelta, timezone
from typing import TypedDict

import ee
from dotenv import load_dotenv

load_dotenv()

GEE_PROJECT = os.getenv("GEE_PROJECT", "ee-ajaynld13")
# Path to service account JSON — relative to this file's directory
_CRED_PATH = os.path.join(os.path.dirname(__file__), "..", "cred.json")

# How far back to look for a valid (cloud-free) Landsat scene
_LOOKBACK_DAYS = int(os.getenv("GEE_LOOKBACK_DAYS", "60"))
_MAX_CLOUD_PCT = float(os.getenv("GEE_MAX_CLOUD_PCT", "40"))

# Buffer radii matching analysis/app.py
_OUTLET_RADIUS_M = 300
_BACKGROUND_INNER_M = 200
_BACKGROUND_OUTER_M = 500

_init_lock = threading.Lock()
_initialized = False


def _ensure_init() -> None:
    global _initialized
    if _initialized:
        return
    with _init_lock:
        if _initialized:
            return
        import json
        cred_path = os.path.abspath(_CRED_PATH)
        cred_env = os.getenv("GOOGLE_APPLICATION_CREDENTIALS_JSON")

        if cred_env:
            # Render/production: credentials passed as base64-encoded JSON env var
            import base64
            import tempfile
            cred_data = json.loads(base64.b64decode(cred_env).decode())
            with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
                json.dump(cred_data, f)
                tmp_path = f.name
            credentials = ee.ServiceAccountCredentials(
                email=cred_data["client_email"],
                key_file=tmp_path,
            )
            ee.Initialize(credentials=credentials, project=GEE_PROJECT)
        elif os.path.exists(cred_path):
            # Local dev: cred.json file present
            with open(cred_path) as f:
                cred_data = json.load(f)
            credentials = ee.ServiceAccountCredentials(
                email=cred_data["client_email"],
                key_file=cred_path,
            )
            ee.Initialize(credentials=credentials, project=GEE_PROJECT)
        else:
            # Fall back to user credentials (~/.config/earthengine/credentials)
            ee.Initialize(project=GEE_PROJECT)
        _initialized = True


class LandsatTemps(TypedDict):
    outletTempC: float
    baselineTempC: float
    delta: float
    satellite: str
    observedAt: str  # ISO date string


def get_landsat_temps(lat: float, lon: float) -> LandsatTemps | None:
    """
    Query Landsat 8/9 for the most recent valid water temperature at (lat, lon).

    Returns outlet temp (300m zone), baseline temp (200–500m background ring),
    and delta. Returns None if no cloud-free scene with valid water pixels exists.
    """
    _ensure_init()

    site = ee.Geometry.Point([lon, lat])
    outlet_buffer = site.buffer(_OUTLET_RADIUS_M)
    background_buffer = site.buffer(_BACKGROUND_OUTER_M).difference(site.buffer(_BACKGROUND_INNER_M))

    end_date = datetime.now(tz=timezone.utc)
    start_date = end_date - timedelta(days=_LOOKBACK_DAYS)

    landsat = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(outlet_buffer)
        .filterDate(start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))
        .filter(ee.Filter.lt("CLOUD_COVER", _MAX_CLOUD_PCT))
        .map(prepare_landsat_image)
        .sort("system:time_start", False)  # most recent first
    )

    # Try scenes from newest to oldest until we find one with valid water pixels
    scene_list = landsat.toList(10)
    count = scene_list.size().getInfo()

    for i in range(min(count, 10)):
        img = ee.Image(scene_list.get(i))
        result = _extract_temps(img, outlet_buffer, background_buffer)
        if result is not None:
            return result

    return None


def prepare_landsat_image(image: ee.Image) -> ee.Image:
    """Cloud mask + thermal band (ST_B10 → °C). Shared by point analysis and tile layer."""
    qa = image.select("QA_PIXEL")
    cloud_mask = (
        qa.bitwiseAnd(1 << 4).eq(0)
        .And(qa.bitwiseAnd(1 << 3).eq(0))
        .And(qa.bitwiseAnd(1 << 2).eq(0))
        .And(qa.bitwiseAnd(1 << 1).eq(0))
    )
    temp_k = image.select("ST_B10").multiply(0.00341802).add(149.0)
    temp_c = temp_k.subtract(273.15).rename("water_temp_c")

    green = image.select("SR_B3").multiply(0.0000275).add(-0.2)
    nir = image.select("SR_B5").multiply(0.0000275).add(-0.2)
    ndwi = green.subtract(nir).divide(green.add(nir)).rename("NDWI")
    water_mask = ndwi.gt(-0.2).rename("water_mask").focal_max(radius=1)

    return (
        image.updateMask(cloud_mask)
        .addBands(temp_c)
        .addBands(ndwi)
        .addBands(water_mask)
    )


def _extract_temps(
    image: ee.Image,
    outlet_buffer: ee.Geometry,
    background_buffer: ee.Geometry,
) -> LandsatTemps | None:
    """Extract outlet and background mean water temps from one Landsat scene."""
    water_temp = image.select("water_temp_c").updateMask(image.select("water_mask"))

    outlet_props = water_temp.reduceRegion(
        reducer=ee.Reducer.mean(),
        geometry=outlet_buffer,
        scale=100,
        maxPixels=1e9,
        bestEffort=True,
    )
    background_props = water_temp.rename("background_temp_c").reduceRegion(
        reducer=ee.Reducer.mean(),
        geometry=background_buffer,
        scale=100,
        maxPixels=1e9,
        bestEffort=True,
    )
    props = outlet_props.combine(background_props).getInfo()

    outlet = props.get("water_temp_c")
    baseline = props.get("background_temp_c")

    if outlet is None or baseline is None:
        return None

    satellite = image.get("SPACECRAFT_ID").getInfo() or "Landsat"
    date_ms = image.get("system:time_start").getInfo()
    observed_at = datetime.fromtimestamp(date_ms / 1000, tz=timezone.utc).strftime("%Y-%m-%d")

    return LandsatTemps(
        outletTempC=round(float(outlet), 2),
        baselineTempC=round(float(baseline), 2),
        delta=round(float(outlet) - float(baseline), 2),
        satellite=satellite,
        observedAt=observed_at,
    )


def get_landsat_temp_series(
    lat: float,
    lon: float,
    lookback_days: int = 365,
    max_scenes: int = 30,
) -> list[LandsatTemps]:
    """
    Return all valid Landsat temperature readings at (lat, lon) over the lookback window.
    Sorted oldest-first. Used for temperature history charts.
    """
    _ensure_init()

    site = ee.Geometry.Point([lon, lat])
    outlet_buffer = site.buffer(_OUTLET_RADIUS_M)
    background_buffer = site.buffer(_BACKGROUND_OUTER_M).difference(site.buffer(_BACKGROUND_INNER_M))

    end_date = datetime.now(tz=timezone.utc)
    start_date = end_date - timedelta(days=lookback_days)

    landsat = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(outlet_buffer)
        .filterDate(start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))
        .filter(ee.Filter.lt("CLOUD_COVER", _MAX_CLOUD_PCT))
        .map(prepare_landsat_image)
        .sort("system:time_start", True)  # oldest first
    )

    scene_list = landsat.toList(max_scenes)
    count = min(scene_list.size().getInfo(), max_scenes)

    results: list[LandsatTemps] = []
    for i in range(count):
        img = ee.Image(scene_list.get(i))
        result = _extract_temps(img, outlet_buffer, background_buffer)
        if result is not None:
            results.append(result)

    return results


class RegionHotspot(TypedDict):
    id: str
    lat: float
    lon: float
    meanTempC: float
    areaSqM: float
    observedAt: str


# Netherlands bounding box
_NL_BBOX = [3.2, 50.7, 7.3, 53.7]

# Temp thresholds for "yellow" (warning) and "red" (critical) pixels
_WARN_TEMP_C = 15.0
_CRIT_TEMP_C = 20.0

# Minimum blob area to avoid single-pixel noise (m²)
_MIN_AREA_SQM = 30000  # ~200 m × 150 m


def scan_region_hotspots() -> list[RegionHotspot]:
    """
    Scan the full Netherlands region for warm/hot water blobs using Landsat 8/9.

    Finds connected groups of water pixels above warning threshold (≥15°C),
    returns their centroids, mean temp, and area. These become hotspot circles
    on the map regardless of proximity to known facilities.
    """
    _ensure_init()

    region = ee.Geometry.Rectangle(_NL_BBOX)
    end_date = datetime.now(tz=timezone.utc)
    start_date = end_date - timedelta(days=_LOOKBACK_DAYS)

    mosaic = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(region)
        .filterDate(start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))
        .filter(ee.Filter.lt("CLOUD_COVER", _MAX_CLOUD_PCT))
        .map(prepare_landsat_image)
        .select("water_temp_c")
        .median()  # median mosaic reduces cloud contamination better than newest-first
    )

    # Mask to water pixels only and pixels above warning threshold
    water_mask = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(region)
        .filterDate(start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))
        .filter(ee.Filter.lt("CLOUD_COVER", _MAX_CLOUD_PCT))
        .map(prepare_landsat_image)
        .select("water_mask")
        .max()
    )

    hot_pixels = (
        mosaic
        .updateMask(water_mask)
        .updateMask(mosaic.gte(_WARN_TEMP_C))
    )

    # Label connected components — each blob gets a unique integer label
    connected = hot_pixels.connectedComponents(
        connectedness=ee.Kernel.plus(1),
        maxSize=256,
    )

    # Reduce each blob to its stats
    blobs = connected.select("water_temp_c").addBands(
        connected.select("labels")
    ).reduceConnectedComponents(
        reducer=ee.Reducer.mean().combine(ee.Reducer.count(), "", True),
        labelBand="labels",
        maxSize=256,
    )

    # Get blob vectors with area
    vectors = hot_pixels.reduceToVectors(
        reducer=ee.Reducer.mean(),
        geometry=region,
        scale=100,
        maxPixels=1e8,
        bestEffort=True,
        geometryType="centroid",
        labelProperty="label",
    )

    features = vectors.getInfo().get("features", [])

    # Get the observed date from the most recent scene in the mosaic
    latest = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(region)
        .filterDate(start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))
        .filter(ee.Filter.lt("CLOUD_COVER", _MAX_CLOUD_PCT))
        .sort("system:time_start", False)
        .first()
    )
    date_ms = latest.get("system:time_start").getInfo()
    observed_at = datetime.fromtimestamp(date_ms / 1000, tz=timezone.utc).strftime("%Y-%m-%d")

    hotspots: list[RegionHotspot] = []
    for i, feat in enumerate(features):
        props = feat.get("properties", {})
        geom = feat.get("geometry", {})
        coords = geom.get("coordinates", [None, None])
        mean_temp = props.get("mean", props.get("water_temp_c"))
        count = props.get("count", 1)

        if mean_temp is None or coords[0] is None:
            continue

        area_sq_m = count * 100 * 100  # each pixel is ~100m × 100m at scale=100
        if area_sq_m < _MIN_AREA_SQM:
            continue

        hotspots.append(RegionHotspot(
            id=f"rh-{i}",
            lat=round(float(coords[1]), 6),
            lon=round(float(coords[0]), 6),
            meanTempC=round(float(mean_temp), 2),
            areaSqM=int(area_sq_m),
            observedAt=observed_at,
        ))

    return hotspots

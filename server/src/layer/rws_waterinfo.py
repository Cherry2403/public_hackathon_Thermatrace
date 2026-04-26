import time

import requests
from fastapi import APIRouter
from pyproj import Transformer

router = APIRouter(prefix="/v1/layers")

RWS_URL = (
    "https://waterinfo.rws.nl/api/point/latestmeasurement?parameterId=watertemperatuur"
)

_transformer = Transformer.from_crs("EPSG:25831", "EPSG:4326", always_xy=True)
_cache: dict = {"data": None, "expires_at": 0.0}
CACHE_TTL = 300  # 5 minutes — measurements update every ~30 min


@router.get("/rws/watertemperature")
def layer_rws_watertemperature():
    now = time.time()
    if _cache["data"] is None or now > _cache["expires_at"]:
        resp = requests.get(RWS_URL)
        resp.raise_for_status()
        geojson = resp.json()

        for feature in geojson["features"]:
            x, y = feature["geometry"]["coordinates"]
            lon, lat = _transformer.transform(x, y)
            feature["geometry"]["coordinates"] = [lon, lat]
            feature.pop("crs", None)

        geojson.pop("crs", None)
        _cache["data"] = geojson
        _cache["expires_at"] = now + CACHE_TTL

    return _cache["data"]

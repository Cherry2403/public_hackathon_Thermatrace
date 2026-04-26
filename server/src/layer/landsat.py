import time
from datetime import date, timedelta

import ee
from fastapi import APIRouter

from gee import _ensure_init, prepare_landsat_image

router = APIRouter(prefix="/v1/layers")

_tile_url_format: str | None = None
_tile_url_expires: float = 0.0
CACHE_TTL = 3600  # GEE map tokens expire after ~1 hour


def _get_tile_url_format() -> str:
    global _tile_url_format, _tile_url_expires
    now = time.time()
    if _tile_url_format is None or now > _tile_url_expires:
        _ensure_init()

        end = date.today()
        start = end - timedelta(days=60)

        dataset = (
            ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
            .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
            .filterDate(start.isoformat(), end.isoformat())
            .filter(ee.Filter.lt("CLOUD_COVER", 40))
            .map(prepare_landsat_image)
            .select("water_temp_c")
            .mosaic()
        )

        map_id = dataset.getMapId({
            "bands": ["water_temp_c"],
            "min": 5.0,
            "max": 30.0,
            "palette": ["000080", "0000ff", "00ffff", "00ff00", "ffff00", "ff0000"],
        })
        _tile_url_format = map_id["tile_fetcher"].url_format
        _tile_url_expires = now + CACHE_TTL

    return _tile_url_format


@router.get("/landsat/tile-url")
def layer_landsat_tile_url():
    """Return the GEE tile URL template so the frontend can fetch tiles directly."""
    return {"url": _get_tile_url_format()}

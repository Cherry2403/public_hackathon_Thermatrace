import time
from datetime import date, timedelta

import ee
import requests
from fastapi import APIRouter, Response

router = APIRouter(prefix="/v1/layers")

_tile_url_format: str | None = None
_tile_url_expires: float = 0.0
CACHE_TTL = 3600  # GEE map tokens expire after ~1 hour


def _apply_scale_factors(image):
    optical_bands = image.select("SR_B.").multiply(0.0000275).add(-0.2)
    thermal_bands = image.select("ST_B.*").multiply(0.00341802).add(149.0)
    return image.addBands(optical_bands, None, True).addBands(thermal_bands, None, True)


def _get_tile_url_format() -> str:
    global _tile_url_format, _tile_url_expires
    now = time.time()
    if _tile_url_format is None or now > _tile_url_expires:
        ee.Initialize()

        end = date.today()
        start = end - timedelta(days=30)

        dataset = (
            ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
            .filterDate(start.isoformat(), end.isoformat())
            .map(_apply_scale_factors)
            .mosaic()
        )

        map_id = dataset.getMapId(
            {
                "bands": ["SR_B4", "SR_B3", "SR_B2"],
                "min": 0.0,
                "max": 0.3,
            }
        )
        _tile_url_format = map_id["tile_fetcher"].url_format
        _tile_url_expires = now + CACHE_TTL

    return _tile_url_format


@router.get("/landsat/{z}/{x}/{y}")
def layer_landsat(z: int, x: int, y: int):
    url = _get_tile_url_format().format(x=x, y=y, z=z)
    resp = requests.get(url)
    return Response(
        content=resp.content,
        media_type=resp.headers.get("content-type", "image/png"),
        headers={"Cache-Control": "public, max-age=3600"},
    )

import math
import os

import openeo
from fastapi import APIRouter, Response

router = APIRouter(prefix="/v1/layers")

SH_PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process"

THERMAL_EVALSCRIPT = """//VERSION=3
const blue_red = [
  [223, 0x002863],
  [253, 0x2e82ff],
  [263, 0x80b3ff],
  [272, 0xe0edff],
  [273, 0xffffff],
  [274, 0xfefce7],
  [283, 0xFDE191],
  [293, 0xf69855],
  [303, 0xec6927],
  [323, 0xaa2d1d],
];

const viz = new ColorRampVisualizer(blue_red);

function setup() {
  return {
    input: [{ bands: ["S8", "dataMask"] }],
    output: { bands: 4 }
  };
}

function evaluatePixel(samples) {
  let val = viz.process(samples.S8);
  val.push(samples.dataMask);
  return val;
}"""

_con: openeo.Connection | None = None
_tile_cache: dict[tuple, bytes] = {}


def _get_connection() -> openeo.Connection:
    global _con
    if _con is None:
        _con = openeo.connect("https://openeo.dataspace.copernicus.eu")
        _con.authenticate_oidc_client_credentials(
            client_id=os.environ["CDSE_CLIENT_ID"],
            client_secret=os.environ["CDSE_CLIENT_SECRET"],
        )
    return _con


def _tile_to_bbox(x: int, y: int, z: int) -> list[float]:
    n = math.pi - (2 * math.pi * y) / (2**z)
    return [
        (x / (2**z)) * 360 - 180,
        math.degrees(math.atan(math.sinh(n))),
        ((x + 1) / (2**z)) * 360 - 180,
        math.degrees(math.atan(math.sinh(math.pi - (2 * math.pi * (y + 1)) / (2**z)))),
    ]


@router.get("/copernicus/{z}/{x}/{y}")
def layer_copernicus(z: int, x: int, y: int):
    key = (z, x, y)
    if key not in _tile_cache:
        bbox = _tile_to_bbox(x, y, z)
        con = _get_connection()
        resp = con.session.post(
            SH_PROCESS_URL,
            json={
                "input": {
                    "bounds": {"bbox": bbox},
                    "data": [
                        {
                            "type": "sentinel-3-slstr",
                            "dataFilter": {
                                "timeRange": {
                                    "from": "2026-03-01T00:00:00Z",
                                    "to": "2026-04-15T23:59:59Z",
                                }
                            },
                        }
                    ],
                },
                "output": {
                    "width": 256,
                    "height": 256,
                    "responses": [
                        {"identifier": "default", "format": {"type": "image/png"}}
                    ],
                },
                "evalscript": THERMAL_EVALSCRIPT,
            },
        )
        resp.raise_for_status()
        _tile_cache[key] = resp.content

    return Response(
        content=_tile_cache[key],
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )

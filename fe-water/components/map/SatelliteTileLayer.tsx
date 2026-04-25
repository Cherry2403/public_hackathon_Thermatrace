"use client";

// SatelliteTileLayer — renders full-map Landsat thermal raster tiles from Google Earth Engine.
//
// Tile sources (pre-rendered by GEE, from derk/index.html):
//   LANDSAT_8_THERMAL  — Landsat 8 TIRS Band 10 thermal composite over Netherlands
//   LANDSAT_9_THERMAL  — Landsat 9 TIRS thermal composite (alternate scene)
//
// Colour ramp: deep blue (cold, ~10 °C) → cyan → green → yellow → red (warm, ~30 °C)
// Resolution: 30 m / pixel (native Landsat thermal band, resampled)
//
// Integration note: when BE exposes a fresh GEE tile URL, swap the TILE_URLS value —
// no other changes needed.

import { TileLayer } from "react-leaflet";

// GEE pre-rendered tile URLs from derk/services (stayhydrated-494408 project)
export const SATELLITE_TILE_URLS = {
  landsat8: "https://earthengine.googleapis.com/v1/projects/stayhydrated-494408/maps/5796b04d9075047b2db282a1a0be1541-b58944b33dcfc0a213569227ce78d254/tiles/{z}/{x}/{y}",
  landsat9: "https://earthengine.googleapis.com/v1/projects/stayhydrated-494408/maps/0e9185e20755fe61d857fbf88c02019c-b774dc2a2d13bef93fd0b59ac36fba6b/tiles/{z}/{x}/{y}",
  // Sentinel-3 SLSTR (1 km resolution, requires Copernicus proxy at localhost:3000):
  // sentinel3: "http://localhost:3000/tiles/{z}/{x}/{y}",
} as const;

export type SatelliteTileSource = keyof typeof SATELLITE_TILE_URLS;

type Props = {
  source?: SatelliteTileSource;
  opacity?: number;
};

export function SatelliteTileLayer({ source = "landsat8", opacity = 0.7 }: Props) {
  return (
    <TileLayer
      url={SATELLITE_TILE_URLS[source]}
      attribution="Google Earth Engine · Landsat 8/9 TIRS · USGS Collection 2"
      tileSize={256}
      minZoom={5}
      maxZoom={14}
      opacity={opacity}
      crossOrigin="anonymous"
    />
  );
}

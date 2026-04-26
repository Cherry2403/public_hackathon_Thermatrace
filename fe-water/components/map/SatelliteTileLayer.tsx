"use client";

import { useEffect, useState } from "react";
import { TileLayer } from "react-leaflet";

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ?? "http://localhost:8000";


export function SatelliteTileLayer({ opacity = 0.7 }: { opacity?: number }) {
  const [tileUrl, setTileUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${BACKEND_BASE}/v1/layers/landsat/tile-url`)
      .then((r) => r.json())
      .then((data) => setTileUrl(data.url))
      .catch(() => {});
  }, []);

  if (!tileUrl) return null;

  return (
    <TileLayer
      key={tileUrl}
      url={tileUrl}
      attribution="Google Earth Engine · Landsat 8/9 ST_B10 · USGS Collection 2"
      tileSize={256}
      minZoom={5}
      maxZoom={14}
      opacity={opacity}
      crossOrigin="anonymous"
    />
  );
}


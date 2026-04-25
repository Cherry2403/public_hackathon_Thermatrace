"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer as LeafletMap, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { useState, useCallback } from "react";
import type { Facility } from "@/lib/types";
import { useMapData } from "./useMapData";
import {
  DEFAULT_LAYERS,
  LayerControls,
  type LayerToggles,
} from "./LayerControls";
import { SensorLayer } from "./SensorLayer";
import { RwsSensorLayer } from "./RwsSensorLayer";
import { SatelliteZoneLayer } from "./SatelliteZoneLayer";
import { SatelliteTileLayer } from "./SatelliteTileLayer";
import { FacilityMarkers } from "./FacilityMarkers";
import { HotspotOverlay } from "./HotspotOverlay";
import { FlowArrows } from "./FlowArrows";
import { FacilityPanel } from "./FacilityPanel";
import { AMSTERDAM_BOUNDS, AMSTERDAM_CENTER } from "./thermal-grid";

const TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png";
const LABEL_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export function MapContainer() {
  const { facilities, hotspots, sensors, satelliteZones, rwsSensors, backendDCs, backendSensors, loading, error } = useMapData();
  const [toggles, setToggles] = useState<LayerToggles>(DEFAULT_LAYERS);
  const [selected, setSelected] = useState<Facility | null>(null);

  // Stable callback — avoids re-triggering useEffect in FacilityPanel on every render
  const handleClose = useCallback(() => setSelected(null), []);

  return (
    <div className="absolute inset-0">
      <LeafletMap
        center={[AMSTERDAM_CENTER.lat, AMSTERDAM_CENTER.lng]}
        zoom={11}
        minZoom={9}
        maxZoom={16}
        scrollWheelZoom
        zoomControl={false}
        maxBounds={[
          [AMSTERDAM_BOUNDS.south - 0.3, AMSTERDAM_BOUNDS.west - 0.5],
          [AMSTERDAM_BOUNDS.north + 0.3, AMSTERDAM_BOUNDS.east + 0.5],
        ]}
        style={{ height: "100%", width: "100%" }}
        className="bg-[var(--color-base)]"
        attributionControl={false}
      >
        <TileLayer
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          subdomains={["a", "b", "c", "d"]}
        />

        {/* Full-scene GEE raster tile layer — rendered first (base imagery) */}
        {toggles.satelliteTiles && (
          <SatelliteTileLayer source={toggles.satelliteTileSource} opacity={0.7} />
        )}

        {/* Satellite thermal zones — rendered above raster so circles are visible */}
        {toggles.satelliteZones && satelliteZones.length > 0 && (
          <SatelliteZoneLayer zones={satelliteZones} />
        )}

        {toggles.sensors && sensors.length > 0 && (
          <SensorLayer sensors={sensors} />
        )}

        {toggles.wkpSensors && backendSensors.map((s) => (
          <CircleMarker key={s.id} center={[s.lat, s.lng]} radius={4}
            pathOptions={{ color: "#64748b", weight: 1, fillColor: "#64748b", fillOpacity: 0.5 }}>
            <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
              <div className="text-xs"><div className="font-semibold">{s.name}</div>
              {s.organization && <div className="opacity-60">{s.organization}</div>}
              <div className="opacity-40 text-[10px]">Historical — no live feed</div></div>
            </Tooltip>
          </CircleMarker>
        ))}

        {toggles.facilities && backendDCs.map((dc) => (
          <CircleMarker key={dc.id} center={[dc.lat, dc.lng]} radius={6}
            pathOptions={{ color: "#a78bfa", weight: 1.5, fillColor: "#a78bfa", fillOpacity: 0.7 }}>
            <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
              <div className="text-xs"><div className="font-semibold">{dc.name}</div>
              {dc.address && <div className="opacity-60">{dc.address}</div>}</div>
            </Tooltip>
          </CircleMarker>
        ))}

        {toggles.rwsSensors && rwsSensors.length > 0 && (
          <RwsSensorLayer sensors={rwsSensors} />
        )}

        {toggles.hotspots && <HotspotOverlay hotspots={hotspots} />}

        {toggles.flow && (
          <FlowArrows hotspots={hotspots} facilities={facilities} />
        )}

        {toggles.facilities && (
          <FacilityMarkers
            facilities={facilities}
            onSelect={setSelected}
            selectedId={selected?.id ?? null}
          />
        )}

        <TileLayer
          url={LABEL_TILE_URL}
          attribution=""
          subdomains={["a", "b", "c", "d"]}
        />
      </LeafletMap>

      <div className="pointer-events-none absolute inset-0 flex flex-col" style={{ zIndex: 900 }}>
        <div className="flex flex-1 items-start justify-between gap-4 p-4">
          <LayerControls toggles={toggles} onChange={setToggles} />

          <div className="flex flex-col items-end gap-3">
            <StatusOverlay
              loading={loading}
              error={error}
              facilities={facilities.length}
              hotspots={hotspots.length}
            />
          </div>
        </div>

        <Attribution />
      </div>

      <FacilityPanel
        facility={selected}
        hotspots={hotspots}
        onClose={handleClose}
      />
    </div>
  );
}

function StatusOverlay({
  loading,
  error,
  facilities,
  hotspots,
}: {
  loading: boolean;
  error: Error | null;
  facilities: number;
  hotspots: number;
}) {
  return (
    <div className="pointer-events-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-md">
      {error ? (
        <span className="text-[var(--color-status-critical)]">
          Failed to load map data: {error.message}
        </span>
      ) : loading ? (
        <span className="flex items-center gap-2 text-[var(--color-text-muted)]">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-accent)]" />
          Loading thermal data…
        </span>
      ) : (
        <span className="flex items-center gap-3 text-[var(--color-text-secondary)]">
          <span>
            <span className="font-mono text-[var(--color-text-primary)]">
              {facilities}
            </span>{" "}
            facilities
          </span>
          <span aria-hidden className="text-[var(--color-border-strong)]">
            ·
          </span>
          <span>
            <span className="font-mono text-[var(--color-text-primary)]">
              {hotspots}
            </span>{" "}
            hotspots
          </span>
        </span>
      )}
    </div>
  );
}

function Attribution() {
  return (
    <div className="pointer-events-auto px-3 pb-2 text-right text-[10px] text-[var(--color-text-muted)]">
      &copy; OpenStreetMap · &copy; CARTO · Mock TIRS1 data
    </div>
  );
}

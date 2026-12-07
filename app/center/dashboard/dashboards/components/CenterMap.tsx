// app/center/dashboard/components/CenterMap.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";

function makePinIcon(color: string, size = 30): L.DivIcon {
  const h = Math.round(size * 1.25);
  return L.divIcon({
    className: "",
    iconSize: [size, h],
    iconAnchor: [size / 2, h],
    popupAnchor: [0, -h + 4],
    html: `<svg width="${size}" height="${h}" viewBox="0 0 32 40"
        xmlns="http://www.w3.org/2000/svg"
        style="filter:drop-shadow(0 2px 4px rgba(0,0,0,.3));">
        <path d="M16 1C7.7 1 1 7.7 1 16c0 9.5 15 23 15 23s15-13.5 15-23c0-8.3-6.7-15-15-15z"
          fill="${color}" stroke="#fff" stroke-width="2"/>
        <circle cx="16" cy="15" r="5" fill="#fff"/>
      </svg>`,
  });
}

const centerIcon = makePinIcon("#10b981", 34);
const facilityIcon = makePinIcon("#3b82f6", 28);

const DEFAULT = { lat: 6.5244, lng: 3.3792 };

function Recenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    const c = map.getCenter();
    const d = Math.abs(c.lat - center.lat) + Math.abs(c.lng - center.lng);
    if (d > 0.0005) {
      map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 14), {
        duration: 0.6,
      });
    }
  }, [center, map]);
  return null;
}

function Resizer() {
  const map = useMap();
  useEffect(() => {
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 400);
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", onResize);
    };
  }, [map]);
  return null;
}

function ClickToPick({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export interface FacilityPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type?: string;
  available?: number;
  capacity?: number;
}

export interface CenterMapProps {
  center: { lat: number; lng: number } | null;
  facilities?: FacilityPoint[];
  height?: number;
  /** Show user's current location as a blue pulse */
  showUserLocation?: boolean;
  /** Enable click-to-set-location mode (profile editor) */
  editable?: boolean;
  /** Called when user clicks the map in editable mode */
  onLocationPick?: (lat: number, lng: number) => void;
  /** Called when "Use my location" succeeds */
  onUserLocation?: (lat: number, lng: number) => void;
}

export function CenterMap({
  center,
  facilities = [],
  height = 320,
  showUserLocation = true,
  editable = false,
  onLocationPick,
  onUserLocation,
}: CenterMapProps) {
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation not supported on this device");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLoc(next);
        setLocating(false);
        onUserLocation?.(next.lat, next.lng);
      },
      (err) => {
        setGeoError(err.message || "Unable to get location");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  };

  // Auto-request location on mount when showUserLocation is on
  useEffect(() => {
    if (showUserLocation && !userLoc) requestLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showUserLocation]);

  const mapCenter = useMemo(() => {
    if (center) return center;
    if (userLoc) return userLoc;
    if (facilities.length > 0)
      return { lat: facilities[0].lat, lng: facilities[0].lng };
    return DEFAULT;
  }, [center, userLoc, facilities]);

  return (
    <div className="relative" style={{ height }}>
      <MapContainer
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={14}
        scrollWheelZoom
        style={{ height: "100%", width: "100%", borderRadius: 16 }}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          crossOrigin=""
        />

        {center && (
          <Marker position={[center.lat, center.lng]} icon={centerIcon}>
            <Popup>
              <div className="text-xs font-bold">Center</div>
            </Popup>
          </Marker>
        )}

        {userLoc && (
          <>
            <Circle
              center={[userLoc.lat, userLoc.lng]}
              radius={40}
              pathOptions={{
                color: "#3b82f6",
                fillColor: "#93c5fd",
                fillOpacity: 0.35,
                weight: 2,
              }}
            />
            <Circle
              center={[userLoc.lat, userLoc.lng]}
              radius={4}
              pathOptions={{
                color: "#2563eb",
                fillColor: "#2563eb",
                fillOpacity: 1,
                weight: 0,
              }}
            />
          </>
        )}

        {facilities.map((f) => (
          <Marker key={f.id} position={[f.lat, f.lng]} icon={facilityIcon}>
            <Popup>
              <div style={{ fontFamily: "inherit", fontSize: 12 }}>
                <div style={{ fontWeight: 700 }}>{f.name}</div>
                {f.type && <div style={{ color: "#64748b" }}>{f.type}</div>}
                {f.available != null && f.capacity != null && (
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    {f.available}/{f.capacity} available
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {editable && onLocationPick && <ClickToPick onPick={onLocationPick} />}

        <Recenter center={mapCenter} />
        <Resizer />
      </MapContainer>

      {/* Controls */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-2">
        <button
          type="button"
          onClick={requestLocation}
          disabled={locating}
          className="bg-white text-emerald-700 text-[11px] font-bold px-3 py-2 rounded-xl shadow-lg border border-emerald-100 hover:bg-emerald-50 disabled:opacity-60 flex items-center gap-1.5"
        >
          {locating
            ? "Locating…"
            : userLoc
              ? "Re-center me"
              : "Use my location"}
        </button>
      </div>

      {geoError && (
        <div className="absolute bottom-3 left-3 right-3 z-[400] bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold px-3 py-2 rounded-xl">
          {geoError} — you can still use the map without location.
        </div>
      )}

      {editable && (
        <div className="absolute top-3 left-3 z-[400] bg-white/95 text-[10px] font-bold text-emerald-700 uppercase tracking-wider px-3 py-1.5 rounded-xl border border-emerald-100 shadow">
          Click map to set center location
        </div>
      )}
    </div>
  );
}

"use client";
import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { mapStyle } from "@/lib/geo";

/** Draws a circle around an approximate point. Never a pin: student locations are approximate on purpose. */
function circle(lat: number, lng: number, miles: number, steps = 64) {
  const pts: [number, number][] = [];
  const dLat = miles / 69;
  const dLng = miles / (69 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) { const t = (i / steps) * 2 * Math.PI; pts.push([lng + dLng * Math.cos(t), lat + dLat * Math.sin(t)]); }
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [pts] } };
}

export function AreaMap({ lat, lng, miles, className }: { lat: number; lng: number; miles: number; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("maplibre-gl").Map | null = null;
    let cancelled = false;
    import("maplibre-gl").then((maplibre) => {
      if (cancelled || !el.current) return;
      const m = new maplibre.Map({ container: el.current, style: mapStyle() as string, center: [lng, lat], zoom: 10, attributionControl: { compact: true }, cooperativeGestures: true });
      map = m;
      m.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      m.on("load", () => {
        const area = circle(lat, lng, Math.max(miles, 1));
        m.addSource("area", { type: "geojson", data: area });
        m.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": "#161616", "fill-opacity": 0.08 } });
        m.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": "#161616", "line-width": 1.5 } });
        const ring = area.geometry.coordinates[0];
        const lngs = ring.map((p) => p[0]), lats = ring.map((p) => p[1]);
        m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 24, duration: 0 });
      });
    });
    return () => { cancelled = true; map?.remove(); };
  }, [lat, lng, miles]);
  return <div ref={el} role="img" aria-label={`Map of the area this student covers, about ${miles} miles`} className={className} />;
}

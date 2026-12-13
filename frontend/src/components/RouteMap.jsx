import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Durgapur, West Bengal default center
const DURGAPUR_CENTER = [23.535, 87.305];

function makePinIcon(color, label) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function makeBusIcon() {
  return L.divIcon({
    className: 'custom-bus-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:9999px;background:#0f172a;color:#fff;font-size:11px;font-weight:700;border:2px solid #22c55e;box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;">BUS LIVE</div>`,
    iconSize: [74, 26],
    iconAnchor: [37, 13],
  });
}

/**
 * Interactive Leaflet + OpenStreetMap route map.
 * Displays ordered route stops, route polyline, and ONLY shows a live bus marker
 * when real GPS coordinates exist in liveLocation.
 */
export default function RouteMap({
  stops = [],
  liveLocation = null,
  heightClass = 'h-80',
  busNumber = '',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DURGAPUR_CENTER,
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const ordered = [...stops]
      .map((s) => ({
        sequence: s.sequence,
        distanceFromStart: s.distanceFromStart,
        estimatedMinutes: s.estimatedMinutes,
        stop: s.stopId || s,
      }))
      .filter(
        (item) =>
          item.stop &&
          typeof item.stop.latitude === 'number' &&
          typeof item.stop.longitude === 'number'
      )
      .sort((a, b) => (a.sequence || 0) - (b.sequence || 0));

    const coords = [];

    ordered.forEach((item, idx) => {
      const { stop } = item;
      const latlng = [stop.latitude, stop.longitude];
      coords.push(latlng);

      const isFirst = idx === 0;
      const isLast = idx === ordered.length - 1;
      const color = isFirst ? '#16a34a' : isLast ? '#e11d48' : '#4f46e5';
      const label = item.sequence || idx + 1;

      const marker = L.marker(latlng, { icon: makePinIcon(color, label) });
      const roleTag = isFirst ? 'Source' : isLast ? 'Destination' : `Stop #${label}`;
      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;min-width:150px;">
          <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;">${roleTag}</div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;">${stop.stopName}</div>
          <div style="font-size:11px;color:#64748b;">Code: ${stop.code || '--'}</div>
          ${stop.address ? `<div style="font-size:11px;color:#475569;margin-top:3px;">${stop.address}</div>` : ''}
        </div>`
      );
      marker.addTo(group);
    });

    if (coords.length >= 2) {
      L.polyline(coords, {
        color: '#4f46e5',
        weight: 4,
        opacity: 0.85,
        dashArray: '8, 6',
      }).addTo(group);
    }

    if (
      liveLocation &&
      typeof liveLocation.latitude === 'number' &&
      typeof liveLocation.longitude === 'number'
    ) {
      const busLatLng = [liveLocation.latitude, liveLocation.longitude];
      coords.push(busLatLng);
      const busMarker = L.marker(busLatLng, { icon: makeBusIcon() });
      busMarker.bindPopup(
        `<div style="font-family:Inter,sans-serif;">
          <div style="font-weight:700;color:#0f172a;">Bus ${busNumber || 'Live'}</div>
          <div style="font-size:11px;color:#16a34a;">Real GPS Reported</div>
          <div style="font-size:11px;color:#64748b;">Updated: ${
            liveLocation.updatedAt ? new Date(liveLocation.updatedAt).toLocaleTimeString() : 'Just now'
          }</div>
        </div>`
      );
      busMarker.addTo(group);
    }

    if (coords.length > 0) {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    } else {
      map.setView(DURGAPUR_CENTER, 12);
    }
  }, [stops, liveLocation, busNumber]);

  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 relative z-0`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function createPinIcon(variant, label = "") {
  const isCenter = variant === "center";
  const isSelected = variant === "selected";
  const bg = isCenter ? "#0284c7" : isSelected ? "#dc2626" : "#0f766e";
  const size = isSelected ? 34 : 28;

  return L.divIcon({
    className: "custom-osm-pin",
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:999px;
      background:${bg};
      color:#fff;
      border:3px solid #fff;
      box-shadow:0 4px 12px rgba(15,23,42,0.35);
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:12px;
      font-weight:700;
      font-family:Inter,sans-serif;
    ">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function HospitalMap({
  center,
  hospitals,
  selectedHospitalId,
  onSelectHospital,
  routeCoords = [],
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const routeLayerRef = useRef(null);
  const markerMapRef = useRef(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 13,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    const routeGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;
    routeLayerRef.current = routeGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !center) return;

    group.clearLayers();
    markerMapRef.current.clear();

    const bounds = [];

    const centerMarker = L.marker([center.lat, center.lon], {
      icon: createPinIcon("center", "•"),
    }).bindPopup(
      `<strong>Your Location</strong><br/>${escapeHtml(center.display_name)}`
    );
    centerMarker.addTo(group);
    bounds.push([center.lat, center.lon]);

    hospitals.forEach((hospital, index) => {
      const isSelected = hospital.id === selectedHospitalId;
      const marker = L.marker([hospital.lat, hospital.lon], {
        icon: createPinIcon(isSelected ? "selected" : "hospital", String(index + 1)),
      });

      const addressHtml = hospital.address
        ? `<div style="margin-top:4px;font-size:12px;color:#475569;">${escapeHtml(
            hospital.address
          )}</div>`
        : "";

      marker.bindPopup(
        `<div style="min-width:180px;">
          <strong>${escapeHtml(hospital.name)}</strong>
          <div style="font-size:12px;color:#0f766e;margin-top:2px;">
            ${escapeHtml(hospital.facility_type)} &bull; ${hospital.distance_km} km
          </div>
          ${addressHtml}
          <div style="margin-top:6px;">
            <a href="${escapeHtml(
              hospital.directions_url
            )}" target="_blank" rel="noopener noreferrer" style="color:#0f766e;font-weight:600;font-size:12px;">
              Open Directions
            </a>
          </div>
        </div>`
      );

      marker.on("click", () => {
        if (onSelectHospital) {
          onSelectHospital(hospital.id);
        }
      });

      marker.addTo(group);
      markerMapRef.current.set(hospital.id, marker);
      bounds.push([hospital.lat, hospital.lon]);
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else {
      map.setView([center.lat, center.lon], 13);
    }
  }, [center, hospitals, selectedHospitalId, onSelectHospital]);

  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerRef.current;
    if (!map || !routeGroup) return;

    routeGroup.clearLayers();
    if (Array.isArray(routeCoords) && routeCoords.length >= 2) {
      const polyline = L.polyline(routeCoords, {
        color: "#0284c7",
        weight: 5,
        opacity: 0.85,
      });
      polyline.addTo(routeGroup);
      map.fitBounds(polyline.getBounds(), { padding: [44, 44], maxZoom: 16 });
    }
  }, [routeCoords]);

  useEffect(() => {
    if (!selectedHospitalId || !mapRef.current) return;
    const marker = markerMapRef.current.get(selectedHospitalId);
    if (marker) {
      marker.openPopup();
    }
  }, [selectedHospitalId]);

  return (
    <div
      ref={containerRef}
      className="hospital-leaflet-map"
      aria-label="Interactive OpenStreetMap showing nearby hospitals and route"
    />
  );
}

export default HospitalMap;

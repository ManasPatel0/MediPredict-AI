import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function createPinIcon(variant, label = "") {
  const isCenter = variant === "center";
  const isSelected = variant === "selected";
  const isStep = variant === "step";
  const bg = isCenter
    ? "#0284c7"
    : isSelected
    ? "#dc2626"
    : isStep
    ? "#d97706"
    : "#0f766e";
  const size = isSelected ? 34 : isStep ? 24 : 28;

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
      font-size:11px;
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
  livePosition = null,
  hospitals,
  selectedHospitalId,
  onSelectHospital,
  routeCoords = [],
  activeStep = null,
  focusTrigger = 0,
  isFullscreen = false,
  youAreHereLabel = "Your Position",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const routeLayerRef = useRef(null);
  const stepLayerRef = useRef(null);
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
    const stepGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;
    routeLayerRef.current = routeGroup;
    stepLayerRef.current = stepGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      routeLayerRef.current = null;
      stepLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: true });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isFullscreen]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !center) return;

    group.clearLayers();
    markerMapRef.current.clear();

    const bounds = [];
    const activeOrigin = livePosition || center;

    const centerMarker = L.marker([activeOrigin.lat, activeOrigin.lon], {
      icon: createPinIcon("center", "YOU"),
    }).bindPopup(
      `<strong>${escapeHtml(youAreHereLabel)}</strong><br/>${escapeHtml(
        livePosition ? "Live GPS Position" : center.display_name
      )}`
    );
    centerMarker.addTo(group);
    bounds.push([activeOrigin.lat, activeOrigin.lon]);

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
      map.setView([activeOrigin.lat, activeOrigin.lon], 13);
    }
  }, [center, livePosition, hospitals, selectedHospitalId, onSelectHospital, youAreHereLabel]);

  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerRef.current;
    if (!map || !routeGroup) return;

    routeGroup.clearLayers();
    if (Array.isArray(routeCoords) && routeCoords.length >= 2) {
      const polyline = L.polyline(routeCoords, {
        color: "#0284c7",
        weight: 5,
        opacity: 0.9,
      });
      polyline.addTo(routeGroup);
      map.fitBounds(polyline.getBounds(), { padding: [44, 44], maxZoom: 16 });
    }
  }, [routeCoords, focusTrigger]);

  useEffect(() => {
    const map = mapRef.current;
    const stepGroup = stepLayerRef.current;
    if (!map || !stepGroup) return;

    stepGroup.clearLayers();
    if (activeStep && Number.isFinite(activeStep.lat) && Number.isFinite(activeStep.lon)) {
      const stepMarker = L.marker([activeStep.lat, activeStep.lon], {
        icon: createPinIcon("step", "→"),
      }).bindPopup(
        `<div style="min-width:170px;">
          <strong>${escapeHtml(activeStep.instruction)}</strong>
          <div style="font-size:12px;color:#475569;margin-top:3px;">
            ${Math.round(activeStep.distance_m)} m
          </div>
        </div>`
      );
      stepMarker.addTo(stepGroup);
      map.setView([activeStep.lat, activeStep.lon], 16, { animate: true });
      stepMarker.openPopup();
    }
  }, [activeStep]);

  useEffect(() => {
    if (!selectedHospitalId || !mapRef.current || activeStep) return;
    const marker = markerMapRef.current.get(selectedHospitalId);
    if (marker) {
      marker.openPopup();
    }
  }, [selectedHospitalId, activeStep]);

  return (
    <div
      ref={containerRef}
      className="hospital-leaflet-map"
      aria-label="Interactive OpenStreetMap showing nearby hospitals and turn-by-turn route"
    />
  );
}

export default HospitalMap;

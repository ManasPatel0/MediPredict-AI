import { useEffect, useState } from "react";
import { useLanguage } from "../context/useLanguage";
import HospitalMap from "./HospitalMap";
import {
  CheckCircleIcon,
  CompassIcon,
  MapPinIcon,
} from "./Icons";

function formatStepDistance(meters) {
  const m = Number(meters || 0);
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}

function InAppRoutePanel({
  center,
  hospitals,
  selectedHospital,
  onSelectHospitalById,
  routeInfo,
  loadingRoute,
  onRecalculateFromLiveGps,
  compact = false,
}) {
  const { t } = useLanguage();

  const [navigating, setNavigating] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [liveGpsActive, setLiveGpsActive] = useState(false);
  const [livePosition, setLivePosition] = useState(null);
  const [gpsError, setGpsError] = useState("");

  const steps = routeInfo?.steps || [];

  useEffect(() => {
    setActiveStepIdx(0);
  }, [selectedHospital?.id, routeInfo]);

  useEffect(() => {
    if (!liveGpsActive) return undefined;
    if (!navigator.geolocation) {
      setGpsError("GPS tracking is not supported by this browser.");
      setLiveGpsActive(false);
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPos = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
        };
        setLivePosition(nextPos);
        setGpsError("");
        if (onRecalculateFromLiveGps && selectedHospital) {
          onRecalculateFromLiveGps(nextPos, selectedHospital);
        }
      },
      () => {
        setGpsError("Unable to read live GPS signal.");
        setLiveGpsActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [liveGpsActive, onRecalculateFromLiveGps, selectedHospital]);

  const activeStep = navigating && steps.length > 0 ? steps[activeStepIdx] || steps[0] : null;

  const handleToggleDirections = () => {
    if (!navigating) {
      setActiveStepIdx(0);
      setNavigating(true);
    } else {
      setNavigating(false);
      setFocusTrigger((prev) => prev + 1);
    }
  };

  return (
    <div className={`inapp-route-panel ${compact ? "compact" : ""}`}>
      <HospitalMap
        center={center}
        livePosition={livePosition}
        hospitals={hospitals}
        selectedHospitalId={selectedHospital?.id || null}
        onSelectHospital={onSelectHospitalById}
        routeCoords={routeInfo?.coordinates || []}
        activeStep={activeStep}
        focusTrigger={focusTrigger}
        youAreHereLabel={t("hospYouAreHere")}
      />

      {selectedHospital && (
        <div className="route-summary-strip">
          <div className="route-summary-info">
            <strong>
              <CheckCircleIcon size={14} /> {t("hospRouteTo")}{" "}
              {selectedHospital.name}
            </strong>
            <span>
              <MapPinIcon size={13} />{" "}
              {loadingRoute
                ? t("hospCalculatingRoute")
                : routeInfo
                ? `${routeInfo.distance_km} km ${t("hospAway")}${
                    routeInfo.duration_minutes
                      ? ` • ~${Math.round(routeInfo.duration_minutes)} ${t(
                          "hospMinDrive"
                        )}`
                      : ""
                  }`
                : `${selectedHospital.distance_km} km ${t("hospAway")}`}
            </span>
          </div>

          <div className="route-action-buttons">
            <button
              type="button"
              className={`secondary-btn small ${liveGpsActive ? "gps-active" : ""}`}
              onClick={() => setLiveGpsActive((prev) => !prev)}
            >
              <MapPinIcon size={14} />
              <span>
                {liveGpsActive ? t("hospStopLive") : t("hospTrackLive")}
              </span>
            </button>

            <button
              type="button"
              className="primary-btn small-nav-btn"
              onClick={handleToggleDirections}
              disabled={loadingRoute}
            >
              <CompassIcon size={14} />
              <span>{navigating ? t("hospStopNav") : t("hospStartNav")}</span>
            </button>
          </div>
        </div>
      )}

      {gpsError && <div className="auth-error route-gps-error">{gpsError}</div>}

      {navigating && steps.length > 0 && (
        <div className="turn-by-turn-box fade-in">
          <div className="turn-progress-bar-wrap">
            <div className="turn-progress-meta">
              <span>
                Step {activeStepIdx + 1} of {steps.length}
              </span>
              <strong>
                {Math.round(((activeStepIdx + 1) / steps.length) * 100)}%
              </strong>
            </div>
            <div className="confidence-bar">
              <div
                className="confidence-fill"
                style={{
                  width: `${Math.round(((activeStepIdx + 1) / steps.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="turn-box-header">
            <div>
              <span className="eyebrow">{t("hospDirectionsHeading")}</span>
              <small>
                {routeInfo?.route_source || "OpenStreetMap OSRM"} &bull;{" "}
                {steps.length} steps
              </small>
            </div>
            <div className="turn-step-controls">
              <button
                type="button"
                className="secondary-btn small"
                disabled={activeStepIdx <= 0}
                onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
              >
                {t("hospStepPrev")}
              </button>
              <button
                type="button"
                className="secondary-btn small"
                disabled={activeStepIdx >= steps.length - 1}
                onClick={() =>
                  setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1))
                }
              >
                {t("hospStepNext")}
              </button>
              <button
                type="button"
                className="link-inline-btn"
                onClick={() => {
                  setNavigating(false);
                  setFocusTrigger((prev) => prev + 1);
                }}
              >
                {t("hospShowAllRoute")}
              </button>
            </div>
          </div>

          <ol className="turn-steps-list">
            {steps.map((step, idx) => (
              <li
                key={`${idx}-${step.lat}-${step.lon}`}
                className={`turn-step-item ${
                  idx === activeStepIdx ? "active" : ""
                }`}
                onClick={() => setActiveStepIdx(idx)}
              >
                <span className="turn-step-num">{idx + 1}</span>
                <div className="turn-step-text">
                  <strong>{step.instruction}</strong>
                  {step.distance_m > 0 && (
                    <small>{formatStepDistance(step.distance_m)}</small>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default InAppRoutePanel;

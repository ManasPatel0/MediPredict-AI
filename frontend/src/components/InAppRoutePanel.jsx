import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/useLanguage";
import {
  formatSpokenNavigationStep,
  speakNavigationText,
  stopNavigationSpeech,
} from "../utils/voiceNavigation";
import HospitalMap from "./HospitalMap";
import {
  CheckCircleIcon,
  CompassIcon,
  MapPinIcon,
  MaximizeIcon,
  MinimizeIcon,
  VolumeOffIcon,
  VolumeOnIcon,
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
  const { language, t } = useLanguage();
  const panelRef = useRef(null);

  const [navigating, setNavigating] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [liveGpsActive, setLiveGpsActive] = useState(false);
  const [livePosition, setLivePosition] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const steps = routeInfo?.steps || [];

  useEffect(() => {
    setActiveStepIdx(0);
  }, [selectedHospital?.id, routeInfo]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  useEffect(() => {
    return () => {
      stopNavigationSpeech();
    };
  }, []);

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

  const activeStep =
    navigating && steps.length > 0 ? steps[activeStepIdx] || steps[0] : null;

  const spokenPhrase = activeStep
    ? formatSpokenNavigationStep(activeStep, language)
    : "";

  useEffect(() => {
    if (navigating && voiceEnabled && spokenPhrase) {
      speakNavigationText(spokenPhrase, language);
    } else if (!navigating || !voiceEnabled) {
      stopNavigationSpeech();
    }
  }, [navigating, voiceEnabled, spokenPhrase, language]);

  const handleToggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (panelRef.current?.requestFullscreen) {
          await panelRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fullscreen overlay still active
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit failure
      }
    }
  }, [isFullscreen]);

  const handleToggleDirections = () => {
    if (!navigating) {
      setActiveStepIdx(0);
      setNavigating(true);
    } else {
      setNavigating(false);
      stopNavigationSpeech();
      setFocusTrigger((prev) => prev + 1);
    }
  };

  const handleToggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopNavigationSpeech();
      } else if (navigating && spokenPhrase) {
        speakNavigationText(spokenPhrase, language);
      }
      return next;
    });
  };

  return (
    <div
      ref={panelRef}
      className={`inapp-route-panel ${compact ? "compact" : ""} ${
        isFullscreen ? "is-fullscreen" : ""
      }`}
    >
      <div className="map-stage-wrapper">
        <HospitalMap
          center={center}
          livePosition={livePosition}
          hospitals={hospitals}
          selectedHospitalId={selectedHospital?.id || null}
          onSelectHospital={onSelectHospitalById}
          routeCoords={routeInfo?.coordinates || []}
          activeStep={activeStep}
          focusTrigger={focusTrigger}
          isFullscreen={isFullscreen}
          youAreHereLabel={t("hospYouAreHere")}
        />

        {/* Top-Right Corner Map Controls (Fullscreen & Quick Voice) */}
        <div className="map-corner-controls">
          <button
            type="button"
            className={`map-corner-btn ${voiceEnabled ? "voice-on" : ""}`}
            onClick={handleToggleVoice}
            title={voiceEnabled ? t("hospVoiceOn") : t("hospVoiceMuted")}
            aria-label={voiceEnabled ? t("hospVoiceOn") : t("hospVoiceMuted")}
          >
            {voiceEnabled ? <VolumeOnIcon size={16} /> : <VolumeOffIcon size={16} />}
          </button>

          <button
            type="button"
            className="map-corner-btn"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? t("hospExitFullscreen") : t("hospFullscreen")}
            aria-label={
              isFullscreen ? t("hospExitFullscreen") : t("hospFullscreen")
            }
          >
            {isFullscreen ? <MinimizeIcon size={16} /> : <MaximizeIcon size={16} />}
          </button>
        </div>

        {/* Live Spoken Instruction Banner Floating on Map */}
        {navigating && spokenPhrase && (
          <div className="map-live-voice-banner fade-in">
            <div className="voice-banner-text">
              <span className="voice-step-badge">
                {activeStepIdx + 1}/{steps.length}
              </span>
              <strong>{spokenPhrase}</strong>
            </div>
            <button
              type="button"
              className="voice-replay-btn"
              onClick={() => speakNavigationText(spokenPhrase, language)}
              title={t("hospRepeatVoice")}
            >
              <VolumeOnIcon size={15} />
              <span>{t("hospRepeatVoice")}</span>
            </button>
          </div>
        )}
      </div>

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
              className={`secondary-btn small ${voiceEnabled ? "voice-active" : ""}`}
              onClick={handleToggleVoice}
            >
              {voiceEnabled ? (
                <VolumeOnIcon size={14} />
              ) : (
                <VolumeOffIcon size={14} />
              )}
              <span>{voiceEnabled ? t("hospVoiceOn") : t("hospVoiceMuted")}</span>
            </button>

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
              className="primary-btn small-nav-btn shiny-btn"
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
                  stopNavigationSpeech();
                  setFocusTrigger((prev) => prev + 1);
                }}
              >
                {t("hospShowAllRoute")}
              </button>
            </div>
          </div>

          <ol className="turn-steps-list">
            {steps.map((step, idx) => {
              const stepSpeech = formatSpokenNavigationStep(step, language);
              return (
                <li
                  key={`${idx}-${step.lat}-${step.lon}`}
                  className={`turn-step-item ${
                    idx === activeStepIdx ? "active" : ""
                  }`}
                  onClick={() => setActiveStepIdx(idx)}
                >
                  <span className="turn-step-num">{idx + 1}</span>
                  <div className="turn-step-text">
                    <strong>{stepSpeech || step.instruction}</strong>
                    {step.distance_m > 0 && (
                      <small>{formatStepDistance(step.distance_m)}</small>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

export default InAppRoutePanel;

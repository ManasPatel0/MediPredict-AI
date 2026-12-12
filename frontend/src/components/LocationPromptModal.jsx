import { useState } from "react";
import { useLanguage } from "../context/useLanguage";
import { useUserLocation } from "../context/useLocationContext";
import { useToast } from "../context/useToast";
import {
  CloseIcon,
  CompassIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "./Icons";

function LocationPromptModal() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const {
    promptOpen,
    locating,
    locationError,
    closeLocationPrompt,
    detectCurrentLocation,
    setManualLocation,
  } = useUserLocation();

  const [cityInput, setCityInput] = useState("");

  if (!promptOpen) return null;

  const handleUseGps = async () => {
    const loc = await detectCurrentLocation();
    if (loc) {
      showToast(`Location set: ${loc.label.split(",")[0]}`);
      closeLocationPrompt();
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const loc = await setManualLocation(cityInput);
    if (loc) {
      showToast(`Location set: ${loc.label.split(",")[0]}`);
      setCityInput("");
      closeLocationPrompt();
    }
  };

  return (
    <div
      className="location-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="location-modal-card fade-in">
        <button
          type="button"
          className="modal-close-btn"
          onClick={closeLocationPrompt}
          aria-label="Close location prompt"
        >
          <CloseIcon size={18} />
        </button>

        <div className="location-modal-icon">
          <MapPinIcon size={24} />
        </div>

        <span className="eyebrow">{t("locEyebrow")}</span>
        <h2 id="location-modal-title">{t("locTitle")}</h2>
        <p className="location-modal-desc">{t("locDesc")}</p>

        <button
          type="button"
          className="primary-btn location-gps-btn"
          onClick={handleUseGps}
          disabled={locating}
        >
          <CompassIcon size={17} />
          <span>{locating ? t("locDetecting") : t("locGpsBtn")}</span>
        </button>

        <div className="location-divider">
          <span>{t("locOrCity")}</span>
        </div>

        <form className="location-manual-form" onSubmit={handleManualSubmit}>
          <input
            type="text"
            placeholder={t("locPlaceholder")}
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            disabled={locating}
            aria-label="Enter city or area"
          />
          <button
            type="submit"
            className="secondary-btn"
            disabled={locating || !cityInput.trim()}
          >
            {t("locSave")}
          </button>
        </form>

        {locationError && (
          <div className="auth-error location-modal-error" role="alert">
            {locationError}
          </div>
        )}

        <div className="location-modal-footer">
          <span className="location-privacy-note">
            <ShieldCheckIcon size={14} />
            <span>{t("locPrivacy")}</span>
          </span>
          <button
            type="button"
            className="link-inline-btn"
            onClick={closeLocationPrompt}
          >
            {t("locSkip")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LocationPromptModal;

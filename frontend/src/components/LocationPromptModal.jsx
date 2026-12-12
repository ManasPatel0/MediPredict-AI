import { useState } from "react";
import { useUserLocation } from "../context/useLocationContext";
import {
  CloseIcon,
  CompassIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "./Icons";

function LocationPromptModal() {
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
      closeLocationPrompt();
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const loc = await setManualLocation(cityInput);
    if (loc) {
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

        <span className="eyebrow">PERSONALIZED CARE SETUP</span>
        <h2 id="location-modal-title">Share Your Current Location</h2>
        <p className="location-modal-desc">
          Before talking with our Care Assistant, please set your current
          location so we can suggest real nearby doctors, hospitals, and map
          routes whenever you need medical care.
        </p>

        <button
          type="button"
          className="primary-btn location-gps-btn"
          onClick={handleUseGps}
          disabled={locating}
        >
          <CompassIcon size={17} />
          <span>
            {locating ? "Detecting Location..." : "Use My Current Location (GPS)"}
          </span>
        </button>

        <div className="location-divider">
          <span>or enter your city / area</span>
        </div>

        <form className="location-manual-form" onSubmit={handleManualSubmit}>
          <input
            type="text"
            placeholder="e.g. Ahmedabad, Mumbai, Boston..."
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
            Save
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
            <span>Used only for nearby OpenStreetMap hospital lookup.</span>
          </span>
          <button
            type="button"
            className="link-inline-btn"
            onClick={closeLocationPrompt}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}

export default LocationPromptModal;

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useLanguage } from "../context/useLanguage";
import { useUserLocation } from "../context/useLocationContext";
import InAppRoutePanel from "../components/InAppRoutePanel";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  CompassIcon,
  HospitalBuildingIcon,
  InfoCircleIcon,
  MapPinIcon,
  PhoneIcon,
  SearchIcon,
} from "../components/Icons";

const SPECIALTY_OPTIONS = [
  { value: "", label: "Auto / All Medical Facilities" },
  { value: "General Practice", label: "General Practice" },
  { value: "Endocrinology", label: "Endocrinology (Metabolic / Diabetes)" },
  { value: "Cardiology", label: "Cardiology (Heart & Blood Pressure)" },
  { value: "Emergency", label: "Emergency Care" },
];

function Hospitals() {
  const [searchParams] = useSearchParams();
  const initialSpecialty = searchParams.get("specialty") || "";
  const { t } = useLanguage();
  const { userLocation } = useUserLocation();

  const [locationQuery, setLocationQuery] = useState(
    () => userLocation?.label || ""
  );
  const [radiusKm, setRadiusKm] = useState("10");
  const [specialty, setSpecialty] = useState(initialSpecialty);

  const [result, setResult] = useState(null);
  const [facilityFilter, setFacilityFilter] = useState("all");
  const [selectedHospitalId, setSelectedHospitalId] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const loadRouteForHospital = useCallback(async (origin, hospital) => {
    if (!origin || !hospital) return;
    setLoadingRoute(true);
    try {
      const res = await api.get("/hospitals/route", {
        params: {
          from_lat: origin.lat,
          from_lon: origin.lon,
          to_lat: hospital.lat,
          to_lon: hospital.lon,
        },
      });
      setRouteInfo(res.data);
    } catch {
      setRouteInfo(null);
    } finally {
      setLoadingRoute(false);
    }
  }, []);

  const fetchHospitals = useCallback(
    async (params) => {
      setLoading(true);
      setError("");
      setRouteInfo(null);
      try {
        const response = await api.get("/hospitals/nearby", { params });
        setResult(response.data);
        const first = response.data?.hospitals?.[0] || null;
        setSelectedHospitalId(first?.id || null);
        if (first && response.data?.query_center) {
          loadRouteForHospital(response.data.query_center, first);
        }
      } catch (err) {
        setError(
          extractApiError(
            err,
            "Unable to fetch nearby hospitals from OpenStreetMap right now."
          )
        );
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [loadRouteForHospital]
  );

  const handleSelectHospital = (hospital) => {
    setSelectedHospitalId(hospital.id);
    if (result?.query_center) {
      loadRouteForHospital(result.query_center, hospital);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = locationQuery.trim();
    if (!cleaned) {
      setError("Please enter a city, area, or postal code, or use your GPS location.");
      return;
    }
    const params = {
      location: cleaned,
      radius_km: Number(radiusKm),
    };
    if (specialty) params.specialty = specialty;
    fetchHospitals(params);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser. Please search by city name.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const params = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
          radius_km: Number(radiusKm),
        };
        if (specialty) params.specialty = specialty;
        fetchHospitals(params);
      },
      () => {
        setLocating(false);
        setError(
          "Could not access browser location permission. Please type a city or address instead."
        );
      },
      { timeout: 10000 }
    );
  };

  useEffect(() => {
    if (initialSpecialty) {
      setSpecialty(initialSpecialty);
    }
  }, [initialSpecialty]);

  useEffect(() => {
    if (userLocation && !result && !loading) {
      const params = {
        lat: userLocation.lat,
        lon: userLocation.lon,
        location: userLocation.label,
        radius_km: Number(radiusKm),
      };
      if (initialSpecialty) params.specialty = initialSpecialty;
      fetchHospitals(params);
    }
  }, [userLocation, result, loading, radiusKm, initialSpecialty, fetchHospitals]);

  const visibleHospitals = (result?.hospitals || []).filter((h) => {
    if (facilityFilter === "hospital") {
      return h.facility_type === "Hospital";
    }
    if (facilityFilter === "emergency") {
      return h.emergency?.toLowerCase() === "yes";
    }
    return true;
  });

  const selectedHospital =
    visibleHospitals.find((h) => h.id === selectedHospitalId) ||
    visibleHospitals[0] ||
    null;

  return (
    <div className="hospitals-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">{t("hospEyebrow")}</span>
          <h1>{t("hospTitle")}</h1>
          <p>{t("hospSub")}</p>
        </div>

        <div className="predict-header-icon">
          <HospitalBuildingIcon size={28} />
        </div>
      </section>

      <form className="hospital-search-bar" onSubmit={handleSearch}>
        <div className="hospital-input-group">
          <SearchIcon size={17} />
          <input
            type="text"
            placeholder={t("hospSearchPlaceholder")}
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            aria-label={t("hospSearchPlaceholder")}
          />
        </div>

        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Medical specialty focus"
        >
          {SPECIALTY_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value)}
          aria-label="Search radius"
        >
          <option value="5">5 km</option>
          <option value="10">10 km</option>
          <option value="15">15 km</option>
          <option value="25">25 km</option>
        </select>

        <button type="submit" className="primary-btn" disabled={loading || locating}>
          <MapPinIcon size={16} />
          <span>{loading ? t("hospSearching") : t("hospFindBtn")}</span>
        </button>

        <button
          type="button"
          className="secondary-btn"
          onClick={handleUseCurrentLocation}
          disabled={loading || locating}
        >
          <CompassIcon size={16} />
          <span>{locating ? t("locDetecting") : t("hospMyLocBtn")}</span>
        </button>
      </form>

      {error && (
        <div className="auth-error hospital-error" role="alert">
          <AlertTriangleIcon size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="state-card">
          <div className="state-icon pulse">
            <ActivityPulseIcon size={28} />
          </div>
          <h2>{t("hospSearching")}</h2>
        </div>
      ) : !result ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <HospitalBuildingIcon size={30} />
          </div>
          <h2>{t("hospTitle")}</h2>
          <p>{t("hospSub")}</p>
        </div>
      ) : (
        <div className="hospital-results-section fade-in">
          <div className="hospital-meta-bar">
            <div>
              <strong>
                {visibleHospitals.length} / {result.total_found} {t("navHospitals")}
              </strong>{" "}
              <span>{result.query_center.display_name}</span>
              {result.specialty_focus && (
                <span className="vital-chip info">{result.specialty_focus}</span>
              )}
            </div>
            <small>{result.attribution}</small>
          </div>

          <div className="risk-filter-pills">
            {[
              { id: "all", label: "All Facilities" },
              { id: "hospital", label: "Hospitals Only" },
              { id: "emergency", label: "Emergency Tagged" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`preset-pill ${
                  facilityFilter === pill.id ? "active" : ""
                }`}
                onClick={() => setFacilityFilter(pill.id)}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {visibleHospitals.length === 0 ? (
            <div className="empty-inline">
              <h3>No matching facilities for this filter</h3>
              <button
                type="button"
                className="secondary-btn small"
                onClick={() => setFacilityFilter("all")}
              >
                Show All Facilities
              </button>
            </div>
          ) : (
            <div className="hospital-split-layout">
              <div className="hospital-cards-list">
                {visibleHospitals.map((hospital, idx) => {
                  const isSelected = hospital.id === selectedHospitalId;
                  return (
                    <article
                      key={hospital.id}
                      className={`hospital-card ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectHospital(hospital)}
                    >
                      <div className="hospital-card-top">
                        <div className="hospital-rank-title">
                          <span className="hospital-rank-badge">{idx + 1}</span>
                          <div>
                            <h3>{hospital.name}</h3>
                            <span className="hospital-type-meta">
                              {hospital.facility_type} &bull;{" "}
                              {hospital.distance_km} km {t("hospAway")}
                            </span>
                          </div>
                        </div>

                        {hospital.emergency &&
                          hospital.emergency.toLowerCase() === "yes" && (
                            <span className="vital-chip danger">Emergency</span>
                          )}
                      </div>

                      <p className="hospital-rec-note">
                        {hospital.recommendation_note}
                      </p>

                      {hospital.address && (
                        <p className="hospital-address">
                          <MapPinIcon size={14} />
                          <span>{hospital.address}</span>
                        </p>
                      )}

                      {hospital.specialty_tags?.length > 0 && (
                        <div className="hospital-tags">
                          {hospital.specialty_tags.slice(0, 4).map((tag) => (
                            <span key={tag} className="vital-chip neutral">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className="hospital-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {hospital.phone && (
                          <a
                            href={`tel:${hospital.phone}`}
                            className="hospital-action-link"
                          >
                            <PhoneIcon size={13} />
                            <span>{hospital.phone}</span>
                          </a>
                        )}

                        <button
                          type="button"
                          className="hospital-action-link primary"
                          onClick={() => handleSelectHospital(hospital)}
                        >
                          <CompassIcon size={13} />
                          <span>{t("hospStartNav")}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="hospital-map-panel">
                <InAppRoutePanel
                  center={result.query_center}
                  hospitals={visibleHospitals}
                  selectedHospital={selectedHospital}
                  onSelectHospitalById={(id) => {
                    const found = visibleHospitals.find((h) => h.id === id);
                    if (found) handleSelectHospital(found);
                  }}
                  routeInfo={routeInfo}
                  loadingRoute={loadingRoute}
                  onRecalculateFromLiveGps={loadRouteForHospital}
                />
                <div className="hospital-map-caption">
                  <InfoCircleIcon size={15} />
                  <span>{result.guidance_note}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Hospitals;

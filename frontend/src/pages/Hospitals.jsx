import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useUserLocation } from "../context/useLocationContext";
import HospitalMap from "../components/HospitalMap";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  CompassIcon,
  ExternalLinkIcon,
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
  const { userLocation } = useUserLocation();

  const [locationQuery, setLocationQuery] = useState(
    () => userLocation?.label || ""
  );
  const [radiusKm, setRadiusKm] = useState("10");
  const [specialty, setSpecialty] = useState(initialSpecialty);

  const [result, setResult] = useState(null);
  const [selectedHospitalId, setSelectedHospitalId] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const loadRouteForHospital = useCallback(async (center, hospital) => {
    if (!center || !hospital) return;
    setLoadingRoute(true);
    try {
      const res = await api.get("/hospitals/route", {
        params: {
          from_lat: center.lat,
          from_lon: center.lon,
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

  const selectedHospital =
    result?.hospitals?.find((h) => h.id === selectedHospitalId) || null;

  return (
    <div className="hospitals-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">OPENSTREETMAP HEALTHCARE DIRECTORY</span>
          <h1>Hospital Recommendations &amp; Map</h1>
          <p>
            Search real nearby hospitals and clinics powered by live
            OpenStreetMap data with interactive route mapping and directions.
          </p>
        </div>

        <div className="predict-header-icon">
          <HospitalBuildingIcon size={28} />
        </div>
      </section>

      {/* Search & Filters */}
      <form className="hospital-search-bar" onSubmit={handleSearch}>
        <div className="hospital-input-group">
          <SearchIcon size={17} />
          <input
            type="text"
            placeholder="Enter city, neighborhood, or postal code (e.g. Mumbai, Boston, London)"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            aria-label="City or address"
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
          <option value="5">Within 5 km</option>
          <option value="10">Within 10 km</option>
          <option value="15">Within 15 km</option>
          <option value="25">Within 25 km</option>
        </select>

        <button type="submit" className="primary-btn" disabled={loading || locating}>
          <MapPinIcon size={16} />
          <span>{loading ? "Searching..." : "Find Hospitals"}</span>
        </button>

        <button
          type="button"
          className="secondary-btn"
          onClick={handleUseCurrentLocation}
          disabled={loading || locating}
        >
          <CompassIcon size={16} />
          <span>{locating ? "Locating..." : "Use My Location"}</span>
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
          <h2>Searching Nearby Hospitals...</h2>
          <p>Querying genuine OpenStreetMap facility records in your area.</p>
        </div>
      ) : !result ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <HospitalBuildingIcon size={30} />
          </div>
          <h2>Locate Real Nearby Hospitals</h2>
          <p>
            Enter any city or click <strong>Use My Location</strong> above to
            view genuine nearby hospitals and clinics plotted on an interactive
            OpenStreetMap view.
          </p>
        </div>
      ) : (
        <div className="hospital-results-section fade-in">
          <div className="hospital-meta-bar">
            <div>
              <strong>{result.total_found} facilities found</strong> near{" "}
              <span>{result.query_center.display_name}</span>
              {result.specialty_focus && (
                <span className="vital-chip info">
                  Focus: {result.specialty_focus}
                </span>
              )}
            </div>
            <small>{result.attribution}</small>
          </div>

          {result.hospitals.length === 0 ? (
            <div className="empty-inline">
              <h3>No tagged hospitals found within {result.radius_km} km</h3>
              <p>
                Try increasing your search radius to 15 km or 25 km, or search a
                broader city name.
              </p>
            </div>
          ) : (
            <div className="hospital-split-layout">
              {/* List */}
              <div className="hospital-cards-list">
                {result.hospitals.map((hospital, idx) => {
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
                              {hospital.distance_km} km away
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

                        {hospital.website && (
                          <a
                            href={
                              hospital.website.startsWith("http")
                                ? hospital.website
                                : `https://${hospital.website}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hospital-action-link"
                          >
                            <ExternalLinkIcon size={13} />
                            <span>Website</span>
                          </a>
                        )}

                        <a
                          href={hospital.directions_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hospital-action-link primary"
                        >
                          <CompassIcon size={13} />
                          <span>Directions</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Interactive Map */}
              <div className="hospital-map-panel">
                <HospitalMap
                  center={result.query_center}
                  hospitals={result.hospitals}
                  selectedHospitalId={selectedHospitalId}
                  onSelectHospital={(id) => {
                    const found = result.hospitals.find((h) => h.id === id);
                    if (found) handleSelectHospital(found);
                  }}
                  routeCoords={routeInfo?.coordinates || []}
                />
                {selectedHospital && (
                  <div className="route-summary-strip">
                    <div>
                      <strong>Route to {selectedHospital.name}</strong>
                      <span>
                        {loadingRoute
                          ? "Calculating route..."
                          : routeInfo
                          ? `${routeInfo.distance_km} km${
                              routeInfo.duration_minutes
                                ? ` • ~${Math.round(
                                    routeInfo.duration_minutes
                                  )} min drive`
                                : ""
                            }`
                          : `${selectedHospital.distance_km} km straight line`}
                      </span>
                    </div>
                    <a
                      href={
                        routeInfo?.external_directions_url ||
                        selectedHospital.directions_url
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hospital-action-link primary"
                    >
                      <CompassIcon size={13} />
                      <span>Open Route on Map</span>
                    </a>
                  </div>
                )}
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

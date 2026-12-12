import { useCallback, useEffect, useMemo, useState } from "react";
import api, { extractApiError } from "../services/api";
import { useAuth } from "./useAuth";
import { LocationContext } from "./useLocationContext";

const STORAGE_KEY = "medipredict_user_location";

export function LocationProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [userLocation, setUserLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [promptOpen, setPromptOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      setPromptOpen(false);
    }
  }, [isAuthenticated]);

  const saveLocation = useCallback((locObj) => {
    setUserLocation(locObj);
    setLocationError("");
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(locObj));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const clearLocation = useCallback(() => {
    setUserLocation(null);
    setLocationError("");
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const openLocationPrompt = useCallback(() => {
    setLocationError("");
    setPromptOpen(true);
  }, []);

  const closeLocationPrompt = useCallback(() => {
    setLocationError("");
    setPromptOpen(false);
  }, []);

  const detectCurrentLocation = useCallback(() => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        const msg =
          "Geolocation is not supported by your browser. Please enter your city or area.";
        setLocationError(msg);
        resolve(null);
        return;
      }

      setLocating(true);
      setLocationError("");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lon = Number(pos.coords.longitude.toFixed(6));
          const loc = {
            lat,
            lon,
            label: `Current GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
            source: "gps",
          };
          saveLocation(loc);
          setLocating(false);
          resolve(loc);
        },
        () => {
          const msg =
            "Location permission was denied or unavailable. Please enter your city/area manually.";
          setLocationError(msg);
          setLocating(false);
          resolve(null);
        },
        { timeout: 10000 }
      );
    });
  }, [saveLocation]);

  const setManualLocation = useCallback(
    async (cityText) => {
      const cleaned = String(cityText || "").trim();
      if (cleaned.length < 2) {
        setLocationError("Please enter a valid city, area, or postal code.");
        return null;
      }

      setLocating(true);
      setLocationError("");
      try {
        const res = await api.get("/hospitals/geocode", {
          params: { location: cleaned },
        });
        const loc = {
          lat: res.data.lat,
          lon: res.data.lon,
          label: res.data.display_name || cleaned,
          source: "manual",
        };
        saveLocation(loc);
        return loc;
      } catch (err) {
        setLocationError(
          extractApiError(
            err,
            "Could not find that location. Please try a clearer city name."
          )
        );
        return null;
      } finally {
        setLocating(false);
      }
    },
    [saveLocation]
  );

  const value = useMemo(
    () => ({
      userLocation,
      promptOpen,
      locating,
      locationError,
      openLocationPrompt,
      closeLocationPrompt,
      detectCurrentLocation,
      setManualLocation,
      clearLocation,
    }),
    [
      userLocation,
      promptOpen,
      locating,
      locationError,
      openLocationPrompt,
      closeLocationPrompt,
      detectCurrentLocation,
      setManualLocation,
      clearLocation,
    ]
  );

  return (
    <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
  );
}

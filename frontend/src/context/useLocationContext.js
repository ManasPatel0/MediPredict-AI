import { createContext, useContext } from "react";

export const LocationContext = createContext(null);

export function useUserLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useUserLocation must be used inside a LocationProvider");
  }
  return ctx;
}

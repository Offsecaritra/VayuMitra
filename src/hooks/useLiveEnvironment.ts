"use client";

import { useState, useEffect, useCallback } from "react";
import { LiveEnvironment } from "@/lib/schemas";
import {
  fetchEnvironmentByCoords,
  fetchEnvironmentByCityName,
  PlaceSuggestion,
} from "@/services/environmentService";

export function useLiveEnvironment() {
  const [data, setData] = useState<LiveEnvironment | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCoords, setActiveCoords] = useState<{
    lat: number;
    lon: number;
    override?: { city: string; locality: string };
  } | null>(null);

  const loadFromGps = useCallback(() => {
    setLoading(true);
    setError(null);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLoading(false);
      setError("GPS not supported in this browser. Search any city above.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        try {
          const env = await fetchEnvironmentByCoords(lat, lon);
          setActiveCoords({ lat, lon });
          setData(env);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to load live air data."
          );
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError(
          "Location permission denied. Search any city or area above to check live air."
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    loadFromGps();
  }, [loadFromGps]);

  const refresh = useCallback(async () => {
    if (!activeCoords) {
      loadFromGps();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const env = await fetchEnvironmentByCoords(
        activeCoords.lat,
        activeCoords.lon,
        activeCoords.override
      );
      setData(env);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh air data."
      );
    } finally {
      setLoading(false);
    }
  }, [activeCoords, loadFromGps]);

  const selectPlace = useCallback(async (place: PlaceSuggestion) => {
    setLoading(true);
    setError(null);
    const override = {
      city: place.admin1 || place.country || place.name,
      locality: place.name,
    };
    try {
      const env = await fetchEnvironmentByCoords(
        place.latitude,
        place.longitude,
        override
      );
      setActiveCoords({
        lat: place.latitude,
        lon: place.longitude,
        override,
      });
      setData(env);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load selected place."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const selectCity = useCallback(async (cityName: string) => {
    setLoading(true);
    setError(null);
    try {
      const env = await fetchEnvironmentByCityName(cityName);
      setActiveCoords({
        lat: env.location.latitude,
        lon: env.location.longitude,
        override: {
          city: env.location.city,
          locality: env.location.locality,
        },
      });
      setData(env);
    } catch (err) {
      setError(err instanceof Error ? err.message : "City not found.");
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    data,
    loading,
    error,
    refresh,
    selectCity,
    selectPlace,
    useMyGps: loadFromGps,
  };
}
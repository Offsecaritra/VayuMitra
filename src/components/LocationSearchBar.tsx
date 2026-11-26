"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  searchLocationSuggestions,
  PlaceSuggestion,
} from "@/services/environmentService";
import {
  Search,
  MapPin,
  LocateFixed,
  RefreshCw,
  Loader2,
  X,
} from "lucide-react";

interface LocationSearchBarProps {
  onSelectPlace: (place: PlaceSuggestion) => void;
  onSelectCityName: (city: string) => void;
  onUseGps: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

const QUICK_CITIES = ["Delhi", "Kolkata", "Mumbai", "Bengaluru"];

export function LocationSearchBar({
  onSelectPlace,
  onSelectCityName,
  onUseGps,
  onRefresh,
  isRefreshing,
}: LocationSearchBarProps) {
  const [query, setQuery] = useState<string>("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const skipNextSearchRef = useRef<boolean>(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced live autocomplete lookup
  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchLocationSuggestions(trimmed);
        if (!cancelled) {
          setSuggestions(results);
          setShowDropdown(true);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleChooseSuggestion = (place: PlaceSuggestion) => {
    const displayLabel = [place.name, place.admin1, place.country]
      .filter(Boolean)
      .join(", ");

    skipNextSearchRef.current = true;
    setQuery(displayLabel);
    setSuggestions([]);
    setShowDropdown(false);
    onSelectPlace(place);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!query.trim()) return;
    skipNextSearchRef.current = true;
    setShowDropdown(false);
    if (suggestions.length > 0) {
      handleChooseSuggestion(suggestions[0]);
    } else {
      setSuggestions([]);
      onSelectCityName(query.trim());
    }
  };

  return (
    <div
      ref={wrapperRef}
      className="relative z-20 rounded-3xl border border-white/10 bg-zinc-900/80 p-4 sm:p-5 shadow-lg backdrop-blur-xl"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search Input with Autocomplete Dropdown */}
        <form onSubmit={handleFormSubmit} className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onFocus={() => {
              if (suggestions.length > 0) setShowDropdown(true);
            }}
            onChange={(e) => {
              skipNextSearchRef.current = false;
              setQuery(e.target.value);
            }}
            placeholder="Search any city, town, or area (e.g., Barasat, Salt Lake, Andheri)..."
            className="w-full rounded-2xl border border-white/15 bg-zinc-950/90 py-3 pl-11 pr-20 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
          />

          {/* Right Clear / Loader Icon */}
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
            {isSearching && (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            )}
            {query.length > 0 && !isSearching && (
              <button
                type="button"
                onClick={() => {
                  skipNextSearchRef.current = true;
                  setQuery("");
                  setSuggestions([]);
                  setShowDropdown(false);
                }}
                aria-label="Clear search"
                className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Live Suggestions Dropdown */}
          {showDropdown && (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 shadow-2xl">
              {suggestions.length > 0 ? (
                <ul className="divide-y divide-white/5 py-1">
                  {suggestions.map((place) => (
                    <li key={place.id}>
                      <button
                        type="button"
                        onClick={() => handleChooseSuggestion(place)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-emerald-500/15"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                          <div className="truncate">
                            <span className="text-sm font-semibold text-white">
                              {place.name}
                            </span>
                            <span className="ml-1.5 text-xs text-zinc-400">
                              {[place.admin1, place.country]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-zinc-400">
                          Check AQI
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                !isSearching && (
                  <div className="px-4 py-3 text-xs text-zinc-400">
                    No matching places found for &ldquo;{query}&rdquo;.
                  </div>
                )
              )}
            </div>
          )}
        </form>

        {/* GPS & Refresh Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              skipNextSearchRef.current = true;
              setQuery("");
              setSuggestions([]);
              setShowDropdown(false);
              onUseGps();
            }}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <LocateFixed className="h-4 w-4" />
            <span>My GPS</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Quick City Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium text-zinc-500">
          Quick check:
        </span>
        {QUICK_CITIES.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => {
              skipNextSearchRef.current = true;
              setQuery(city);
              setSuggestions([]);
              setShowDropdown(false);
              onSelectCityName(city);
            }}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/40 hover:bg-emerald-500/10 hover:text-white"
          >
            {city}
          </button>
        ))}
      </div>
    </div>
  );
}
"use client";

import React from "react";
import { LiveEnvironment } from "@/lib/schemas";
import {
  MapPin,
  Wind,
  Droplets,
  ShieldCheck,
  AlertTriangle,
  Flame,
} from "lucide-react";

interface LiveAirCardProps {
  environment: LiveEnvironment;
}

function getAqiTheme(aqi: number) {
  if (aqi <= 50) {
    return {
      label: "Clean & Fresh",
      advice: "Great day to open windows and walk outside",
      color: "#34d399",
      badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      cardGlow: "from-emerald-500/10 via-zinc-900/90 to-zinc-950",
      Icon: ShieldCheck,
    };
  }
  if (aqi <= 100) {
    return {
      label: "Moderate Air",
      advice: "Safe for most people; sensitive groups take it easy",
      color: "#fbbf24",
      badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      cardGlow: "from-amber-500/10 via-zinc-900/90 to-zinc-950",
      Icon: ShieldCheck,
    };
  }
  if (aqi <= 150) {
    return {
      label: "Hazy & Dusty",
      advice: "Limit heavy exertion",
      color: "#fb923c",
      badgeBg: "bg-orange-500/15 text-orange-300 border-orange-500/30",
      cardGlow: "from-orange-500/10 via-zinc-900/90 to-zinc-950",
      Icon: AlertTriangle,
    };
  }
  return {
    label: "Heavy Smog",
    advice: "Keep windows closed & wear an N95 mask outdoors",
    color: "#f87171",
    badgeBg: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    cardGlow: "from-rose-500/12 via-zinc-900/90 to-zinc-950",
    Icon: Flame,
  };
}

export function LiveAirCard({ environment }: LiveAirCardProps) {
  const { location, airQuality, weather } = environment;
  const theme = getAqiTheme(airQuality.usAqi);
  const StatusIcon = theme.Icon;

  const displayLocation =
    location.locality.toLowerCase() === location.city.toLowerCase()
      ? location.locality
      : `${location.locality}, ${location.city}`;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clampedAqi = Math.min(300, Math.max(0, airQuality.usAqi));
  const strokeDashoffset =
    circumference - (clampedAqi / 300) * circumference;

  const headlineAdvice =
    airQuality.usAqi > 100
      ? "Cut down heavy outdoor workouts and keep windows mostly closed."
      : "Air is comfortable for everyday walks and light indoor ventilation.";

  return (
    <section
      className={`rounded-3xl border border-white/10 bg-gradient-to-br ${theme.cardGlow} p-6 sm:p-7 shadow-2xl backdrop-blur-xl`}
    >
      {/* Top Location Header */}
      <div className="flex items-center gap-3.5 border-b border-white/10 pb-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-zinc-200">
          <MapPin className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {displayLocation}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Real-time local air & weather stream
          </p>
        </div>
      </div>

      {/* Center AQI Ring + Plain-English Guidance */}
      <div className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="flex items-center gap-5 lg:col-span-5">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke={theme.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                fill="transparent"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="text-3xl font-extrabold tracking-tight"
                style={{ color: theme.color }}
              >
                {airQuality.usAqi}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                US AQI
              </span>
            </div>
          </div>

          <div>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${theme.badgeBg}`}
            >
              {theme.label}
            </span>
            <p className="mt-2 text-sm font-medium text-white">
              {theme.advice}
            </p>
            <p className="mt-1 text-[11px] text-zinc-400">
              0–50 Clean • 100+ Hazy • 200+ Severe
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-5 lg:col-span-7">
          <div className="flex items-start gap-3">
            <StatusIcon
              className="mt-0.5 h-5 w-5 shrink-0"
              style={{ color: theme.color }}
            />
            <div>
              <p className="text-sm font-semibold leading-relaxed text-white sm:text-base">
                {headlineAdvice}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {airQuality.usAqi > 100 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
                    Wear mask in traffic
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
                  <Wind className="h-3.5 w-3.5 text-sky-400" />
                  Wind {weather.windSpeedKmh} km/h
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
                  <Droplets className="h-3.5 w-3.5 text-cyan-400" />
                  {weather.temperatureC}°C • {weather.humidityPercent}% RH
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 Clean Pollutant Cards */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Fine Smog (PM2.5)</span>
            <span className="text-[11px] text-zinc-500">Lung-deep dust</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {airQuality.pm2_5}{" "}
            <span className="text-xs font-normal text-zinc-400">µg/m³</span>
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Coarse Dust (PM10)</span>
            <span className="text-[11px] text-zinc-500">Road & haze dust</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {airQuality.pm10}{" "}
            <span className="text-xs font-normal text-zinc-400">µg/m³</span>
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Traffic Gas (NO₂)</span>
            <span className="text-[11px] text-zinc-500">Vehicle & fuel smoke</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {airQuality.no2}{" "}
            <span className="text-xs font-normal text-zinc-400">µg/m³</span>
          </p>
        </div>
      </div>
    </section>
  );
}
"use client";

import React, { useState, useEffect } from "react";
import { UserLifestyle } from "@/lib/schemas";
import {
  Sparkles,
  Bike,
  Car,
  TrainFront,
  Footprints,
  Home,
  Flame,
  Zap,
  Trees,
  Loader2,
} from "lucide-react";

interface LifestyleFormProps {
  onSubmit: (lifestyle: UserLifestyle) => void;
  isGenerating: boolean;
  disabled: boolean;
}

type CommuteMode = UserLifestyle["commuteMode"];
type CookingFuel = UserLifestyle["cookingFuel"];
type VulnerableGroup = UserLifestyle["vulnerableMembers"][number];

const COMMUTE_OPTIONS: {
  id: CommuteMode;
  label: string;
  sub: string;
  icon: React.ElementType;
}[] = [
  { id: "two_wheeler", label: "Bike / Scooter", sub: "Open air", icon: Bike },
  { id: "car_petrol_diesel", label: "Car", sub: "Cabin travel", icon: Car },
  { id: "public_transit", label: "Metro / Bus", sub: "Shared ride", icon: TrainFront },
  { id: "walk_cycle", label: "Walk / Cycle", sub: "Zero fuel", icon: Footprints },
  { id: "wfh", label: "Stay Home", sub: "No travel", icon: Home },
];

const COOKING_OPTIONS: {
  id: CookingFuel;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "lpg_piped", label: "Gas Stove (LPG/PNG)", icon: Flame },
  { id: "induction_electric", label: "Electric / Induction", icon: Zap },
  { id: "solid_biomass", label: "Wood / Coal / Chulha", icon: Trees },
];

const FAMILY_OPTIONS: { id: VulnerableGroup; label: string }[] = [
  { id: "none", label: "Just Healthy Adults" },
  { id: "children", label: "Kids at Home" },
  { id: "elderly", label: "Senior Citizens (60+)" },
  { id: "asthma_respiratory", label: "Breathing / Asthma Sensitivity" },
];

const PROGRESS_STAGES = [
  { upToSec: 2, label: "Reading live air & wind speed...", est: "~4 sec left" },
  { upToSec: 5, label: "Checking your commute & home exposure...", est: "~2 sec left" },
  { upToSec: 15, label: "Building your easy daily checklist...", est: "Almost ready..." },
  { upToSec: 45, label: "High server traffic — switching to fast backup servers...", est: "Taking slightly longer..." },
  { upToSec: 120, label: "Still connecting to servers...", est: "Please wait..." },
];

export function LifestyleForm({
  onSubmit,
  isGenerating,
  disabled,
}: LifestyleFormProps) {
  const [commuteMode, setCommuteMode] = useState<CommuteMode>("two_wheeler");
  const [dailyCommuteKm, setDailyCommuteKm] = useState<number>(15);
  const [cookingFuel, setCookingFuel] = useState<CookingFuel>("lpg_piped");
  const [hasAirPurifier, setHasAirPurifier] = useState<boolean>(false);
  const [vulnerableMembers, setVulnerableMembers] = useState<VulnerableGroup[]>([
    "none",
  ]);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  useEffect(() => {
    if (!isGenerating) {
      setElapsedMs(0);
      return;
    }

    setElapsedMs(200); // Immediate visual start on click
    const startTime = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - startTime);
    }, 200);

    return () => clearInterval(timer);
  }, [isGenerating]);

  const toggleFamilyGroup = (id: VulnerableGroup) => {
    if (id === "none") {
      setVulnerableMembers(["none"]);
      return;
    }
    setVulnerableMembers((prev) => {
      const filtered = prev.filter((item) => item !== "none");
      if (filtered.includes(id)) {
        const next = filtered.filter((item) => item !== id);
        return next.length === 0 ? ["none"] : next;
      }
      return [...filtered, id];
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit({
      commuteMode,
      dailyCommuteKm: commuteMode === "wfh" ? 0 : dailyCommuteKm,
      cookingFuel,
      hasAirPurifier,
      vulnerableMembers,
    });
  };

  const elapsedSec = elapsedMs / 1000;
  const progressPercent = isGenerating
    ? Math.max(8, Math.min(96, Math.round(96 * (1 - Math.exp(-elapsedSec / 3.8)))))
    : 0;

  const currentStage =
    PROGRESS_STAGES.find((s) => elapsedSec <= s.upToSec) ||
    PROGRESS_STAGES[PROGRESS_STAGES.length - 1];

  const formatElapsed = (secFloat: number) => {
    const whole = Math.floor(secFloat);
    if (whole < 60) return `${whole}s`;
    const mins = Math.floor(whole / 60);
    const rem = whole % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-8 shadow-xl backdrop-blur-md"
    >
      <div>
        <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
          Quick 10-Second Setup
        </span>
        <h2 className="mt-2 text-xl font-bold text-white">
          Tell us about your day
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Tap what matches your routine—we’ll show easy ways to breathe cleaner
          air and cut pollution today.
        </p>
      </div>

      {/* 1. How do you travel? */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-zinc-200">
          1. How do you travel most days?
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {COMMUTE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = commuteMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isGenerating}
                onClick={() => setCommuteMode(opt.id)}
                className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition disabled:opacity-60 ${
                  active
                    ? "border-emerald-400 bg-emerald-500/15 text-white shadow-md shadow-emerald-500/10"
                    : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-emerald-400" : "text-zinc-500"
                  }`}
                />
                <span className="mt-2 text-xs font-semibold">{opt.label}</span>
                <span className="mt-0.5 text-[10px] text-zinc-500">
                  {opt.sub}
                </span>
              </button>
            );
          })}
        </div>

        {/* Distance Slider */}
        {commuteMode !== "wfh" && (
          <div className="mt-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Total daily travel distance (to & back)
              </span>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                {dailyCommuteKm} km
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={80}
              disabled={isGenerating}
              value={dailyCommuteKm}
              onChange={(e) => setDailyCommuteKm(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-emerald-400"
            />
          </div>
        )}
      </div>

      {/* 2. Kitchen & Air Purifier */}
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-zinc-200">
            2. What do you cook on?
          </label>
          <div className="mt-3 space-y-2">
            {COOKING_OPTIONS.map((fuel) => {
              const Icon = fuel.icon;
              const active = cookingFuel === fuel.id;
              return (
                <button
                  key={fuel.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setCookingFuel(fuel.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs font-medium transition disabled:opacity-60 ${
                    active
                      ? "border-emerald-400 bg-emerald-500/15 text-white"
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-emerald-400" : "text-zinc-500"
                    }`}
                  />
                  {fuel.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-200">
            3. Do you have an indoor air purifier?
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => setHasAirPurifier(true)}
              className={`rounded-2xl border p-4 text-left transition disabled:opacity-60 ${
                hasAirPurifier
                  ? "border-emerald-400 bg-emerald-500/15 text-white"
                  : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <span className="block text-sm font-semibold">Yes, I do</span>
              <span className="mt-1 block text-[11px] text-zinc-400">
                Optimize fan & room timing
              </span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => setHasAirPurifier(false)}
              className={`rounded-2xl border p-4 text-left transition disabled:opacity-60 ${
                !hasAirPurifier
                  ? "border-emerald-400 bg-emerald-500/15 text-white"
                  : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <span className="block text-sm font-semibold">No purifier</span>
              <span className="mt-1 block text-[11px] text-zinc-400">
                Give zero-cost home hacks
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Who is at home? */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-zinc-200">
          4. Anyone extra sensitive to smog at home?
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {FAMILY_OPTIONS.map((member) => {
            const active = vulnerableMembers.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                disabled={isGenerating}
                onClick={() => toggleFamilyGroup(member.id)}
                className={`rounded-full border px-4 py-2 text-xs font-medium transition disabled:opacity-60 ${
                  active
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                    : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {member.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Button OR Live Progress Bar */}
      <div className="mt-7">
        {!isGenerating ? (
          <button
            type="submit"
            disabled={disabled}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-4 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            Show My Easy Clean-Air Plan
          </button>
        ) : (
          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-950/90 p-5 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-semibold text-white">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                {currentStage.label}
              </span>
              <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                {progressPercent}% • {currentStage.est}
              </span>
            </div>

            {/* Smooth Animated Progress Bar */}
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-300 transition-all duration-200 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Elapsed: {formatElapsed(elapsedSec)}</span>
              <span>Powered by VayuMitra</span>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
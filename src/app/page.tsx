"use client";

import React, { useState, useRef } from "react";
import { useLiveEnvironment } from "@/hooks/useLiveEnvironment";
import { LocationSearchBar } from "@/components/LocationSearchBar";
import { LiveAirCard } from "@/components/LiveAirCard";
import { LifestyleForm } from "@/components/LifestyleForm";
import { ActionPlanView } from "@/components/ActionPlanView";
import {
  AdvisorResponse,
  UserLifestyle,
} from "@/lib/schemas";
import {
  Wind,
  AlertCircle,
  Loader2,
  Sparkles,
  Check,
  ServerCrash,
  X,
} from "lucide-react";

const PLAN_TIMEOUT_MS = 120_000; // 2 minutes

export default function HomePage() {
  const {
    data: environment,
    loading: envLoading,
    error: envError,
    refresh: refreshEnv,
    selectCity,
    selectPlace,
    useMyGps,
  } = useLiveEnvironment();

  const [actionPlan, setActionPlan] = useState<AdvisorResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [showBusyModal, setShowBusyModal] = useState<boolean>(false);

  const planRequestIdRef = useRef<number>(0);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const handleGeneratePlan = async (lifestyle: UserLifestyle) => {
    if (!environment) return;

    const currentRequestId = ++planRequestIdRef.current;
    setIsGenerating(true);
    setAdvisorError(null);
    setShowBusyModal(false);

    const controller = new AbortController();
    let timedOut = false;

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, PLAN_TIMEOUT_MS);

    try {
      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          environment,
          lifestyle,
        }),
      });

      const rawData = await response.json();

      if (planRequestIdRef.current !== currentRequestId) return;

      if (!response.ok) {
        const msg = String(rawData.error || "");
        if (
          response.status === 503 ||
          response.status === 429 ||
          msg === "SERVER_BUSY"
        ) {
          setShowBusyModal(true);
          return;
        }
        setAdvisorError(msg || "Plan load nahi ho paaya. Dubara try karein.");
        return;
      }

      setActionPlan(rawData as AdvisorResponse);

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      if (planRequestIdRef.current !== currentRequestId) return;

      if (timedOut || (err instanceof Error && err.name === "AbortError")) {
        setShowBusyModal(true);
        return;
      }

      setAdvisorError(
        err instanceof Error
          ? err.message
          : "Network error — please check server terminal."
      );
    } finally {
      clearTimeout(timeoutId);
      if (planRequestIdRef.current === currentRequestId) {
        setIsGenerating(false);
      }
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-zinc-950">
      {/* Subtle Ambient Top Glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem] bg-gradient-to-b from-emerald-500/12 via-teal-500/5 to-transparent blur-3xl" />

      {/* Server Busy Popup Modal */}
      {showBusyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-3xl border border-amber-500/30 bg-zinc-900 p-6 sm:p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowBusyModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <ServerCrash className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-white">
              Saare Servers Abhi Busy Hain
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Abhi heavy traffic ki wajah se server respond nahi kar pa raha
              hai. Please thodi der baad dubara try karein.
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBusyModal(false)}
                className="rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-md transition hover:brightness-110"
              >
                Theek Hai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950 shadow-lg shadow-emerald-500/25">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                VayuMitra
              </h1>
              <p className="text-[11px] text-zinc-400">
                Real-Time Urban Clean-Air Guide
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Live Clean-Air Advisor</span>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Balanced 2-Column Hero + 3-Step Journey Pill */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Breathe safer, cut smog—starting today.
            </h2>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
              Check live air outside your window and get a simple 2-minute plan
              tailored to your daily routine.
            </p>
          </div>

          {/* 3-Step Visual Progress Tracker */}
          <div className="flex items-center gap-2 self-start rounded-2xl border border-white/10 bg-zinc-900/80 px-3.5 py-2 text-xs backdrop-blur-md lg:self-auto">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
              {environment ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              )}
              1. Live Air
            </span>
            <span className="text-zinc-600">→</span>
            <span
              className={`font-semibold ${
                environment ? "text-white" : "text-zinc-500"
              }`}
            >
              2. Routine
            </span>
            <span className="text-zinc-600">→</span>
            <span
              className={`font-semibold ${
                actionPlan ? "text-emerald-400" : "text-zinc-500"
              }`}
            >
              3. Smart Plan
            </span>
          </div>
        </div>

        {/* Standalone Search Bar with Live Autocomplete Suggestions */}
        <LocationSearchBar
          onSelectPlace={selectPlace}
          onSelectCityName={selectCity}
          onUseGps={useMyGps}
          onRefresh={refreshEnv}
          isRefreshing={envLoading}
        />

        {/* Loading State */}
        {envLoading && !environment && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-zinc-900/60 px-6 py-16 text-center">
            <Loader2 className="h-9 w-9 animate-spin text-emerald-400" />
            <h3 className="mt-4 text-base font-semibold text-white">
              Checking live air around you...
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-400">
              Allow location access when prompted, or type any city or area in
              the search box above.
            </p>
          </div>
        )}

        {/* Location Error Banner */}
        {envError && !environment && (
          <div className="flex items-start gap-3 rounded-3xl border border-rose-500/30 bg-rose-950/20 p-5 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-100">
                Location not detected automatically
              </p>
              <p className="mt-1 text-rose-200/80">{envError}</p>
            </div>
          </div>
        )}

        {/* Main Interactive Workflow */}
        {environment && (
          <>
            <LiveAirCard environment={environment} />

            <LifestyleForm
              onSubmit={handleGeneratePlan}
              isGenerating={isGenerating}
              disabled={!environment}
            />

            {advisorError && (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-950/20 p-4 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{advisorError}</span>
              </div>
            )}

            <div ref={resultsRef}>
              {actionPlan && <ActionPlanView plan={actionPlan} />}
            </div>
          </>
        )}
      </main>

      {/* Clean Glass Footer */}
      <footer className="mt-14 border-t border-white/10 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-zinc-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <span className="font-semibold text-zinc-200">VayuMitra</span>
              <span className="mx-2 text-zinc-600">•</span>
              <span>Live Air & Weather Telemetry via Open-Meteo</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span>
              Built by{" "}
              <strong className="font-semibold text-zinc-200">
                Aritra Mondal
              </strong>
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rounded-full border border-white/10 bg-zinc-900 px-3 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              Back to Top ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
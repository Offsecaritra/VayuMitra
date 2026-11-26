"use client";

import React, { useState } from "react";
import { AdvisorResponse } from "@/lib/schemas";
import {
  Wind,
  CheckCircle2,
  Circle,
  Home,
  Leaf,
  Sparkles,
  Clock,
  ArrowRight,
  DoorOpen,
  DoorClosed,
} from "lucide-react";

interface ActionPlanViewProps {
  plan: AdvisorResponse;
}

function getWindowStyle(
  status: AdvisorResponse["ventilationWindow"]["status"]
) {
  switch (status) {
    case "OPEN_NOW":
      return {
        title: "Yes, Open Your Windows",
        pill: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
        card: "border-emerald-500/30 bg-emerald-950/20",
        icon: DoorOpen,
        iconColor: "text-emerald-400",
      };
    case "LIMITED_WINDOW":
      return {
        title: "Open Windows Briefly",
        pill: "bg-amber-500/20 text-amber-300 border-amber-500/40",
        card: "border-amber-500/30 bg-amber-950/20",
        icon: Wind,
        iconColor: "text-amber-400",
      };
    case "KEEP_CLOSED":
      return {
        title: "Keep Windows Closed",
        pill: "bg-rose-500/20 text-rose-300 border-rose-500/40",
        card: "border-rose-500/30 bg-rose-950/20",
        icon: DoorClosed,
        iconColor: "text-rose-400",
      };
  }
}

export function ActionPlanView({ plan }: ActionPlanViewProps) {
  const [checkedItems, setCheckedItems] = useState<number[]>([]);

  const toggleItem = (idx: number) => {
    setCheckedItems((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const windowInfo = getWindowStyle(plan.ventilationWindow.status);
  const WindowIcon = windowInfo.icon;

  return (
    <div className="space-y-6">
      {/* 1. Simple Summary + Window Advice */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Your Personalized Summary
            </span>
            <p className="mt-1.5 text-base font-medium leading-relaxed text-white">
              {plan.severitySummary}
            </p>
          </div>
        </div>

        {/* Should You Open Windows? */}
        <div className={`mt-6 rounded-2xl border p-5 ${windowInfo.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <WindowIcon className={`h-5 w-5 ${windowInfo.iconColor}`} />
              <h3 className="text-base font-bold text-white">
                {windowInfo.title}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${windowInfo.pill}`}
            >
              <Clock className="h-3.5 w-3.5" />
              {plan.ventilationWindow.bestTimeWindow}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
            {plan.ventilationWindow.reasoning}
          </p>
        </div>
      </section>

      {/* 2. Today's Easy Action Checklist */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold text-white">
              What You Can Do Today
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Tap any step to mark it done and track your clean-air progress.
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
            {checkedItems.length} of {plan.dailyRoutines.length} Done
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {plan.dailyRoutines.map((item, idx) => {
            const done = checkedItems.includes(idx);
            return (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => toggleItem(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleItem(idx);
                  }
                }}
                className={`cursor-pointer rounded-2xl border p-4 sm:p-5 transition ${
                  done
                    ? "border-emerald-500/40 bg-emerald-950/20"
                    : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-6 w-6 shrink-0 text-zinc-600" />
                  )}

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4
                        className={`text-base font-semibold ${
                          done ? "text-emerald-300 line-through" : "text-white"
                        }`}
                      >
                        {item.title}
                      </h4>
                      <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                        {item.difficulty}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      {item.action}
                    </p>

                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                      ✨ {item.directImpact}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Simple Home Air Hacks */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
            <Home className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-xl font-bold text-white">
              Quick Indoor Air Hacks
            </h3>
            <p className="text-xs text-zinc-400">
              Simple ways to keep your home air fresh right now
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {plan.indoorAirHacks.map((hack, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5"
            >
              <div>
                <span className="inline-block rounded-full bg-sky-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
                  {hack.estimatedReduction}
                </span>
                <h4 className="mt-3 text-base font-bold text-white">
                  {hack.hackTitle}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                  {hack.howToExecute}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Easy Habit Swaps */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-xl font-bold text-white">
              Smart Daily Swaps
            </h3>
            <p className="text-xs text-zinc-400">
              Small switches that make a big difference every week
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {plan.sustainableAlternatives.map((swap, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Instead of
                  </span>
                  <p className="mt-0.5 text-sm text-zinc-400">
                    {swap.currentHabit}
                  </p>
                </div>

                <ArrowRight className="hidden h-5 w-5 shrink-0 text-emerald-400 sm:block" />

                <div className="flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Try This
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {swap.ecoAlternative}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 border-t border-zinc-800/80 pt-3 text-xs font-semibold text-emerald-300">
                Weekly Benefit: {swap.weeklyImpactMetric}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
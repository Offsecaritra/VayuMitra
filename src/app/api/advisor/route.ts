import { NextRequest, NextResponse } from "next/server";
import { LiveEnvironment, UserLifestyle } from "@/lib/schemas";
import { generateAirActionPlan } from "@/services/geminiService";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEnv = body?.environment || {};
    const rawLife = body?.lifestyle || {};

    const normalizedEnvironment: LiveEnvironment = {
      location: {
        latitude: Number(rawEnv?.location?.latitude ?? 22.72),
        longitude: Number(rawEnv?.location?.longitude ?? 88.48),
        city: String(rawEnv?.location?.city || "Local City"),
        locality: String(rawEnv?.location?.locality || "Local Area"),
      },
      airQuality: {
        usAqi: Number(rawEnv?.airQuality?.usAqi ?? 50),
        pm2_5: Number(rawEnv?.airQuality?.pm2_5 ?? 15),
        pm10: Number(rawEnv?.airQuality?.pm10 ?? 30),
        no2: Number(rawEnv?.airQuality?.no2 ?? 12),
        o3: Number(rawEnv?.airQuality?.o3 ?? 30),
        co: Number(rawEnv?.airQuality?.co ?? 200),
        timestamp: String(
          rawEnv?.airQuality?.timestamp || new Date().toISOString()
        ),
      },
      weather: {
        temperatureC: Number(rawEnv?.weather?.temperatureC ?? 26),
        humidityPercent: Number(rawEnv?.weather?.humidityPercent ?? 60),
        windSpeedKmh: Number(rawEnv?.weather?.windSpeedKmh ?? 8),
        isDay: Boolean(rawEnv?.weather?.isDay ?? true),
      },
    };

    const allowedCommutes = [
      "two_wheeler",
      "car_petrol_diesel",
      "public_transit",
      "walk_cycle",
      "wfh",
    ] as const;

    const allowedFuels = [
      "lpg_piped",
      "induction_electric",
      "solid_biomass",
    ] as const;

    const commuteMode = allowedCommutes.includes(rawLife?.commuteMode)
      ? rawLife.commuteMode
      : "two_wheeler";

    const cookingFuel = allowedFuels.includes(rawLife?.cookingFuel)
      ? rawLife.cookingFuel
      : "lpg_piped";

    const normalizedLifestyle: UserLifestyle = {
      commuteMode,
      dailyCommuteKm: Number(rawLife?.dailyCommuteKm ?? 10),
      cookingFuel,
      hasAirPurifier: Boolean(rawLife?.hasAirPurifier ?? false),
      vulnerableMembers: Array.isArray(rawLife?.vulnerableMembers)
        ? rawLife.vulnerableMembers
        : ["none"],
    };

    const actionPlan = await generateAirActionPlan(
      normalizedEnvironment,
      normalizedLifestyle
    );

    return NextResponse.json(actionPlan, { status: 200 });
  } catch (error) {
    console.error("Advisor API Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate real-time air action plan.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
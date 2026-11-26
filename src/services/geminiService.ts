import { GoogleGenAI, Type } from "@google/genai";
import {
  AdvisorResponse,
  AdvisorResponseSchema,
  LiveEnvironment,
  UserLifestyle,
} from "@/lib/schemas";

const advisorJsonSchema = {
  type: Type.OBJECT,
  properties: {
    severitySummary: {
      type: Type.STRING,
      description:
        "A short, plain-English 2-sentence summary of what today's live air and weather mean for the user.",
    },
    ventilationWindow: {
      type: Type.OBJECT,
      properties: {
        status: {
          type: Type.STRING,
          enum: ["OPEN_NOW", "LIMITED_WINDOW", "KEEP_CLOSED"],
        },
        bestTimeWindow: {
          type: Type.STRING,
          description:
            "Clear everyday window, e.g. '12:00 PM – 3:00 PM today' or 'Keep closed all day'.",
        },
        reasoning: {
          type: Type.STRING,
          description:
            "Simple explanation referencing wind speed, temperature, and live AQI.",
        },
      },
      required: ["status", "bestTimeWindow", "reasoning"],
    },
    dailyRoutines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          action: { type: Type.STRING },
          directImpact: {
            type: Type.STRING,
            description:
              "Easy-to-read benefit, e.g. 'Cuts smog inhaled by 35% & saves 1.4 kg CO₂ today'.",
          },
          difficulty: {
            type: Type.STRING,
            enum: ["Easy", "Moderate"],
          },
        },
        required: ["title", "action", "directImpact", "difficulty"],
      },
    },
    indoorAirHacks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          hackTitle: { type: Type.STRING },
          targetPollutant: {
            type: Type.STRING,
            description: "Target pollutant, e.g. 'PM2.5 & Settled Dust'",
          },
          howToExecute: { type: Type.STRING },
          estimatedReduction: { type: Type.STRING },
        },
        required: [
          "hackTitle",
          "targetPollutant",
          "howToExecute",
          "estimatedReduction",
        ],
      },
    },
    sustainableAlternatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          currentHabit: { type: Type.STRING },
          ecoAlternative: { type: Type.STRING },
          weeklyImpactMetric: { type: Type.STRING },
        },
        required: ["currentHabit", "ecoAlternative", "weeklyImpactMetric"],
      },
    },
  },
  required: [
    "severitySummary",
    "ventilationWindow",
    "dailyRoutines",
    "indoorAirHacks",
    "sustainableAlternatives",
  ],
};

// 15-minute in-memory response cache to prevent redundant API calls
const CACHE_TTL_MS = 15 * 60 * 1000;
const planCache = new Map<
  string,
  { expiresAt: number; data: AdvisorResponse }
>();

function buildCacheKey(env: LiveEnvironment, lifestyle: UserLifestyle): string {
  const aqiBucket = Math.round(env.airQuality.usAqi / 10) * 10;
  const windBucket = Math.round(env.weather.windSpeedKmh / 3) * 3;
  return JSON.stringify({
    loc: `${env.location.locality.toLowerCase()}-${env.location.city.toLowerCase()}`,
    aqiBucket,
    windBucket,
    commute: lifestyle.commuteMode,
    km: lifestyle.dailyCommuteKm,
    fuel: lifestyle.cookingFuel,
    purifier: lifestyle.hasAirPurifier,
    members: [...lifestyle.vulnerableMembers].sort(),
  });
}

let cachedModels: string[] | null = null;

async function getWorkingGeminiModels(ai: GoogleGenAI): Promise<string[]> {
  if (cachedModels && cachedModels.length > 0) {
    return cachedModels;
  }

  const fallbackOrder = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
  ];

  try {
    const pager = await ai.models.list();
    const discovered: string[] = [];

    for await (const m of pager) {
      const id = (m.name || "").replace(/^models\//, "");
      const actions = m.supportedActions || [];
      if (
        id.includes("gemini") &&
        id.includes("flash") &&
        !id.includes("image") &&
        !id.includes("audio") &&
        !id.includes("thinking") &&
        (actions.length === 0 || actions.includes("generateContent"))
      ) {
        discovered.push(id);
      }
    }

    if (discovered.length > 0) {
      discovered.sort((a, b) => {
        const iA = fallbackOrder.findIndex((p) => a.includes(p));
        const iB = fallbackOrder.findIndex((p) => b.includes(p));
        return (iA === -1 ? 99 : iA) - (iB === -1 ? 99 : iB);
      });
      cachedModels = discovered.slice(0, 3);
      return cachedModels;
    }
  } catch (err) {
    console.warn("Gemini model discovery warning:", err);
  }

  return fallbackOrder;
}

function cleanAndParseJson(rawText: string): Record<string, unknown> {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(stripped);
  return parsed && typeof parsed === "object"
    ? (parsed as Record<string, unknown>)
    : {};
}

function mapDifficulty(rawDiff: unknown): "Easy" | "Moderate" {
  const val = String(rawDiff || "").toLowerCase();
  if (
    val.includes("mod") ||
    val.includes("habit") ||
    val.includes("medium") ||
    val.includes("hard")
  ) {
    return "Moderate";
  }
  return "Easy";
}

function normalizeAdvisorPayload(
  raw: Record<string, unknown>,
  env: LiveEnvironment
): AdvisorResponse {
  const vw = (raw.ventilationWindow as Record<string, unknown>) || {};
  const rawStatus = String(vw.status || "").toUpperCase();
  const status: "OPEN_NOW" | "LIMITED_WINDOW" | "KEEP_CLOSED" =
    rawStatus === "OPEN_NOW" ||
    rawStatus === "LIMITED_WINDOW" ||
    rawStatus === "KEEP_CLOSED"
      ? rawStatus
      : env.airQuality.usAqi <= 60
      ? "OPEN_NOW"
      : env.airQuality.usAqi <= 120
      ? "LIMITED_WINDOW"
      : "KEEP_CLOSED";

  const routines = Array.isArray(raw.dailyRoutines)
    ? raw.dailyRoutines.map((item: Record<string, unknown>) => ({
        title: String(item.title || "Smart Daily Habit"),
        action: String(
          item.action || "Avoid peak traffic hours and stay hydrated."
        ),
        directImpact: String(
          item.directImpact || "Lowers daily smog exposure"
        ),
        difficulty: mapDifficulty(item.difficulty),
      }))
    : [];

  while (routines.length < 3) {
    routines.push({
      title: "Evening Face & Nasal Rinse",
      action:
        "Wash face and rinse nasal passages after coming back indoors to clear settled dust.",
      directImpact: "Reduces throat irritation & dust buildup",
      difficulty: "Easy",
    });
  }

  const hacks = Array.isArray(raw.indoorAirHacks)
    ? raw.indoorAirHacks.map((item: Record<string, unknown>) => ({
        hackTitle: String(item.hackTitle || "Damp Mopping"),
        targetPollutant: String(
          item.targetPollutant || "PM2.5 & Settled PM10 Dust"
        ),
        howToExecute: String(
          item.howToExecute ||
            "Wipe floors with a damp cloth instead of dry sweeping."
        ),
        estimatedReduction: String(
          item.estimatedReduction || "Traps up to 40% settled dust"
        ),
      }))
    : [];

  const defaultHacks = [
    {
      hackTitle: "Damp Mopping Instead of Dry Broom",
      targetPollutant: "PM10 Coarse Dust & PM2.5",
      howToExecute:
        "Use a wet mop or damp microfiber cloth so settled particles do not fly back into room air.",
      estimatedReduction: "Cuts indoor airborne dust by 35–45%",
    },
    {
      hackTitle: "Seal Door Gaps During Evening Traffic",
      targetPollutant: "Traffic NO₂ & Exhaust Smog",
      howToExecute:
        "Place a rolled damp towel at the bottom gap of balcony and main doors between 7 PM and 10 PM.",
      estimatedReduction: "Blocks evening street smog seepage",
    },
    {
      hackTitle: "Kitchen Cross-Ventilation Burst",
      targetPollutant: "Cooking NO₂ & Ultrafine Fumes",
      howToExecute:
        "Run exhaust fan or crack nearest kitchen window for 15 minutes right when stove is on.",
      estimatedReduction: "Clears indoor cooking fumes 2x faster",
    },
  ];

  while (hacks.length < 3) {
    hacks.push(defaultHacks[hacks.length % defaultHacks.length]);
  }

  const alternatives = Array.isArray(raw.sustainableAlternatives)
    ? raw.sustainableAlternatives.map((item: Record<string, unknown>) => ({
        currentHabit: String(item.currentHabit || "Solo fuel commute"),
        ecoAlternative: String(
          item.ecoAlternative || "Combine errands or use metro/carpool"
        ),
        weeklyImpactMetric: String(
          item.weeklyImpactMetric || "Saves ~4 kg CO₂ every week"
        ),
      }))
    : [];

  while (alternatives.length < 2) {
    alternatives.push({
      currentHabit: "High daytime AC cooling load",
      ecoAlternative:
        "Set AC to 25°C paired with a ceiling fan for steady circulation.",
      weeklyImpactMetric: "Cuts power emissions by ~18% weekly",
    });
  }

  return AdvisorResponseSchema.parse({
    severitySummary: String(
      raw.severitySummary ||
        `Live AQI in ${env.location.locality} is ${env.airQuality.usAqi} with ${env.weather.windSpeedKmh} km/h winds.`
    ),
    ventilationWindow: {
      status,
      bestTimeWindow: String(
        vw.bestTimeWindow ||
          (env.airQuality.usAqi <= 80
            ? "11:00 AM – 4:00 PM today"
            : "1:00 PM – 3:00 PM only")
      ),
      reasoning: String(
        vw.reasoning ||
          (status === "KEEP_CLOSED"
            ? `With AQI at ${env.airQuality.usAqi} and slow ${env.weather.windSpeedKmh} km/h winds, outdoor smog can easily enter and trap inside your rooms.`
            : `With AQI at ${env.airQuality.usAqi} and wind at ${env.weather.windSpeedKmh} km/h, afternoon sunlight helps disperse trapped smog.`)
      ),
    },
    dailyRoutines: routines,
    indoorAirHacks: hacks,
    sustainableAlternatives: alternatives,
  });
}

async function generateViaGroqBackup(
  prompt: string,
  env: LiveEnvironment
): Promise<AdvisorResponse | null> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) return null;

  const jsonContractInstruction = `
Return ONLY valid JSON matching this exact structure (no markdown, no extra text):
{
  "severitySummary": "string (2 short sentences)",
  "ventilationWindow": {
    "status": "OPEN_NOW" | "LIMITED_WINDOW" | "KEEP_CLOSED",
    "bestTimeWindow": "string",
    "reasoning": "string"
  },
  "dailyRoutines": [
    {
      "title": "string",
      "action": "string",
      "directImpact": "string",
      "difficulty": "Easy" | "Moderate"
    }
  ],
  "indoorAirHacks": [
    {
      "hackTitle": "string",
      "targetPollutant": "string",
      "howToExecute": "string",
      "estimatedReduction": "string"
    }
  ],
  "sustainableAlternatives": [
    {
      "currentHabit": "string",
      "ecoAlternative": "string",
      "weeklyImpactMetric": "string"
    }
  ]
}
Include at least 3 items in dailyRoutines and 3 items in indoorAirHacks.`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content:
              "You are VayuMitra, a practical family clean-air advisor. Respond strictly with valid JSON.",
          },
          {
            role: "user",
            content: `${prompt}\n${jsonContractInstruction}`,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      console.warn("Groq backup status:", res.status);
      return null;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = cleanAndParseJson(content);
    return normalizeAdvisorPayload(parsed, env);
  } catch (err) {
    console.warn("Groq backup failed:", err);
    return null;
  }
}

function buildLiveTelemetryFallbackPlan(
  env: LiveEnvironment,
  lifestyle: UserLifestyle
): AdvisorResponse {
  const aqi = env.airQuality.usAqi;
  const wind = env.weather.windSpeedKmh;
  const place = env.location.locality;
  const isSensitive =
    lifestyle.vulnerableMembers.length > 0 &&
    !lifestyle.vulnerableMembers.includes("none");

  const status: "OPEN_NOW" | "LIMITED_WINDOW" | "KEEP_CLOSED" =
    aqi <= 65 ? "OPEN_NOW" : aqi <= 125 ? "LIMITED_WINDOW" : "KEEP_CLOSED";

  const bestTimeWindow =
    status === "OPEN_NOW"
      ? "10:00 AM – 5:00 PM today"
      : status === "LIMITED_WINDOW"
      ? "1:00 PM – 3:30 PM today"
      : "Keep windows closed all day";

  const commuteRoutine =
    lifestyle.commuteMode === "two_wheeler" ||
    lifestyle.commuteMode === "walk_cycle"
      ? {
          title: "Shield Your Lungs on Open Roads",
          action: `Wear a snug N95 mask during your ${lifestyle.dailyCommuteKm} km ride in ${place} and avoid idling behind buses.`,
          directImpact: "Blocks up to 90% of fine PM2.5 smog particles",
          difficulty: "Easy" as const,
        }
      : lifestyle.commuteMode === "car_petrol_diesel"
      ? {
          title: "Switch Car AC to Recirculate Mode",
          action: `Keep cabin air on internal recirculation across your ${lifestyle.dailyCommuteKm} km drive when traffic builds up.`,
          directImpact: "Cuts in-cabin traffic gas (NO₂) by 60%",
          difficulty: "Easy" as const,
        }
      : {
          title: "Time Outdoor Errands Smartly",
          action: `Step out between 1 PM and 4 PM when ${wind} km/h winds clear ground-level haze in ${place}.`,
          directImpact: "Reduces daily smog exposure by 30%",
          difficulty: "Easy" as const,
        };

  return AdvisorResponseSchema.parse({
    severitySummary: `In ${place}, live AQI is ${aqi} (PM2.5: ${env.airQuality.pm2_5} µg/m³) with ${wind} km/h winds. ${
      isSensitive
        ? "Extra indoor protection is recommended for sensitive family members today."
        : "Simple timing tweaks will keep your indoor air noticeably fresher today."
    }`,
    ventilationWindow: {
      status,
      bestTimeWindow,
      reasoning:
        status === "KEEP_CLOSED"
          ? `With AQI at ${aqi} and slow ${wind} km/h winds, outdoor smog can easily enter and trap inside your rooms.`
          : `With AQI at ${aqi}, temperature at ${env.weather.temperatureC}°C, and ${wind} km/h breeze, afternoon warmth lifts trapped dust away from ground level.`,
    },
    dailyRoutines: [
      commuteRoutine,
      {
        title: "Run Exhaust Fan While Cooking",
        action:
          lifestyle.cookingFuel === "solid_biomass"
            ? "Switch to cleaner LPG/electric cooking where possible and keep kitchen cross-ventilated."
            : "Turn on your kitchen exhaust or open a nearby window for 15 minutes while cooking.",
        directImpact: "Clears indoor cooking fumes & NO₂ twice as fast",
        difficulty: "Easy",
      },
      {
        title: "Evening Rinse & Hydration",
        action:
          "Wash your face and rinse nasal passages after returning indoors to clear settled PM10 road dust.",
        directImpact: "Prevents throat irritation & overnight congestion",
        difficulty: "Easy",
      },
    ],
    indoorAirHacks: [
      {
        hackTitle: lifestyle.hasAirPurifier
          ? "Boost Purifier Before Bedtime"
          : "Damp Mopping Instead of Dry Broom",
        targetPollutant: "PM2.5 & Settled PM10 Dust",
        howToExecute: lifestyle.hasAirPurifier
          ? "Close bedroom doors and run your purifier on High for 45 minutes before sleeping."
          : "Use a wet mop or damp cloth on floors and shelves so settled dust doesn't fly back into the air.",
        estimatedReduction: "Cuts indoor airborne dust by 35–45%",
      },
      {
        hackTitle: "Seal Window Gaps During Peak Traffic",
        targetPollutant: "Traffic NO₂ & Evening Smog",
        howToExecute:
          "Place a rolled damp towel at the bottom gap of main balcony doors between 7 PM and 10 PM.",
        estimatedReduction: "Blocks evening street smog seepage",
      },
      {
        hackTitle: "Entryway Shoe & Coat Drop Zone",
        targetPollutant: "Outdoor Road Dust & Pollen",
        howToExecute:
          "Leave outdoor shoes and jackets near the main entrance so road particles do not spread to bedrooms.",
        estimatedReduction: "Prevents ~30% outdoor dust tracking",
      },
    ],
    sustainableAlternatives: [
      {
        currentHabit:
          lifestyle.commuteMode === "car_petrol_diesel" ||
          lifestyle.commuteMode === "two_wheeler"
            ? `Solo ${lifestyle.dailyCommuteKm} km daily fuel trips`
            : "Separate short errands",
        ecoAlternative:
          "Club nearby errands into one trip or take metro/shared transit twice a week.",
        weeklyImpactMetric: "Saves ~3.2 kg CO₂ & cuts local street smoke",
      },
      {
        currentHabit: "High daytime AC & appliance load",
        ecoAlternative:
          "Set AC to 25°C with ceiling fan on medium for natural airflow.",
        weeklyImpactMetric: "Cuts power emissions by ~18% weekly",
      },
    ],
  });
}

export async function generateAirActionPlan(
  env: LiveEnvironment,
  lifestyle: UserLifestyle
): Promise<AdvisorResponse> {
  // 1. Check 15-minute smart cache first
  const cacheKey = buildCacheKey(env, lifestyle);
  const cached = planCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const prompt = `
You are VayuMitra, a friendly daily clean-air guide for everyday families.
Give short, practical advice based on LIVE local air & weather. Include 3 items in dailyRoutines and 3 items in indoorAirHacks.

LIVE DATA:
- Location: ${env.location.locality}, ${env.location.city}
- US AQI: ${env.airQuality.usAqi} | PM2.5: ${env.airQuality.pm2_5} | PM10: ${env.airQuality.pm10} | NO2: ${env.airQuality.no2}
- Weather: ${env.weather.temperatureC}°C, Humidity ${env.weather.humidityPercent}%, Wind ${env.weather.windSpeedKmh} km/h

USER ROUTINE:
- Commute: ${lifestyle.commuteMode} (${lifestyle.dailyCommuteKm} km/day)
- Stove: ${lifestyle.cookingFuel}
- Air Purifier: ${lifestyle.hasAirPurifier ? "Yes" : "No"}
- Family: ${lifestyle.vulnerableMembers.join(", ")}

RULES:
- Everyday simple English, zero technical jargon, max 15 words per item.
- Reference exact AQI (${env.airQuality.usAqi}) and wind (${env.weather.windSpeedKmh} km/h) naturally.
`;

  // 2. Primary Engine: Google Gemini (@google/genai)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const models = await getWorkingGeminiModels(ai);

    for (const modelName of models) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: advisorJsonSchema,
            temperature: 0.3,
            thinkingConfig: {
              thinkingBudget: 0,
            },
          },
        });

        if (!response.text) continue;

        const parsed = cleanAndParseJson(response.text);
        const normalized = normalizeAdvisorPayload(parsed, env);
        planCache.set(cacheKey, {
          expiresAt: Date.now() + CACHE_TTL_MS,
          data: normalized,
        });
        return normalized;
      } catch (err) {
        console.warn(`Gemini (${modelName}) attempt failed:`, err);
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    }
  }

  // 3. Secondary Gen AI Engine: Groq (Llama 3.3 70B)
  const groqPlan = await generateViaGroqBackup(prompt, env);
  if (groqPlan) {
    planCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: groqPlan,
    });
    return groqPlan;
  }

  // 4. Final Safety Net: Live Telemetry Engine
  const fallbackPlan = buildLiveTelemetryFallbackPlan(env, lifestyle);
  planCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: fallbackPlan,
  });
  return fallbackPlan;
}
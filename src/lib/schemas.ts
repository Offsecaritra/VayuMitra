import { z } from "zod";

export const LiveEnvironmentSchema = z.object({
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    city: z.string(),
    locality: z.string(),
  }),
  airQuality: z.object({
    usAqi: z.number(),
    pm2_5: z.number(),
    pm10: z.number(),
    no2: z.number(),
    o3: z.number(),
    co: z.number(),
    timestamp: z.string(),
  }),
  weather: z.object({
    temperatureC: z.number(),
    humidityPercent: z.number(),
    windSpeedKmh: z.number(),
    isDay: z.boolean(),
  }),
});

export type LiveEnvironment = z.infer<typeof LiveEnvironmentSchema>;

export const UserLifestyleSchema = z.object({
  commuteMode: z.enum([
    "two_wheeler",
    "car_petrol_diesel",
    "public_transit",
    "walk_cycle",
    "wfh",
  ]),
  dailyCommuteKm: z.number().min(0).max(200),
  cookingFuel: z.enum(["lpg_piped", "induction_electric", "solid_biomass"]),
  hasAirPurifier: z.boolean(),
  vulnerableMembers: z.array(
    z.enum(["children", "elderly", "asthma_respiratory", "none"])
  ),
});

export type UserLifestyle = z.infer<typeof UserLifestyleSchema>;

export const AdvisorResponseSchema = z.object({
  severitySummary: z.string(),
  ventilationWindow: z.object({
    status: z.enum(["OPEN_NOW", "KEEP_CLOSED", "LIMITED_WINDOW"]),
    bestTimeWindow: z.string(),
    reasoning: z.string(),
  }),
  dailyRoutines: z
    .array(
      z.object({
        title: z.string(),
        action: z.string(),
        directImpact: z.string(),
        difficulty: z.enum(["Easy", "Moderate"]),
      })
    )
    .min(3)
    .max(4),
  indoorAirHacks: z
    .array(
      z.object({
        hackTitle: z.string(),
        howToExecute: z.string(),
        targetPollutant: z.string(),
        estimatedReduction: z.string(),
      })
    )
    .min(3)
    .max(4),
  sustainableAlternatives: z
    .array(
      z.object({
        currentHabit: z.string(),
        ecoAlternative: z.string(),
        weeklyImpactMetric: z.string(),
      })
    )
    .min(2)
    .max(3),
});

export type AdvisorResponse = z.infer<typeof AdvisorResponseSchema>;
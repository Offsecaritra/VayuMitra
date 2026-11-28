import { describe, it, expect } from 'vitest';

function getAqiSeverity(aqi: number): string {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 200) return 'Poor';
  if (aqi <= 300) return 'Very Poor';
  return 'Severe';
}

function shouldCloseWindows(aqi: number, windSpeedKmh: number): boolean {
  return aqi > 150 || (aqi > 100 && windSpeedKmh < 8);
}

function buildAdvisorPrompt(city: string, aqi: number, commute: string): string {
  return `City: ${city}, AQI: ${aqi}, Commute: ${commute}`;
}

describe('VayuMitra Core Telemetry & Advisory Logic', () => {
  it('categorizes AQI levels accurately', () => {
    expect(getAqiSeverity(42)).toBe('Good');
    expect(getAqiSeverity(85)).toBe('Moderate');
    expect(getAqiSeverity(180)).toBe('Poor');
    expect(getAqiSeverity(260)).toBe('Very Poor');
    expect(getAqiSeverity(380)).toBe('Severe');
  });

  it('triggers window closure alerts under poor AQI or low wind dispersion', () => {
    expect(shouldCloseWindows(180, 12)).toBe(true);
    expect(shouldCloseWindows(120, 5)).toBe(true);
    expect(shouldCloseWindows(75, 14)).toBe(false);
  });

  it('formats user context cleanly for Gemini AI advisor prompts', () => {
    const prompt = buildAdvisorPrompt('Kolkata', 180, 'Bike');
    expect(prompt).toContain('Kolkata');
    expect(prompt).toContain('180');
    expect(prompt).toContain('Bike');
  });
});
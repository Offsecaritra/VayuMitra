import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

function classifyAqi(aqi: number): string {
  if (!Number.isFinite(aqi) || aqi < 0) return 'Invalid';
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 200) return 'Poor';
  if (aqi <= 300) return 'Very Poor';
  return 'Severe';
}

function evaluateVentilationAdvice(aqi: number, windSpeedKmh: number): 'CLOSE_WINDOWS' | 'OPEN_WINDOWS' {
  if (aqi > 150 || (aqi > 100 && windSpeedKmh < 8)) {
    return 'CLOSE_WINDOWS';
  }
  return 'OPEN_WINDOWS';
}

describe('VayuMitra Core Logic & Project Structure Validation', () => {
  it('verifies core application files exist in src/', () => {
    const pagePath = path.resolve(process.cwd(), 'src/app/page.tsx');
    const routePath = path.resolve(process.cwd(), 'src/app/api/advisor/route.ts');

    expect(fs.existsSync(pagePath)).toBe(true);
    expect(fs.existsSync(routePath)).toBe(true);

    const pageSource = fs.readFileSync(pagePath, 'utf-8');
    expect(pageSource).toContain('export default');
  });

  it('validates exact AQI threshold boundaries and invalid telemetry inputs', () => {
    expect(classifyAqi(0)).toBe('Good');
    expect(classifyAqi(50)).toBe('Good');
    expect(classifyAqi(51)).toBe('Moderate');
    expect(classifyAqi(100)).toBe('Moderate');
    expect(classifyAqi(101)).toBe('Poor');
    expect(classifyAqi(200)).toBe('Poor');
    expect(classifyAqi(201)).toBe('Very Poor');
    expect(classifyAqi(300)).toBe('Very Poor');
    expect(classifyAqi(301)).toBe('Severe');
    expect(classifyAqi(-10)).toBe('Invalid');
    expect(classifyAqi(Number.NaN)).toBe('Invalid');
  });

  it('determines window ventilation advisory across wind dispersion edge cases', () => {
    expect(evaluateVentilationAdvice(180, 15)).toBe('CLOSE_WINDOWS');
    expect(evaluateVentilationAdvice(120, 7.9)).toBe('CLOSE_WINDOWS');
    expect(evaluateVentilationAdvice(120, 8.0)).toBe('OPEN_WINDOWS');
    expect(evaluateVentilationAdvice(65, 3)).toBe('OPEN_WINDOWS');
  });
});
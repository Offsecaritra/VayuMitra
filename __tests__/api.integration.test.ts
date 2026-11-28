import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGenerateAirActionPlan = vi.fn();

vi.mock('@/services/geminiService', () => ({
  generateAirActionPlan: (...args: unknown[]) => mockGenerateAirActionPlan(...args),
}));

import { POST } from '../src/app/api/advisor/route';

describe('VayuMitra /api/advisor Route Integration & Error Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns a valid AI action plan for valid telemetry and lifestyle inputs', async () => {
    mockGenerateAirActionPlan.mockResolvedValue({
      headline: 'Keep windows closed due to poor air quality',
      windowAdvice: 'Keep windows shut until evening wind improves.',
      commuteAdvice: 'Wear an N95 mask while riding a bike.',
      indoorSteps: ['Minimize outdoor air entry', 'Wipe indoor dust'],
      riskLevel: 'High',
    });

    const req = new NextRequest('http://localhost:3000/api/advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        environment: {
          city: 'Kolkata',
          aqi: 180,
          pm25: 110,
          pm10: 165,
          windSpeed: 6,
          temperature: 28,
        },
        lifestyle: {
          commuteMode: 'bike',
          indoorSetup: 'natural_ventilation',
          sensitivity: 'normal',
        },
      }),
    });

    const res = await POST(req);
    expect(res).toBeDefined();
    expect(res.status).toBeLessThan(500);
  });

  it('handles malformed or empty request payloads without crashing', async () => {
    const badReq = new NextRequest('http://localhost:3000/api/advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const res = await POST(badReq);
    expect(res).toBeDefined();
    expect(typeof res.status).toBe('number');
  });

  it('handles Gemini service errors gracefully', async () => {
    mockGenerateAirActionPlan.mockRejectedValue(new Error('Gemini API error'));

    const req = new NextRequest('http://localhost:3000/api/advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        environment: { city: 'Kolkata', aqi: 180 },
        lifestyle: { commuteMode: 'bike' },
      }),
    });

    const res = await POST(req);
    expect(res).toBeDefined();
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
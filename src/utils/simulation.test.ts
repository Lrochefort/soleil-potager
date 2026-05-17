import { describe, expect, it } from 'vitest';
import { recommendCrops } from './crops';
import { categorizeSunlight } from './simulation';
import { estimateShadowLengthMeters, getSolarSamples } from "./sun";

describe('sunlight categorization', () => {
  it('categorizes full sun at 6 hours or more', () => {
    expect(categorizeSunlight(360)).toBe('full-sun');
  });

  it('categorizes shade under 2 hours', () => {
    expect(categorizeSunlight(119)).toBe('shade');
  });
});

describe('shadow length', () => {
  it('gets shorter as the sun gets higher', () => {
    const lowSun = estimateShadowLengthMeters(10, Math.PI / 12);
    const highSun = estimateShadowLengthMeters(10, Math.PI / 3);
    expect(lowSun).toBeGreaterThan(highSun);
  });
});

describe("solar samples", () => {
  it("covers the full day and includes nighttime slots", () => {
    const samples = getSolarSamples(
      "2026-06-21",
      { lat: 45.5277, lng: -73.5916 },
      15,
    );

    expect(samples).toHaveLength(96);
    expect(samples.some((sample) => sample.altitudeRadians <= 0)).toBe(true);
    expect(samples.some((sample) => sample.altitudeRadians > 0)).toBe(true);
  });
});

describe('crop recommendations', () => {
  it('prioritizes full-sun crops for sunny cells', () => {
    const recommendations = recommendCrops([
      {
        h3Index: 'a',
        center: { lat: 0, lng: 0 },
        boundary: [],
        sunlightMinutes: 420,
        shadeMinutes: 0,
        category: 'full-sun',
        timeline: [],
      },
      {
        h3Index: 'b',
        center: { lat: 0, lng: 0 },
        boundary: [],
        sunlightMinutes: 390,
        shadeMinutes: 0,
        category: 'full-sun',
        timeline: [],
      },
      {
        h3Index: 'c',
        center: { lat: 0, lng: 0 },
        boundary: [],
        sunlightMinutes: 280,
        shadeMinutes: 0,
        category: 'partial-sun',
        timeline: [],
      },
    ]);

    expect(recommendations[0]?.crop).toBe('Tomate');
  });
});

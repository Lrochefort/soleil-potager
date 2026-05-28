import { describe, expect, it } from 'vitest';
import { recommendCrops } from './crops';
import { categorizeSunlight, runSunlightSimulation } from "./simulation";
import { estimateShadowLengthMeters, getSolarSamples } from "./sun";

describe('sunlight categorization', () => {
  it('categorizes full sun at 6 hours or more', () => {
    expect(categorizeSunlight(360)).toBe('full-sun');
  });

  it('categorizes shade under 2 hours', () => {
    expect(categorizeSunlight(119)).toBe('shade');
  });
});

const gardenPolygon = [
  { lat: 45.52795, lng: -73.59225 },
  { lat: 45.52812, lng: -73.59092 },
  { lat: 45.52743, lng: -73.59072 },
  { lat: 45.52726, lng: -73.59202 },
];

describe("weather attenuation", () => {
  it("without weatherHourly behaves identically to current geometric mode", () => {
    const withoutWeather = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
    });
    const withEmptyWeather = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
      weatherHourly: undefined,
    });
    expect(withoutWeather[0]?.sunlightMinutes).toBeCloseTo(
      withEmptyWeather[0]?.sunlightMinutes ?? 0,
      1,
    );
  });

  it("full cloud cover (100%) reduces effective sunlight minutes to zero", () => {
    const allCloudy = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      cloudCoverPct: 100,
    }));
    const cells = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
      weatherHourly: allCloudy,
    });
    for (const cell of cells) {
      expect(cell.sunlightMinutes).toBeCloseTo(0, 1);
    }
  });

  it("50% cloud cover halves the effective sunlight minutes compared to no weather", () => {
    const halfCloudy = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      cloudCoverPct: 50,
    }));
    const clear = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
    });
    const cloudy = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
      weatherHourly: halfCloudy,
    });
    for (let i = 0; i < clear.length; i++) {
      const clearMinutes = clear[i]?.sunlightMinutes ?? 0;
      const cloudyMinutes = cloudy[i]?.sunlightMinutes ?? 0;
      expect(cloudyMinutes).toBeCloseTo(clearMinutes * 0.5, 1);
    }
  });

  it("stores cloudCoverPct on sunlit TimeSlots when weatherHourly is provided", () => {
    const weatherHourly = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      cloudCoverPct: 60,
    }));
    const cells = runSunlightSimulation(gardenPolygon, [], {
      date: "2026-06-21",
      stepMinutes: 30,
      h3Resolution: 11,
      weatherHourly,
    });
    const sunlitSlots = cells[0]?.timeline.filter((s) => s.sunlit) ?? [];
    for (const slot of sunlitSlots) {
      expect(slot.cloudCoverPct).toBe(60);
    }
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

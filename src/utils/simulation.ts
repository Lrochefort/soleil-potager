import type {
  BuildingObstacle,
  HexSunCell,
  LatLng,
  SimulationOptions,
  SunlightCategory,
  TimeSlot,
  WeatherHourly,
} from "../types/garden";
import {
  buildH3CellsForPolygon,
  centroid,
  h3BoundaryAsLatLng,
  h3CenterAsLatLng,
  pointInAnyShadow,
  projectBuildingShadow,
} from "./geo";
import { getSolarSamples } from "./sun";

export function categorizeSunlight(minutes: number): SunlightCategory {
  if (minutes >= 360) return "full-sun";
  if (minutes >= 240) return "partial-sun";
  if (minutes >= 120) return "partial-shade";
  return "shade";
}

function getCloudCoverForHour(
  weatherHourly: WeatherHourly,
  hour: number,
): number {
  return weatherHourly.find((e) => e.hour === hour)?.cloudCoverPct ?? 0;
}

export function runSunlightSimulation(
  gardenPolygon: LatLng[],
  obstacles: BuildingObstacle[],
  options: SimulationOptions,
): HexSunCell[] {
  const location = centroid(gardenPolygon);
  const samples = getSolarSamples(options.date, location, options.stepMinutes);
  const h3Cells = buildH3CellsForPolygon(gardenPolygon, options.h3Resolution);

  // Pre-compute shadows once per solar sample, not once per cell.
  // Reduces complexity from O(cells × samples × obstacles)
  // to O(samples × obstacles) + O(cells × samples).
  const shadowsPerSample = samples.map((sample) => {
    if (sample.altitudeRadians <= 0) return [];
    return obstacles.map((obstacle) => projectBuildingShadow(obstacle, sample));
  });

  return h3Cells.map((h3Index) => {
    const center = h3CenterAsLatLng(h3Index);
    let sunlightMinutes = 0;
    let shadeMinutes = 0;
    const timeline: TimeSlot[] = [];

    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i]!;
      const sunDown = sample.altitudeRadians <= 0;
      const shaded = sunDown || pointInAnyShadow(center, shadowsPerSample[i]!);

      if (shaded) {
        shadeMinutes += options.stepMinutes;
        timeline.push({
          timeIso: sample.time.toISOString(),
          minuteOfDay: sample.time.getHours() * 60 + sample.time.getMinutes(),
          sunlit: false,
        });
      } else {
        const cloudCoverPct = options.weatherHourly
          ? getCloudCoverForHour(options.weatherHourly, sample.time.getHours())
          : 0;
        const attenuation = 1 - cloudCoverPct / 100;
        sunlightMinutes += options.stepMinutes * attenuation;
        shadeMinutes += options.stepMinutes * (1 - attenuation);
        timeline.push({
          timeIso: sample.time.toISOString(),
          minuteOfDay: sample.time.getHours() * 60 + sample.time.getMinutes(),
          sunlit: true,
          cloudCoverPct: options.weatherHourly ? cloudCoverPct : undefined,
        });
      }
    }

    return {
      h3Index,
      center,
      boundary: h3BoundaryAsLatLng(h3Index),
      sunlightMinutes,
      shadeMinutes,
      category: categorizeSunlight(sunlightMinutes),
      timeline,
    };
  });
}

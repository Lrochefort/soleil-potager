import type { BuildingObstacle, HexSunCell, LatLng, SimulationOptions, SunlightCategory } from '../types/garden';
import { buildH3CellsForPolygon, centroid, h3BoundaryAsLatLng, h3CenterAsLatLng, pointInAnyShadow, projectBuildingShadow } from './geo';
import { getSolarSamples } from './sun';

export function categorizeSunlight(minutes: number): SunlightCategory {
  if (minutes >= 360) return 'full-sun';
  if (minutes >= 240) return 'partial-sun';
  if (minutes >= 120) return 'partial-shade';
  return 'shade';
}

export function runSunlightSimulation(
  gardenPolygon: LatLng[],
  obstacles: BuildingObstacle[],
  options: SimulationOptions,
): HexSunCell[] {
  const location = centroid(gardenPolygon);
  const samples = getSolarSamples(options.date, location, options.stepMinutes);
  const h3Cells = buildH3CellsForPolygon(gardenPolygon, options.h3Resolution);

  return h3Cells.map(h3Index => {
    const center = h3CenterAsLatLng(h3Index);
    let sunlightMinutes = 0;
    let shadeMinutes = 0;

    for (const sample of samples) {
      const shadows = obstacles.map(obstacle => projectBuildingShadow(obstacle, sample));
      const shaded = pointInAnyShadow(center, shadows);
      if (shaded) shadeMinutes += options.stepMinutes;
      else sunlightMinutes += options.stepMinutes;
    }

    return {
      h3Index,
      center,
      boundary: h3BoundaryAsLatLng(h3Index),
      sunlightMinutes,
      shadeMinutes,
      category: categorizeSunlight(sunlightMinutes),
    };
  });
}

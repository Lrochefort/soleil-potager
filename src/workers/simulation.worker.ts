/**
 * Web Worker for sunlight simulation.
 * Runs the heavy computation off the main thread so the UI stays responsive,
 * especially important at H3 resolutions 13–15 with many cells.
 */
import type { BuildingObstacle, HexSunCell, LatLng, SimulationOptions } from '../types/garden';
import { runSunlightSimulation } from '../utils/simulation';

export interface SimulationWorkerRequest {
  gardenPolygon: LatLng[];
  obstacles: BuildingObstacle[];
  options: SimulationOptions;
}

export interface SimulationWorkerResponse {
  cells: HexSunCell[];
  /** ISO times of each solar sample slot (same length as timeline arrays) */
  slotTimes: string[];
  error?: string;
}

self.addEventListener('message', (event: MessageEvent<SimulationWorkerRequest>) => {
  try {
    const { gardenPolygon, obstacles, options } = event.data;
    const cells = runSunlightSimulation(gardenPolygon, obstacles, options);
    const slotTimes = cells[0]?.timeline.map(s => s.timeIso) ?? [];
    const response: SimulationWorkerResponse = { cells, slotTimes };
    self.postMessage(response);
  } catch (err) {
    const response: SimulationWorkerResponse = {
      cells: [],
      slotTimes: [],
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
});

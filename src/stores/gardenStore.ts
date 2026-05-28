import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { polygon as turfPolygon, simplify } from '@turf/turf';
import type { BuildingObstacle, CropRecommendation, HexSunCell, LatLng, SimulationOptions } from '../types/garden';
import { recommendCrops } from '../utils/crops';
import { closeRing, centroid } from "../utils/geo";
import type { SimulationWorkerRequest, SimulationWorkerResponse } from '../workers/simulation.worker';
import { runSunlightSimulation } from '../utils/simulation';
import { fetchWeatherHourly } from "../utils/weather";

const defaultGardenPolygon: LatLng[] = [
  { lat: 45.52795, lng: -73.59225 },
  { lat: 45.52812, lng: -73.59092 },
  { lat: 45.52743, lng: -73.59072 },
  { lat: 45.52726, lng: -73.59202 },
];

const defaultObstacles: BuildingObstacle[] = [
  {
    id: 'demo-building-west',
    name: 'Bâtiment démo ouest',
    type: 'building',
    heightMeters: 9,
    confidence: 'estimated',
    footprint: [
      { lat: 45.52808, lng: -73.59270 },
      { lat: 45.52825, lng: -73.59215 },
      { lat: 45.52792, lng: -73.59200 },
      { lat: 45.52776, lng: -73.59255 },
    ],
  },
];

export const useGardenStore = defineStore('garden', () => {
  const gardenPolygon = ref<LatLng[]>(defaultGardenPolygon);
  const obstacles = ref<BuildingObstacle[]>(defaultObstacles);
  const draftPolygon = ref<LatLng[]>([]);
  const drawingMode = ref(false);
  const options = ref<SimulationOptions>({
    date: new Date().toISOString().slice(0, 10),
    stepMinutes: 15,
    h3Resolution: 13,
  });
  const cells = ref<HexSunCell[]>([]);
  const isSimulating = ref(false);
  const isLoadingWeather = ref(false);
  const weatherError = ref<string | null>(null);

  // --- Timeline state ---
  /** ISO time strings for each solar slot (from the last simulation run) */
  const slotTimes = ref<string[]>([]);
  /** Currently displayed time slot index; -1 means "show day aggregate" */
  const currentTimeIndex = ref(-1);

  const currentTimeLabel = computed<string>(() => {
    const slot = slotTimes.value[currentTimeIndex.value];
    if (!slot) return '';
    const d = new Date(slot);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });

  const isTimelineMode = computed(() => currentTimeIndex.value >= 0 && slotTimes.value.length > 0);

  function setTimeIndex(index: number): void {
    currentTimeIndex.value = Math.max(-1, Math.min(index, slotTimes.value.length - 1));
  }

  const hasValidPolygon = computed(() => gardenPolygon.value.length >= 3);
  const hasValidDraftPolygon = computed(() => draftPolygon.value.length >= 3);
  const cropRecommendations = computed<CropRecommendation[]>(() => recommendCrops(cells.value));

  let simulationWorker: Worker | null = null;
  let simulationTimeoutId: ReturnType<typeof setTimeout> | null = null;

  function clearSimulationTimeout(): void {
    if (simulationTimeoutId !== null) {
      clearTimeout(simulationTimeoutId);
      simulationTimeoutId = null;
    }
  }

  function finishSimulation(): void {
    clearSimulationTimeout();
    isSimulating.value = false;
    simulationWorker = null;
  }

  function toPlainLatLng(point: LatLng): LatLng {
    return {
      lat: Number(point.lat),
      lng: Number(point.lng),
    };
  }

  function buildWorkerRequest(): SimulationWorkerRequest {
    return {
      gardenPolygon: gardenPolygon.value.map(toPlainLatLng),
      obstacles: obstacles.value.map((obstacle) => ({
        id: obstacle.id,
        name: obstacle.name,
        type: obstacle.type,
        heightMeters: Number(obstacle.heightMeters),
        radiusMeters: obstacle.radiusMeters,
        confidence: obstacle.confidence,
        footprint: obstacle.footprint.map(toPlainLatLng),
      })),
      options: {
        date: options.value.date,
        stepMinutes: Number(options.value.stepMinutes),
        h3Resolution: Number(options.value.h3Resolution),
        weatherHourly: options.value.weatherHourly,
      },
    };
  }

  function addObstacle(obstacle: Omit<BuildingObstacle, 'id'>): void {
    obstacles.value = [...obstacles.value, { ...obstacle, id: crypto.randomUUID() }];
    void simulate();
  }

  function updateObstacle(updated: BuildingObstacle): void {
    obstacles.value = obstacles.value.map(o => o.id === updated.id ? updated : o);
    void simulate();
  }

  function removeObstacle(id: string): void {
    obstacles.value = obstacles.value.filter(o => o.id !== id);
    void simulate();
  }

  async function simulate(): Promise<void> {
    if (!hasValidPolygon.value) {
      cells.value = [];
      slotTimes.value = [];
      currentTimeIndex.value = -1;
      return;
    }

    // Fetch weather before starting the worker.
    isLoadingWeather.value = true;
    weatherError.value = null;
    try {
      const location = centroid(gardenPolygon.value);
      options.value.weatherHourly = await fetchWeatherHourly(
        options.value.date,
        location,
      );
    } catch (err) {
      weatherError.value = err instanceof Error ? err.message : String(err);
      options.value.weatherHourly = undefined;
    } finally {
      isLoadingWeather.value = false;
    }

    isSimulating.value = true;
    clearSimulationTimeout();

    // Terminate any in-flight worker before starting a new one.
    simulationWorker?.terminate();
    simulationWorker = new Worker(
      new URL("../workers/simulation.worker.ts", import.meta.url),
      { type: "module" },
    );

    // Safety valve: if the worker never responds within 30 s, give up cleanly.
    simulationTimeoutId = setTimeout(() => {
      console.warn("[simulation] worker timed out — aborting");
      simulationWorker?.terminate();
      simulationWorker = null;
      isSimulating.value = false;
      simulationTimeoutId = null;
    }, 30_000);

    simulationWorker.onmessage = (
      event: MessageEvent<SimulationWorkerResponse>,
    ) => {
      const { cells: result, slotTimes: slots, error } = event.data;
      try {
        if (error) {
          console.error("[simulation worker]", error);
          // Fallback to synchronous simulation so the user always gets results.
          cells.value = runSunlightSimulation(
            gardenPolygon.value,
            obstacles.value,
            options.value,
          );
          slotTimes.value =
            cells.value[0]?.timeline.map((s) => s.timeIso) ?? [];
        } else {
          cells.value = result;
          slotTimes.value = slots;
        }
        currentTimeIndex.value = -1;
      } catch (err) {
        console.error("[simulation fallback]", err);
      } finally {
        finishSimulation();
      }
    };
    simulationWorker.onerror = (err) => {
      console.error("[simulation worker error]", err);
      try {
        cells.value = runSunlightSimulation(
          gardenPolygon.value,
          obstacles.value,
          options.value,
        );
        slotTimes.value = cells.value[0]?.timeline.map((s) => s.timeIso) ?? [];
        currentTimeIndex.value = -1;
      } catch (fallbackErr) {
        console.error("[simulation fallback]", fallbackErr);
      } finally {
        finishSimulation();
      }
    };
    try {
      const request = buildWorkerRequest();
      simulationWorker.postMessage(request);
    } catch (err) {
      console.error("[simulation] worker request failed", err);
      try {
        cells.value = runSunlightSimulation(
          gardenPolygon.value,
          obstacles.value,
          options.value,
        );
        slotTimes.value = cells.value[0]?.timeline.map((s) => s.timeIso) ?? [];
        currentTimeIndex.value = -1;
      } catch (fallbackErr) {
        console.error("[simulation fallback]", fallbackErr);
      } finally {
        finishSimulation();
      }
    }
  }

  function abortSimulation(): void {
    simulationWorker?.terminate();
    finishSimulation();
  }

  function updateDate(date: string): void {
    options.value.date = date;
    simulate();
  }

  function updateResolution(resolution: number): void {
    options.value.h3Resolution = resolution;
    simulate();
  }

  function updateStepMinutes(stepMinutes: number): void {
    options.value.stepMinutes = stepMinutes;
    simulate();
  }

  function startDrawingPolygon(): void {
    draftPolygon.value = [];
    drawingMode.value = true;
  }

  function addDraftPoint(point: LatLng): void {
    if (!drawingMode.value) return;
    draftPolygon.value = [...draftPolygon.value, point];
  }

  function setDraftPolygon(points: LatLng[]): void {
    if (!drawingMode.value) return;
    draftPolygon.value = points;
  }

  function removeLastDraftPoint(): void {
    if (!drawingMode.value || draftPolygon.value.length === 0) return;
    draftPolygon.value = draftPolygon.value.slice(0, -1);
  }

  function cancelDrawingPolygon(): void {
    draftPolygon.value = [];
    drawingMode.value = false;
  }

  function commitDraftPolygon(): boolean {
    if (!hasValidDraftPolygon.value) return false;
    let simplified: LatLng[] = draftPolygon.value;
    if (draftPolygon.value.length > 10) {
      try {
        const ring = closeRing(draftPolygon.value);
        const poly = turfPolygon([ring]);
        const result = simplify(poly, { tolerance: 0.000005, highQuality: true });
        const coords = result.geometry.coordinates[0];
        // drop the closing duplicate point added by turf
        simplified = coords.slice(0, -1).map(([lng, lat]) => ({ lat, lng }));
        if (simplified.length < 3) simplified = draftPolygon.value;
      } catch {
        // fallback: keep original
      }
    }
    gardenPolygon.value = simplified;
    draftPolygon.value = [];
    drawingMode.value = false;
    simulate();
    return true;
  }

  return {
    gardenPolygon,
    obstacles,
    draftPolygon,
    drawingMode,
    options,
    cells,
    isSimulating,
    isLoadingWeather,
    weatherError,
    slotTimes,
    currentTimeIndex,
    currentTimeLabel,
    isTimelineMode,
    hasValidPolygon,
    hasValidDraftPolygon,
    cropRecommendations,
    simulate,
    abortSimulation,
    addObstacle,
    updateObstacle,
    removeObstacle,
    setTimeIndex,
    updateDate,
    updateResolution,
    updateStepMinutes,
    startDrawingPolygon,
    addDraftPoint,
    setDraftPolygon,
    removeLastDraftPoint,
    cancelDrawingPolygon,
    commitDraftPolygon,
  };
});

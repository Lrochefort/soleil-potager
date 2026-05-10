import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { polygon as turfPolygon, simplify } from '@turf/turf';
import type { BuildingObstacle, CropRecommendation, HexSunCell, LatLng, SimulationOptions } from '../types/garden';
import { recommendCrops } from '../utils/crops';
import { runSunlightSimulation } from '../utils/simulation';
import { closeRing } from '../utils/geo';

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
    h3Resolution: 12,
  });
  const cells = ref<HexSunCell[]>([]);

  const hasValidPolygon = computed(() => gardenPolygon.value.length >= 3);
  const hasValidDraftPolygon = computed(() => draftPolygon.value.length >= 3);
  const cropRecommendations = computed<CropRecommendation[]>(() => recommendCrops(cells.value));

  function simulate(): void {
    if (!hasValidPolygon.value) {
      cells.value = [];
      return;
    }
    cells.value = runSunlightSimulation(gardenPolygon.value, obstacles.value, options.value);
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
        const ring = closeRing(draftPolygon.value).map(p => [p.lng, p.lat] as [number, number]);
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
    hasValidPolygon,
    hasValidDraftPolygon,
    cropRecommendations,
    simulate,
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

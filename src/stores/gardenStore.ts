import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { BuildingObstacle, HexSunCell, LatLng, SimulationOptions } from '../types/garden';
import { runSunlightSimulation } from '../utils/simulation';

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
  const options = ref<SimulationOptions>({
    date: new Date().toISOString().slice(0, 10),
    stepMinutes: 15,
    h3Resolution: 12,
  });
  const cells = ref<HexSunCell[]>([]);

  const hasValidPolygon = computed(() => gardenPolygon.value.length >= 3);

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

  return {
    gardenPolygon,
    obstacles,
    options,
    cells,
    hasValidPolygon,
    simulate,
    updateDate,
    updateResolution,
    updateStepMinutes,
  };
});
